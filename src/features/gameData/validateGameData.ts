import {
  EFFECT_TYPES,
  getSkillEffects,
  isKnownExecutor,
  needsHit,
  type SkillDefinition,
} from "@/features/skills";
import { DEATH_STATUS_ID } from "@/features/statuses";
import { EVASION_MAX, EVASION_MIN } from "@/features/characters";

export interface RawGameData {
  characters: unknown[];
  skills: unknown[];
  statuses: unknown[];
}

const CLASSES = ["TANK", "DAMAGE", "SUPPORT", "HYBRID"];
const COMPLEXITIES = ["Simple", "Regular", "Complex"];
const CATEGORIES = ["BS", "SS"];
const TARGET_TYPES = [
  "SingleAlly",
  "SingleEnemy",
  "AllAllies",
  "AllEnemies",
  "Self",
];
const POLARITIES = ["positive", "negative"];
const STACKINGS = ["stack", "refresh"];
const STAT_NAMES = ["power", "armor", "speed", "evasion"];
const FLAGS = ["stun", "dead"];

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0;

/**
 * Validação simples feita na inicialização: campos ausentes, tipos, IDs duplicados
 * e referências inexistentes. Retorna a lista de erros (vazia = dados válidos).
 */
export function validateGameData(raw: RawGameData): string[] {
  const errors: string[] = [];
  const err = (message: string) => errors.push(message);

  const statusIds = checkUnique(raw.statuses, "status", err, (s, label) =>
    validateStatus(s, label, err),
  );
  const skillIds = checkUnique(raw.skills, "skill", err, (s, label) =>
    validateSkill(s, label, err, statusIds),
  );
  const characterIds = checkUnique(
    raw.characters,
    "character",
    err,
    (c, label) => validateCharacter(c, label, err),
  );

  if (!statusIds.has(DEATH_STATUS_ID))
    err(`status "${DEATH_STATUS_ID}" is required`);
  if (characterIds.size === 0) err("no characters were loaded");

  const skillsById = new Map<string, SkillDefinition>();
  for (const s of raw.skills)
    if (isObj(s) && isStr(s.id))
      skillsById.set(s.id, s as unknown as SkillDefinition);

  for (const c of raw.characters) {
    if (!isObj(c) || !isStr(c.id) || !Array.isArray(c.skills)) continue;
    const label = `character "${c.id}"`;
    const categories: string[] = [];
    for (const skillId of c.skills) {
      if (!skillIds.has(skillId as string)) {
        err(`${label} references unknown skill "${String(skillId)}"`);
        continue;
      }
      const skill = skillsById.get(skillId as string)!;
      categories.push(skill.category);
      for (const effect of getSkillEffects(skill)) {
        if ("resource" in effect) {
          const declared = isObj(c.resources) && effect.resource in c.resources;
          if (!declared)
            err(
              `${label}: skill "${skill.id}" uses resource "${effect.resource}" not declared in "resources"`,
            );
        }
      }
    }
    if (
      categories.filter((x) => x === "BS").length !== 1 ||
      categories.filter((x) => x === "SS").length !== 1
    ) {
      err(`${label} must have exactly one BS and one SS skill`);
    }
  }
  return errors;
}

function checkUnique(
  items: unknown[],
  kind: string,
  err: (m: string) => void,
  validate: (item: Obj, label: string) => void,
): Set<string> {
  const ids = new Set<string>();
  items.forEach((item, index) => {
    if (!isObj(item) || !isStr(item.id)) {
      err(`${kind} #${index} has no valid "id"`);
      return;
    }
    const label = `${kind} "${item.id}"`;
    if (ids.has(item.id)) err(`duplicate ${kind} id "${item.id}"`);
    ids.add(item.id);
    validate(item, label);
  });
  return ids;
}

function validateStatus(s: Obj, label: string, err: (m: string) => void): void {
  if (!isStr(s.name)) err(`${label}: "name" is required`);
  if (!POLARITIES.includes(s.polarity as string))
    err(`${label}: invalid "polarity"`);
  if (!STACKINGS.includes(s.stacking as string))
    err(`${label}: invalid "stacking"`);
  if (!Array.isArray(s.modifiers))
    return err(`${label}: "modifiers" must be a list`);
  for (const m of s.modifiers as unknown[]) {
    if (!isObj(m)) return err(`${label}: invalid modifier`);
    if (m.type === "stat" && !STAT_NAMES.includes(m.stat as string))
      err(`${label}: invalid stat "${String(m.stat)}"`);
    else if (m.type === "flag" && !FLAGS.includes(m.flag as string))
      err(`${label}: invalid flag "${String(m.flag)}"`);
    else if (!["stat", "flag", "attacker"].includes(m.type as string))
      err(`${label}: invalid modifier type "${String(m.type)}"`);
  }
}

