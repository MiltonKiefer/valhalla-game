import type { Character } from '@/features/characters';
import { getSkillEffects } from './SkillExecutor';

export type SkillCategory = 'BS' | 'SS';

/**
 * SingleAlly / SingleEnemy exigem escolha de alvo; AllAllies / AllEnemies / Self
 * são resolvidos automaticamente. `Self` é uma extensão do plano, necessária
 * para habilidades como a Stone Resistance do Kodiak.
 */
export type TargetType = 'SingleAlly' | 'SingleEnemy' | 'AllAllies' | 'AllEnemies' | 'Self';

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  category: SkillCategory;
  targetType: TargetType;
  energyCost: number;
  energyGain: number;
  cooldown: number;
  /** Limite de usos por partida (opcional). */
  useLimit?: number;
  /** Nome do executor registrado em SkillExecutor. */
  executor: string;
  parameters: Record<string, unknown>;
}

export type UnusableReason = 'dead' | 'stunned' | 'notEnoughEnergy' | 'onCooldown' | 'useLimitReached';

export type SkillAvailability = { usable: true } | { usable: false; reason: UnusableReason };

export function targetTypeRequiresSelection(targetType: TargetType): boolean {
  return targetType === 'SingleAlly' || targetType === 'SingleEnemy';
}

export class Skill {
  constructor(readonly definition: SkillDefinition) {}

  get id(): string { return this.definition.id; }
  get name(): string { return this.definition.name; }
  get category(): SkillCategory { return this.definition.category; }
  get targetType(): TargetType { return this.definition.targetType; }
  get requiresTargetSelection(): boolean { return targetTypeRequiresSelection(this.definition.targetType); }

  /**
   * Tem efeito `damage` sobre inimigos. Vem dos dados, não do resultado; executores
   * customizados, por ora, não contam. Veja docs/game-rules/attacks-and-hits.md.
   */
  get isAttack(): boolean {
    const { targetType } = this.definition;
    if (targetType !== 'SingleEnemy' && targetType !== 'AllEnemies') return false;
    return getSkillEffects(this.definition).some((effect) => effect.type === 'damage' && effect.on !== 'self');
  }

  canUse(user: Character): SkillAvailability {
    const def = this.definition;
    if (!user.isAlive) return { usable: false, reason: 'dead' };
    if (user.isStunned) return { usable: false, reason: 'stunned' };
    if (def.useLimit !== undefined && user.getSkillUses(def.id) >= def.useLimit) {
      return { usable: false, reason: 'useLimitReached' };
    }
    if (user.getCooldown(def.id) > 0) return { usable: false, reason: 'onCooldown' };
    if (user.energy < def.energyCost) return { usable: false, reason: 'notEnoughEnergy' };
    return { usable: true };
  }
}
