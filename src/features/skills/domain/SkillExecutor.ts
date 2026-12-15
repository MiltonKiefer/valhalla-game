import { runEffects, type EffectSpec } from "./effects";
import type { Skill, SkillDefinition } from "./Skill";
import type { SkillContext } from "./SkillContext";

export type SkillExecutorFn = (skill: Skill, ctx: SkillContext) => void;

/**
 * Executores genéricos configuráveis por JSON.
 * - `damage`: atalho para habilidade que só causa dano (parameters: powerMultiplier, hits).
 * - `effects`: lista ordenada de efeitos (parameters.effects).
 * Comportamentos realmente exclusivos entram com `registerSkillExecutor`.
 */
const executors = new Map<string, SkillExecutorFn>([
  [
    "damage",
    (skill, ctx) =>
      runEffects(getSkillEffects(skill.definition), ctx, skill.id),
  ],
  [
    "effects",
    (skill, ctx) =>
      runEffects(getSkillEffects(skill.definition), ctx, skill.id),
  ],
]);

export function registerSkillExecutor(
  name: string,
  executor: SkillExecutorFn,
): void {
  executors.set(name, executor);
}

export function isKnownExecutor(name: string): boolean {
  return executors.has(name);
}

/** Lista de efeitos declarada pelos parâmetros dos executores genéricos (vazia para executores customizados). */
export function getSkillEffects(definition: SkillDefinition): EffectSpec[] {
  const p = definition.parameters;
  if (definition.executor === "damage") {
    return [
      {
        type: "damage",
        powerMultiplier: p.powerMultiplier as number,
        hits: p.hits as number | undefined,
        undodgeable: p.undodgeable as boolean | undefined,
      },
    ];
  }
  if (definition.executor === "effects")
    return (p.effects as EffectSpec[] | undefined) ?? [];
  return [];
}

/**
 * Executa uma habilidade já validada: paga o custo, inicia o cooldown, aplica os efeitos e concede a energia de ganho.
 * Em Ataques, o ganho só vem se algum Acerto acertou
 */
export function executeSkill(skill: Skill, baseCtx: SkillContext): void {
  const ctx: SkillContext = skill.isAttack
    ? { ...baseCtx, landed: new Set() }
    : baseCtx;
  const { user, emit } = ctx;
  const def = skill.definition;
  const executor = executors.get(def.executor);
  if (!executor) throw new Error(`Unknown skill executor: ${def.executor}`);

  emit({
    type: "skillUsed",
    actorId: user.instanceId,
    skillId: skill.id,
    targetIds: ctx.targets.map((t) => t.instanceId),
  });

  if (def.energyCost > 0) {
    const delta = user.changeEnergy(-def.energyCost);
    emit({
      type: "energyChanged",
      characterId: user.instanceId,
      delta,
      energyAfter: user.energy,
    });
  }
  user.registerSkillUse(skill.id, def.cooldown);

  executor(skill, ctx);

  const landedAny = !ctx.landed || ctx.landed.size > 0; // não-Ataque sempre ganha
  if (def.energyGain > 0 && landedAny) {
    const delta = user.changeEnergy(def.energyGain);
    if (delta !== 0)
      emit({
        type: "energyChanged",
        characterId: user.instanceId,
        delta,
        energyAfter: user.energy,
      });
  }
}
