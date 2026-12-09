export type TeamId = 'player' | 'enemy';

export function opposingTeam(teamId: TeamId): TeamId {
  return teamId === 'player' ? 'enemy' : 'player';
}

export type { BattleEvent, TurnOrderEntry } from './BattleEvent';