function validateSkill(
  s: Obj,
  label: string,
  err: (m: string) => void,
  statusIds: Set<string>,
): void {
  if (!isStr(s.name)) err(`${label}: "name" is required`);
  if (!CATEGORIES.includes(s.category as string))
    err(`${label}: invalid "category"`);
  if (!TARGET_TYPES.includes(s.targetType as string))
    err(`${label}: invalid "targetType"`);
  for (const field of ["energyCost", "energyGain", "cooldown"]) {
    if (
      !isNum(s[field]) ||
      (s[field] as number) < 0 ||
      !Number.isInteger(s[field])
    )
      err(`${label}: "${field}" must be an integer >= 0`);
  }
  if (s.useLimit !== undefined && (!isNum(s.useLimit) || s.useLimit < 1))
    err(`${label}: invalid "useLimit"`);
  if (!isStr(s.executor) || !isKnownExecutor(s.executor))
    err(`${label}: unknown executor "${String(s.executor)}"`);
  if (!isObj(s.parameters)) return err(`${label}: "parameters" is required`);

  // Em um Ataque, um efeito que exige acerto só pode vir depois de um `damage` (é ele que sorteia).
  // Mesma definição de `Skill.isAttack`: alvo inimigo e um efeito `damage` (a Hunter's Mark não é Ataque).
  const effects = getSkillEffects(s as unknown as SkillDefinition);
  const isAttack =
    (s.targetType === "SingleEnemy" || s.targetType === "AllEnemies") &&
    effects.some((e) => isObj(e) && e.type === "damage" && e.on !== "self");
  let damageSeen = false;
  for (const effect of effects) {
    if (
      !isObj(effect) ||
      !EFFECT_TYPES.includes(
        (effect as unknown as { type: (typeof EFFECT_TYPES)[number] }).type,
      )
    ) {
      err(`${label}: invalid effect`);
      continue;
    }
    if (effect.type === "damage" && !isNum(effect.powerMultiplier))
      err(`${label}: damage needs "powerMultiplier"`);
    if (
      effect.type === "damage" &&
      effect.undodgeable !== undefined &&
      typeof effect.undodgeable !== "boolean"
    )
      err(`${label}: "undodgeable" must be a boolean`);
    if (effect.type === "applyStatus" && !statusIds.has(effect.statusId))
      err(`${label} references unknown status "${effect.statusId}"`);
    if (
      effect.requiresHit !== undefined &&
      typeof effect.requiresHit !== "boolean"
    )
      err(`${label}: "requiresHit" must be a boolean`);
    if (effect.type === "damage" && effect.on !== "self") damageSeen = true;
    else if (isAttack && !damageSeen && needsHit(effect))
      err(
        `${label}: effect "${effect.type}" requires a hit and must come after a "damage" effect`,
      );
  }
}

function validateCharacter(
  c: Obj,
  label: string,
  err: (m: string) => void,
): void {
  if (!isStr(c.name)) err(`${label}: "name" is required`);
  if (!CLASSES.includes(c.class as string)) err(`${label}: invalid "class"`);
  if (!COMPLEXITIES.includes(c.complexity as string))
    err(`${label}: invalid "complexity"`);
  if (!Array.isArray(c.skills) || c.skills.length === 0)
    err(`${label}: "skills" must be a non-empty list`);
  const stats = c.stats;
  if (!isObj(stats)) return err(`${label}: "stats" is required`);
  for (const field of ["hp", "energy", "power"]) {
    if (!isNum(stats[field]) || (stats[field] as number) <= 0)
      err(`${label}: stats.${field} must be > 0`);
  }
  for (const field of ["hp", "energy"]) {
    if (isNum(stats[field]) && !Number.isInteger(stats[field]))
      err(`${label}: stats.${field} must be an integer`);
  }
  if (!isNum(stats.armor) || stats.armor < 0 || stats.armor > 1)
    err(`${label}: stats.armor must be a fraction between 0 and 1`);
  if (
    !isNum(stats.evasion) ||
    !Number.isInteger(stats.evasion) ||
    stats.evasion < EVASION_MIN ||
    stats.evasion > EVASION_MAX
  ) {
    err(
      `${label}: stats.evasion must be an integer between ${EVASION_MIN} and ${EVASION_MAX}`,
    );
  }
  const speed = stats.speed;
  if (
    !isObj(speed) ||
    !isNum(speed.min) ||
    !isNum(speed.max) ||
    speed.min > speed.max
  )
    err(`${label}: stats.speed needs min <= max`);
}
