import type { TeamId } from "./index";

export interface TurnOrderEntry {
  characterId: string;
  speed: number;
}

/** Resultado do sorteio de Esquiva de um Acerto. */
export type HitOutcome = "hit" | "dodge" | "parry";

export interface HitResult {
  outcome: HitOutcome;
  /** HP removido por este Acerto (0 em desvio e Parry). */
  damage: number;
}

/**
 * Eventos emitidos pelo Game Core. React e Phaser os consomem para exibir o
 * que aconteceu; nenhuma regra depende deles.
 */
export type BattleEvent =
  | { type: "roundStarted"; round: number; order: TurnOrderEntry[] }
  | { type: "turnStarted"; round: number; actorId: string }
  | { type: "turnSkipped"; actorId: string; reason: "stunned" | "noAction" }
  | {
      type: "actionCancelled";
      actorId: string;
      skillId?: string;
      reason: "actorDied" | "targetInvalid" | "skillUnavailable";
    }
  | { type: "skillUsed"; actorId: string; skillId: string; targetIds: string[] }
  | {
      type: "damage";
      sourceId: string;
      targetId: string;
      skillId: string;
      hits: HitResult[];
      total: number;
      hpAfter: number;
    }
  | {
      type: "parry";
      characterId: string;
      sourceId: string;
      healed: number;
      energyGained: number;
      hpAfter: number;
      energyAfter: number;
    }
  | {
      type: "heal";
      sourceId: string;
      targetId: string;
      amount: number;
      hpAfter: number;
    }
  | {
      type: "energyChanged";
      characterId: string;
      delta: number;
      energyAfter: number;
      /** `focus`: ganho por ter sido ferido por dois ou mais Ataques na rodada. Ausente nas demais mudanças. */
      reason?: "focus";
    }
  | {
      type: "resourceChanged";
      characterId: string;
      resource: string;
      delta: number;
      valueAfter: number;
    }
  | {
      type: "statusApplied";
      targetId: string;
      sourceId: string;
      statusId: string;
      duration: number | null;
      intensity: number;
    }
  | { type: "statusExpired"; characterId: string; statusId: string }
  | { type: "characterDied"; characterId: string }
  | { type: "battleEnded"; winner: TeamId };
