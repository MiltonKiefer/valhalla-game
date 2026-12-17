import {
  calculateFinalDamage,
  effectiveArmor,
  PARRY_ENERGY_GAIN,
  PARRY_HEAL,
  rollHit,
  type Character,
} from "@/features/characters";
import { roundGameValue } from "@/shared/utils/rounding";
import { getAttackerModifiers } from "@/features/statuses";
import type { SkillContext } from "./SkillContext";
import type { BattleEvent, HitResult } from "@/shared/types";

interface EffectBase {
  /** `targets` (padrão): alvos da habilidade. `self`: o usuário. */
  on?: "targets" | "self";
  /** Em Ataques: exige que o alvo tenha sido acertado. O padrão vem de `needsHit`. */
  requiresHit?: boolean;
}

export interface DamageEffect extends EffectBase {
  type: "damage";
  /** Fração do Power (1 = 100%). */
  powerMultiplier: number;
  /** Acertos por alvo; cada Acerto aplica Armor separadamente. */
  hits?: number;
  /** Dano fixo somado por ponto de Energy atual do usuário. */
  flatPerEnergy?: number;
  /** Soma `perPoint` ao multiplicador para cada ponto do recurso do usuário. */
  multiplierPerResource?: { resource: string; perPoint: number };
  /** Se true, o ataque não pode ser desviado. */
  undodgeable?: boolean;
}
export interface HealEffect extends EffectBase {
  type: "heal";
  powerMultiplier: number;
}
export interface ApplyStatusEffect extends EffectBase {
  type: "applyStatus";
  statusId: string;
  /** Turnos do aplicador; null = permanente. */
  duration: number | null;
  intensity?: number;
}
export interface ModifyEnergyEffect extends EffectBase {
  type: "modifyEnergy";
  amount: number;
}
export interface GainResourceEffect extends EffectBase {
  type: "gainResource";
  resource: string;
  amount: number;
}
export interface ConsumeResourceEffect extends EffectBase {
  type: "consumeResource";
  resource: string;
  amount: number | "all";
}

export type EffectSpec =
  | DamageEffect
  | HealEffect
  | ApplyStatusEffect
  | ModifyEnergyEffect
  | GainResourceEffect
  | ConsumeResourceEffect;

export const EFFECT_TYPES: EffectSpec["type"][] = [
  "damage",
  "heal",
  "applyStatus",
  "modifyEnergy",
  "gainResource",
  "consumeResource",
];

/** Efeitos que valem mesmo se o Ataque errar: o próprio dano e o gasto de recursos na ativação. */
const HIT_INDEPENDENT: ReadonlySet<EffectSpec["type"]> = new Set([
  "damage",
  "consumeResource",
]);

/** Se o efeito, dentro de um Ataque, só acontece quando o alvo é acertado. */
export function needsHit(effect: EffectSpec): boolean {
  return effect.requiresHit ?? !HIT_INDEPENDENT.has(effect.type);
}

/** Em um Ataque, `targets` exige que aquele alvo tenha sido acertado; `self`, que algum tenha sido. */
function hitAllows(
  effect: EffectSpec,
  target: Character,
  ctx: SkillContext,
): boolean {
  if (!ctx.landed || !needsHit(effect)) return true;
  return effect.on === "self"
    ? ctx.landed.size > 0
    : ctx.landed.has(target.instanceId);
}

/** Executa os efeitos em ordem, cada um sobre os seus destinatários ainda vivos. */
export function runEffects(
  effects: readonly EffectSpec[],
  ctx: SkillContext,
  skillId: string,
): void {
  for (const effect of effects) {
    const recipients = effect.on === "self" ? [ctx.user] : ctx.targets;
    for (const target of recipients) {
      if (!target.isAlive || !hitAllows(effect, target, ctx)) continue;
      applyEffect(effect, target, ctx, skillId);
    }
  }
}

