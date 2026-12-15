import type { Character } from "@/features/characters";
import type { StatusManager } from "@/features/statuses";
import type { BattleEvent } from "@/shared/types";
import type { Rng } from "@/shared/utils/random";

/** Tudo que uma habilidade precisa para executar, sem conhecer Battle, React ou Phaser. */
export interface SkillContext {
  user: Character;
  targets: Character[];
  round: number;
  statusManager: StatusManager;
  rng: Rng;
  /** Só em Ataques: alvos que sofreram ao menos um Acerto. */
  landed?: Set<string>;
  emit: (event: BattleEvent) => void;
}
