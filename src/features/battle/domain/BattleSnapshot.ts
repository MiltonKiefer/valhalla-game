import type { CharacterClass, Complexity } from "@/features/characters";
import type {
  SkillCategory,
  TargetType,
  UnusableReason,
} from "@/features/skills";
import type { StatusPolarity } from "@/features/statuses";
import type { TeamId, TurnOrderEntry } from "@/shared/types";
import type { Battle, BattlePhase } from "./Battle";
import type { PlannedAction } from "./ActionQueue";

/** Visão somente-leitura da batalha para React e Phaser. */
export interface SkillSnapshot {
  id: string;
  name: string;
  description: string;
  category: SkillCategory;
  targetType: TargetType;
  requiresTarget: boolean;
  energyCost: number;
  energyGain: number;
  cooldown: number;
  cooldownRemaining: number;
  usesLeft?: number;
  usable: boolean;
  unusableReason?: UnusableReason;
}

export interface StatusSnapshot {
  id: string;
  name: string;
  description: string;
  polarity: StatusPolarity;
  remaining: number | null;
  intensity: number;
  sourceName: string;
}

export interface CharacterSnapshot {
  id: string;
  definitionId: string;
  name: string;
  characterClass: CharacterClass;
  complexity: Complexity;
  teamId: TeamId;
  slot: number;
  alive: boolean;
  stunned: boolean;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  power: number;
  armor: number;
  evasion: number;
  speedMin: number;
  speedMax: number;
  resources: { name: string; value: number; max: number }[];
  statuses: StatusSnapshot[];
  skills: SkillSnapshot[];
}

export interface BattleSnapshot {
  round: number;
  phase: BattlePhase;
  winner?: TeamId;
  characters: CharacterSnapshot[];
  turnOrder: TurnOrderEntry[];
  nextActorId?: string;
  plannedActions: PlannedAction[];
}

export function createBattleSnapshot(battle: Battle): BattleSnapshot {
  const nameOf = (id: string) => battle.getCharacter(id)?.name ?? id;
  return {
    round: battle.round,
    phase: battle.phase,
    winner: battle.winner,
    turnOrder: battle.turnOrder,
    nextActorId: battle.nextActorId,
    plannedActions: battle.queue.all(),
    characters: battle.characters.map((c) => {
      const speed = c.speedRange;
      return {
        id: c.instanceId,
        definitionId: c.definitionId,
        name: c.name,
        characterClass: c.characterClass,
        complexity: c.config.complexity,
        teamId: c.teamId,
        slot: c.slot,
        alive: c.isAlive,
        stunned: c.isStunned,
        hp: c.hp,
        maxHp: c.maxHp,
        energy: c.energy,
        maxEnergy: c.maxEnergy,
        power: c.power,
        armor: c.armor,
        evasion: c.evasion,
        speedMin: speed.min,
        speedMax: speed.max,
        resources: c.resourceNames.map((name) => ({
          name,
          value: c.getResource(name),
          max: c.getResourceMax(name) ?? 0,
        })),
        statuses: c.statuses
          .filter((s) => s.definition.id !== "death")
          .map((s) => ({
            id: s.definition.id,
            name: s.definition.name,
            description: s.definition.description,
            polarity: s.definition.polarity,
            remaining: s.remaining,
            intensity: s.intensity,
            sourceName: nameOf(s.sourceId),
          })),
        skills: battle.getSkillsOf(c).map((skill) => {
          const def = skill.definition;
          const availability = skill.canUse(c);
          return {
            id: skill.id,
            name: skill.name,
            description: def.description,
            category: skill.category,
            targetType: skill.targetType,
            requiresTarget: skill.requiresTargetSelection,
            energyCost: def.energyCost,
            energyGain: def.energyGain,
            cooldown: def.cooldown,
            cooldownRemaining: c.getCooldown(skill.id),
            usesLeft:
              def.useLimit === undefined
                ? undefined
                : def.useLimit - c.getSkillUses(skill.id),
            usable: availability.usable,
            unusableReason: availability.usable
              ? undefined
              : availability.reason,
          };
        }),
      };
    }),
  };
}
