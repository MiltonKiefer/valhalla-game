import type { Battle } from '@/features/battle';
import type { Character } from '@/features/characters';
import type { TeamId } from '@/shared/types';
import { pickRandom, type Rng } from '@/shared/utils/random';

/**
 * Política deliberadamente simples da POC:
 * usa SS quando puder, senão BS; alvo individual escolhido ao acaso entre os válidos.
 */
export class BotPlayer {
  constructor(private readonly rng: Rng) {}

  planTeam(battle: Battle, teamId: TeamId): void {
    for (const actor of battle.getPendingActors(teamId)) this.planActor(battle, actor);
  }

  private planActor(battle: Battle, actor: Character): void {
    const skills = battle.getSkillsOf(actor);
    const special = skills.find((s) => s.category === 'SS' && s.canUse(actor).usable);
    const skill = special ?? skills.find((s) => s.category === 'BS');
    if (!skill) return;

    let targetId: string | undefined;
    if (skill.requiresTargetSelection) {
      const targets = battle.getValidTargets(actor.instanceId, skill.id);
      if (targets.length === 0) return;
      targetId = pickRandom(this.rng, targets).instanceId;
    }
    battle.planAction(actor.instanceId, skill.id, targetId);
  }
}
