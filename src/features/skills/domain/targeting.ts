import type { Character } from '@/features/characters';
import type { BattleTeams } from '@/features/teams';
import { opposingTeam } from '@/shared/types';
import type { Skill } from './Skill';

/** Alvos válidos agora: sempre personagens vivos, respeitando o tipo de alvo da habilidade. */
export function getValidTargets(skill: Skill, user: Character, teams: BattleTeams): Character[] {
  const allies = teams[user.teamId].aliveMembers;
  const enemies = teams[opposingTeam(user.teamId)].aliveMembers;
  switch (skill.targetType) {
    case 'SingleAlly':
    case 'AllAllies':
      return allies;
    case 'SingleEnemy':
    case 'AllEnemies':
      return enemies;
    case 'Self':
      return user.isAlive ? [user] : [];
  }
}

/**
 * Resolve os alvos de uma ação. Para alvo individual, retorna lista vazia se o
 * alvo escolhido não for mais válido (sem redirecionamento automático).
 */
export function resolveTargets(skill: Skill, user: Character, teams: BattleTeams, selectedTargetId?: string): Character[] {
  const valid = getValidTargets(skill, user, teams);
  if (!skill.requiresTargetSelection) return valid;
  return valid.filter((c) => c.instanceId === selectedTargetId);
}
