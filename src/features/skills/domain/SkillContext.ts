import type { Character } from '@/features/characters';
import type { StatusManager } from '@/features/statuses';
import type { BattleEvent } from '@/shared/types';

/** Tudo que uma habilidade precisa para executar, sem conhecer Battle, React ou Phaser. */
export interface SkillContext {
  user: Character;
  targets: Character[];
  round: number;
  statusManager: StatusManager;
  emit: (event: BattleEvent) => void;
}
