export type StatName = 'power' | 'armor' | 'speed' | 'evasion';
export type StatusPolarity = 'positive' | 'negative';
export type StatusStacking = 'stack' | 'refresh';
export type StatusFlag = 'stun' | 'dead';

export type StatusModifier =
  | { type: 'stat'; stat: StatName; value?: number }
  | { type: 'attacker'; armorPierce?: number; lifesteal?: number }
  | { type: 'flag'; flag: StatusFlag };

export interface StatusDefinition {
  id: string;
  name: string;
  description: string;
  polarity: StatusPolarity;
  stacking: StatusStacking;
  modifiers: StatusModifier[];
}

export interface StatusInstance {
  definition: StatusDefinition;
  sourceId: string;
  /** Turnos restantes do aplicador; null = permanente. */
  remaining: number | null;
  intensity: number;
  appliedRound: number;
}

export function sumStatModifier(statuses: readonly StatusInstance[], stat: StatName): number {
  let total = 0;
  for (const status of statuses) {
    for (const modifier of status.definition.modifiers) {
      if (modifier.type === 'stat' && modifier.stat === stat) total += modifier.value ?? status.intensity;
    }
  }
  return total;
}

export function hasStatusFlag(statuses: readonly StatusInstance[], flag: StatusFlag): boolean {
  return statuses.some((s) => s.definition.modifiers.some((m) => m.type === 'flag' && m.flag === flag));
}

export interface AttackerModifiers {
  armorPierce: number;
  lifesteal: number;
}

/** Combina (somando) os modificadores de ataque dos status do alvo aplicados por `attackerId`. */
export function getAttackerModifiers(targetStatuses: readonly StatusInstance[], attackerId: string): AttackerModifiers {
  const result: AttackerModifiers = { armorPierce: 0, lifesteal: 0 };
  for (const status of targetStatuses) {
    if (status.sourceId !== attackerId) continue;
    for (const modifier of status.definition.modifiers) {
      if (modifier.type === 'attacker') {
        result.armorPierce += modifier.armorPierce ?? 0;
        result.lifesteal += modifier.lifesteal ?? 0;
      }
    }
  }
  return result;
}
