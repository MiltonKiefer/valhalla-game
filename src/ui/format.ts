import type { CharacterClass } from '@/features/characters';
import type { UnusableReason } from '@/features/skills';
import type { BattleEvent } from '@/shared/types';

/** Valores decimais (Speed). Dano, HP e Energy já chegam inteiros do Game Core. */
export const fmt = (value: number): string => (Number.isInteger(value) ? String(value) : value.toFixed(1));
export const percent = (fraction: number): string => `${Math.round(fraction * 100)}%`;

export const CLASS_LABEL: Record<CharacterClass, string> = { TANK: 'Tank', DAMAGE: 'Damage', SUPPORT: 'Support', HYBRID: 'Hybrid' };

export const UNUSABLE_LABEL: Record<UnusableReason, string> = {
  dead: 'Derrotado',
  stunned: 'Atordoado',
  notEnoughEnergy: 'Energia insuficiente',
  onCooldown: 'Em recarga',
  useLimitReached: 'Limite de usos atingido',
};

export interface EventNames {
  character(id: string): string;
  skill(id: string): string;
  status(id: string): string;
}

/** Texto do log para um evento, ou null quando o evento só interessa à animação. */
export function formatEvent(event: BattleEvent, names: EventNames): string | null {
  switch (event.type) {
    case 'roundStarted':
      return `Rodada ${event.round}. Ordem: ${event.order.map((o) => names.character(o.characterId)).join(', ')}.`;
    case 'turnSkipped':
      return event.reason === 'stunned'
        ? `${names.character(event.actorId)} está atordoado e perde o turno.`
        : `${names.character(event.actorId)} não tinha ação planejada.`;
    case 'actionCancelled': {
      const who = names.character(event.actorId);
      if (event.reason === 'actorDied') return `A ação de ${who} foi cancelada: ele foi derrotado.`;
      if (event.reason === 'targetInvalid') return `A ação de ${who} foi cancelada: o alvo já foi derrotado.`;
      return `A ação de ${who} foi cancelada: habilidade indisponível.`;
    }
    case 'skillUsed':
      return `${names.character(event.actorId)} usa ${names.skill(event.skillId)}.`;
    case 'damage':
      return event.hits.length > 1
        ? `${names.character(event.targetId)} sofre ${event.total} de dano (${event.hits.join(' + ')}).`
        : `${names.character(event.targetId)} sofre ${event.total} de dano.`;
    case 'heal':
      return `${names.character(event.targetId)} recupera ${event.amount} HP.`;
    case 'energyChanged':
      return event.reason === 'focus' ? `${names.character(event.characterId)} ganha ${event.delta} de Energy por ser focado.` : null;
    case 'statusApplied':
      return `${names.character(event.targetId)} recebe ${names.status(event.statusId)}.`;
    case 'statusExpired':
      return `${names.status(event.statusId)} termina em ${names.character(event.characterId)}.`;
    case 'characterDied':
      return `${names.character(event.characterId)} foi derrotado!`;
    case 'battleEnded':
      return event.winner === 'player' ? 'Vitória! A equipe inimiga foi derrotada.' : 'Derrota. Sua equipe foi derrotada.';
    default:
      return null;
  }
}
