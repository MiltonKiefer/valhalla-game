import { CharacterRepository, rawCharacterData, type CharacterConfig } from '@/features/characters';
import { SkillRepository, rawSkillData, type SkillDefinition } from '@/features/skills';
import { StatusRepository, rawStatusData, type StatusDefinition } from '@/features/statuses';
import { validateGameData, type RawGameData } from './validateGameData';

/** Conteúdo de jogo já validado e tipado, injetado no Game Core. */
export interface GameContent {
  characters: CharacterRepository;
  skills: SkillRepository;
  statuses: StatusRepository;
}

export class GameDataError extends Error {
  constructor(readonly errors: string[]) {
    super(`Invalid game data:\n- ${errors.join('\n- ')}`);
    this.name = 'GameDataError';
  }
}

/** Valida os dados brutos e monta os repositórios. Lança GameDataError se algo estiver errado. */
export function createGameContent(raw: RawGameData): GameContent {
  const errors = validateGameData(raw);
  if (errors.length > 0) throw new GameDataError(errors);
  return {
    characters: new CharacterRepository(raw.characters as CharacterConfig[]),
    skills: new SkillRepository(raw.skills as SkillDefinition[]),
    statuses: new StatusRepository(raw.statuses as StatusDefinition[]),
  };
}

let defaultContent: GameContent | undefined;

/** Carrega (uma única vez) os JSONs oficiais do projeto. */
export function loadDefaultGameContent(): GameContent {
  defaultContent ??= createGameContent(getDefaultRawGameData());
  return defaultContent;
}

export function getDefaultRawGameData(): RawGameData {
  return { characters: rawCharacterData, skills: rawSkillData, statuses: rawStatusData };
}
