import { Character, type CharacterConfig } from '@/features/characters';
import { TEAM_SIZE } from '@/shared/constants';
import type { TeamId } from '@/shared/types';

export class Team {
  constructor(
    readonly id: TeamId,
    readonly members: readonly Character[],
  ) {}

  get aliveMembers(): Character[] {
    return this.members.filter((m) => m.isAlive);
  }

  /** A equipe é derrotada quando não há mais personagens aptos a continuar. */
  get isDefeated(): boolean {
    return this.aliveMembers.length === 0;
  }
}

export type BattleTeams = Record<TeamId, Team>;

export interface CreateTeamOptions {
  size?: number;
}

/** Cria uma equipe; a ordem dos ids define as posições (slots) em campo. */
export function createTeam(
  id: TeamId,
  characterIds: readonly string[],
  getConfig: (characterId: string) => CharacterConfig,
  options: CreateTeamOptions = {},
): Team {
  const size = options.size ?? TEAM_SIZE;
  if (characterIds.length !== size) throw new Error(`A team needs exactly ${size} characters (got ${characterIds.length}).`);
  if (new Set(characterIds).size !== characterIds.length) throw new Error('A team cannot repeat the same character.');
  return new Team(id, characterIds.map((characterId, slot) => new Character(getConfig(characterId), id, slot)));
}
