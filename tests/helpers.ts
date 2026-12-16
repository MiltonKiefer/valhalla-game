import { Battle } from "@/features/battle";
import type { CharacterConfig } from "@/features/characters";
import {
  createGameContent,
  getDefaultRawGameData,
  type GameContent,
} from "@/features/gameData";
import type { SkillDefinition } from "@/features/skills";
import { createTeam } from "@/features/teams";
import type { BattleEvent } from "@/shared/types";
import { createSeededRng, type Rng } from "@/shared/utils/random";

/** Habilidades de teste simples: BS (+1 energia) e SS (custo 2, cooldown 1, 200% de dano). */
export const testSkills: SkillDefinition[] = [
  {
    id: "test-basic",
    name: "Hit",
    description: "",
    category: "BS",
    targetType: "SingleEnemy",
    energyCost: 0,
    energyGain: 1,
    cooldown: 0,
    executor: "damage",
    parameters: { powerMultiplier: 1 },
  },
  {
    id: "test-special",
    name: "Big Hit",
    description: "",
    category: "SS",
    targetType: "SingleEnemy",
    energyCost: 2,
    energyGain: 0,
    cooldown: 1,
    executor: "damage",
    parameters: { powerMultiplier: 2 },
  },
];

/** Personagem de teste com valores fixos (Speed sem variação, Evasion 0). */
export function fixture(
  id: string,
  overrides: Partial<CharacterConfig["stats"]> = {},
): CharacterConfig {
  return {
    id,
    name: id,
    description: "",
    class: "DAMAGE",
    complexity: "Simple",
    stats: {
      hp: 100,
      energy: 10,
      power: 10,
      armor: 0,
      evasion: 0,
      speed: { min: 10, max: 10 },
      ...overrides,
    },
    skills: ["test-basic", "test-special"],
  };
}

/** Zera a Evasion: o Acerto não sorteia e sempre acerta. */
const withoutEvasion = (c: CharacterConfig): CharacterConfig => ({
  ...c,
  stats: { ...c.stats, evasion: 0 },
});

/**
 * Conteúdo padrão + personagens de teste. Por padrão, a Evasion dos personagens reais é zerada:
 * os testes de regra contam com todo Acerto acertando. Testes de Esquiva usam `keepEvasion`.
 */
export function contentWith(
  characters: CharacterConfig[],
  { keepEvasion = false } = {},
): GameContent {
  const raw = getDefaultRawGameData();
  const real = raw.characters as CharacterConfig[];
  return createGameContent({
    characters: [
      ...(keepEvasion ? real : real.map(withoutEvasion)),
      ...characters,
    ],
    skills: [...raw.skills, ...testSkills],
    statuses: raw.statuses,
  });
}

/** Conteúdo padrão com a Evasion dos personagens reais zerada (veja `contentWith`). */
export const contentWithoutEvasion = (): GameContent => contentWith([]);

/** Rng que produz as rolagens de Esquiva dadas (1 a 100), em ordem. Usa o meio do intervalo: 0.29 * 100 = 28.999... */
export function rollsRng(rolls: number[]): Rng {
  const queue = rolls.map((roll) => (roll - 0.5) / 100);
  return {
    next: () => {
      const value = queue.shift();
      if (value === undefined) throw new Error("rollsRng: sem rolagens");
      return value;
    },
  };
}

/** Por padrão, personagens reais com Evasion 0 (veja `contentWith`). */
export function makeBattle(
  playerIds: string[],
  enemyIds: string[],
  content: GameContent = contentWithoutEvasion(),
  seed = 1,
): Battle {
  const getConfig = (id: string) => content.characters.get(id);
  return new Battle(
    {
      player: createTeam("player", playerIds, getConfig),
      enemy: createTeam("enemy", enemyIds, getConfig),
    },
    content,
    createSeededRng(seed),
  );
}

export type Plan = [actorId: string, skillId: string, targetId?: string];

/** Inicia uma rodada, planeja as ações indicadas e resolve tudo. */
export function playRound(battle: Battle, plans: Plan[] = []): BattleEvent[] {
  const events = battle.startRound();
  for (const [actor, skill, target] of plans) {
    const result = battle.planAction(actor, skill, target);
    if (!result.ok)
      throw new Error(`plan failed for ${actor}/${skill}: ${result.reason}`);
  }
  return [...events, ...battle.resolveRound()];
}

export const eventsOfType = <T extends BattleEvent["type"]>(
  events: BattleEvent[],
  type: T,
) =>
  events.filter((e): e is Extract<BattleEvent, { type: T }> => e.type === type);

export function teamOf3(
  prefix: string,
  overrides: Partial<CharacterConfig["stats"]> = {},
): CharacterConfig[] {
  return ["a", "b", "c"].map((s) => fixture(`${prefix}-${s}`, overrides));
}