function applyEffect(
  effect: EffectSpec,
  target: Character,
  ctx: SkillContext,
  skillId: string,
): void {
  const { user, emit } = ctx;
  switch (effect.type) {
    case "damage":
      return applyDamage(effect, target, ctx, skillId);
    case "heal": {
      const amount = target.heal(
        roundGameValue(user.power * effect.powerMultiplier),
      );
      emit({
        type: "heal",
        sourceId: user.instanceId,
        targetId: target.instanceId,
        amount,
        hpAfter: target.hp,
      });
      return;
    }
    case "applyStatus": {
      const instance = ctx.statusManager.apply(target, effect.statusId, {
        source: user,
        duration: effect.duration,
        intensity: effect.intensity,
        round: ctx.round,
      });
      emit({
        type: "statusApplied",
        targetId: target.instanceId,
        sourceId: user.instanceId,
        statusId: effect.statusId,
        duration: instance.remaining,
        intensity: instance.intensity,
      });
      return;
    }
    case "modifyEnergy": {
      const delta = target.changeEnergy(effect.amount);
      if (delta !== 0)
        emit({
          type: "energyChanged",
          characterId: target.instanceId,
          delta,
          energyAfter: target.energy,
        });
      return;
    }
    case "gainResource":
    case "consumeResource": {
      const wanted =
        effect.type === "gainResource"
          ? effect.amount
          : -(effect.amount === "all"
              ? target.getResource(effect.resource)
              : effect.amount);
      const delta = target.changeResource(effect.resource, wanted);
      if (delta !== 0) {
        emit({
          type: "resourceChanged",
          characterId: target.instanceId,
          resource: effect.resource,
          delta,
          valueAfter: target.getResource(effect.resource),
        });
      }
      return;
    }
  }
}

function applyDamage(
  effect: DamageEffect,
  target: Character,
  ctx: SkillContext,
  skillId: string,
): void {
  const { user, emit } = ctx;
  const resourceBonus = effect.multiplierPerResource
    ? user.getResource(effect.multiplierPerResource.resource) *
      effect.multiplierPerResource.perPoint
    : 0;

  // Dano bruto de UM Acerto; o Ataque todo soma os Acertos (attackDamage, abaixo).
  const hitDamage =
    user.power * (effect.powerMultiplier + resourceBonus) +
    user.energy * (effect.flatPerEnergy ?? 0);

  // Status do alvo aplicados por quem ataca (ex.: Hunter's Mark) alteram cada Acerto.
  const modifiers = getAttackerModifiers(target.statuses, user.instanceId);

  // Penetração subtrai de Armor, sem deixá-la negativa.
  const finalDamage = calculateFinalDamage(
    hitDamage,
    effectiveArmor(target.armor, modifiers.armorPierce),
  );

  const evasion = target.evasion;
  const hits: HitResult[] = [];
  // Recompensas do Parry valem na hora; os eventos saem depois do `damage`, na ordem dos Acertos.
  const parries: BattleEvent[] = [];

  for (let i = 0; i < (effect.hits ?? 1) && target.isAlive; i++) {
    const outcome = rollHit(ctx.rng, evasion, effect.undodgeable);
    if (outcome === "hit") {
      hits.push({ outcome, damage: target.takeDamage(finalDamage) });
      ctx.landed?.add(target.instanceId);
      continue;
    }
    hits.push({ outcome, damage: 0 });
    if (outcome === "parry") {
      const healed = target.heal(PARRY_HEAL);
      const energyGained = target.changeEnergy(PARRY_ENERGY_GAIN);
      parries.push({
        type: "parry",
        characterId: target.instanceId,
        sourceId: user.instanceId,
        healed,
        energyGained,
        hpAfter: target.hp,
        energyAfter: target.energy,
      });
    }
  }

  // Dano total do Ataque contra este alvo: a soma dos Acertos (desvio e Parry valem 0).
  const attackDamage = hits.reduce((sum, hit) => sum + hit.damage, 0);
  emit({
    type: "damage",
    sourceId: user.instanceId,
    targetId: target.instanceId,
    skillId,
    hits,
    total: attackDamage,
    hpAfter: target.hp,
  });
  parries.forEach(emit);

  if (target.hp <= 0) {
    ctx.statusManager.markDead(target, ctx.round);
    emit({ type: "characterDied", characterId: target.instanceId });
  }

  if (modifiers.lifesteal > 0 && attackDamage > 0 && user.isAlive) {
    const amount = user.heal(
      roundGameValue(attackDamage * modifiers.lifesteal),
    );
    if (amount > 0)
      emit({
        type: "heal",
        sourceId: user.instanceId,
        targetId: user.instanceId,
        amount,
        hpAfter: user.hp,
      });
  }
}
