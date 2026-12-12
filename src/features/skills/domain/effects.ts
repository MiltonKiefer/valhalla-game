import { calculateFinalDamage, effectiveArmor, type Character } from '@/features/characters';
import { roundGameValue } from '@/shared/utils/rounding';
import { getAttackerModifiers } from '@/features/statuses';
import type { SkillContext } from './SkillContext';

interface EffectBase {
  /** `targets` (padrão): alvos da habilidade. `self`: o usuário. */
  on?: 'targets' | 'self';
}

export interface DamageEffect extends EffectBase {
  type: 'damage';
  /** Fração do Power (1 = 100%). */
  powerMultiplier: number;
  /** Acertos por alvo; cada Acerto aplica Armor separadamente. */
  hits?: number;
  /** Dano fixo somado por ponto de Energy atual do usuário. */
  flatPerEnergy?: number;
  /** Soma `perPoint` ao multiplicador para cada ponto do recurso do usuário. */
  multiplierPerResource?: { resource: string; perPoint: number };
}
export interface HealEffect extends EffectBase { type: 'heal'; powerMultiplier: number }
export interface ApplyStatusEffect extends EffectBase {
  type: 'applyStatus';
  statusId: string;
  /** Turnos do aplicador; null = permanente. */
  duration: number | null;
  intensity?: number;
}
export interface ModifyEnergyEffect extends EffectBase { type: 'modifyEnergy'; amount: number }
export interface GainResourceEffect extends EffectBase { type: 'gainResource'; resource: string; amount: number }
export interface ConsumeResourceEffect extends EffectBase { type: 'consumeResource'; resource: string; amount: number | 'all' }

export type EffectSpec = DamageEffect | HealEffect | ApplyStatusEffect | ModifyEnergyEffect | GainResourceEffect | ConsumeResourceEffect;

export const EFFECT_TYPES: EffectSpec['type'][] = ['damage', 'heal', 'applyStatus', 'modifyEnergy', 'gainResource', 'consumeResource'];

/** Executa os efeitos em ordem, cada um sobre os seus destinatários ainda vivos. */
export function runEffects(effects: readonly EffectSpec[], ctx: SkillContext, skillId: string): void {
  for (const effect of effects) {
    const recipients = effect.on === 'self' ? [ctx.user] : ctx.targets;
    for (const target of recipients) {
      if (!target.isAlive) continue;
      applyEffect(effect, target, ctx, skillId);
    }
  }
}

function applyEffect(effect: EffectSpec, target: Character, ctx: SkillContext, skillId: string): void {
  const { user, emit } = ctx;
  switch (effect.type) {
    case 'damage':
      return applyDamage(effect, target, ctx, skillId);
    case 'heal': {
      const amount = target.heal(roundGameValue(user.power * effect.powerMultiplier));
      emit({ type: 'heal', sourceId: user.instanceId, targetId: target.instanceId, amount, hpAfter: target.hp });
      return;
    }
    case 'applyStatus': {
      const instance = ctx.statusManager.apply(target, effect.statusId, {
        source: user,
        duration: effect.duration,
        intensity: effect.intensity,
        round: ctx.round,
      });
      emit({
        type: 'statusApplied',
        targetId: target.instanceId,
        sourceId: user.instanceId,
        statusId: effect.statusId,
        duration: instance.remaining,
        intensity: instance.intensity,
      });
      return;
    }
    case 'modifyEnergy': {
      const delta = target.changeEnergy(effect.amount);
      if (delta !== 0) emit({ type: 'energyChanged', characterId: target.instanceId, delta, energyAfter: target.energy });
      return;
    }
    case 'gainResource':
    case 'consumeResource': {
      const wanted =
        effect.type === 'gainResource'
          ? effect.amount
          : -(effect.amount === 'all' ? target.getResource(effect.resource) : effect.amount);
      const delta = target.changeResource(effect.resource, wanted);
      if (delta !== 0) {
        emit({ type: 'resourceChanged', characterId: target.instanceId, resource: effect.resource, delta, valueAfter: target.getResource(effect.resource) });
      }
      return;
    }
  }
}

function applyDamage(effect: DamageEffect, target: Character, ctx: SkillContext, skillId: string): void {
  const { user, emit } = ctx;
  const resourceBonus = effect.multiplierPerResource
    ? user.getResource(effect.multiplierPerResource.resource) * effect.multiplierPerResource.perPoint
    : 0;
  // Dano bruto de UM Acerto; o Ataque todo soma os Acertos (attackDamage, abaixo).
  const hitDamage = user.power * (effect.powerMultiplier + resourceBonus) + user.energy * (effect.flatPerEnergy ?? 0);

  // Status do alvo aplicados por quem ataca (ex.: Hunter's Mark) alteram cada Acerto.
  const modifiers = getAttackerModifiers(target.statuses, user.instanceId);
  // Penetração subtrai pontos de Armor (10% - 10% = 0), sem deixá-la negativa.
  const finalDamage = calculateFinalDamage(hitDamage, effectiveArmor(target.armor, modifiers.armorPierce));

  const hits: number[] = [];
  for (let i = 0; i < (effect.hits ?? 1) && target.isAlive; i++) hits.push(target.takeDamage(finalDamage));
  // Dano total do Ataque contra este alvo: a soma de todos os Acertos que causaram dano.
  const attackDamage = hits.reduce((sum, hit) => sum + hit, 0);
  emit({ type: 'damage', sourceId: user.instanceId, targetId: target.instanceId, skillId, hits, total: attackDamage, hpAfter: target.hp });

  if (target.hp <= 0) {
    ctx.statusManager.markDead(target, ctx.round);
    emit({ type: 'characterDied', characterId: target.instanceId });
  }

  if (modifiers.lifesteal > 0 && attackDamage > 0 && user.isAlive) {
    const amount = user.heal(roundGameValue(attackDamage * modifiers.lifesteal));
    if (amount > 0) emit({ type: 'heal', sourceId: user.instanceId, targetId: user.instanceId, amount, hpAfter: user.hp });
  }
}
