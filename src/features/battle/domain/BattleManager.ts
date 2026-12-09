import { BotPlayer } from '@/features/bot';
import type { GameContent } from '@/features/gameData';
import { createTeam } from '@/features/teams';
import { TEAM_SIZE } from '@/shared/constants';
import type { BattleEvent, TeamId } from '@/shared/types';
import { defaultRng, shuffle, type Rng } from '@/shared/utils/random';
import { Battle, type PlanResult, type TurnResult } from './Battle';
import { createBattleSnapshot, type BattleSnapshot } from './BattleSnapshot';

/**
 * Fachada usada pela interface: cria a batalha, conduz o fluxo
 * (rodada → planejamento → resolução) e planeja as ações do bot inimigo.
 */
export class BattleManager {
  readonly battle: Battle;
  private readonly bot: BotPlayer;

  constructor(
    readonly content: GameContent,
    playerCharacterIds: readonly string[],
    enemyCharacterIds: readonly string[],
    rng: Rng = defaultRng,
  ) {
    const getConfig = (id: string) => content.characters.get(id);
    this.battle = new Battle(
      { player: createTeam('player', playerCharacterIds, getConfig), enemy: createTeam('enemy', enemyCharacterIds, getConfig) },
      content,
      rng,
    );
    this.bot = new BotPlayer(rng);
  }

  /** O bot monta uma equipe de 3 personagens distintos. */
  static pickBotTeam(content: GameContent, rng: Rng = defaultRng): string[] {
    return shuffle(rng, content.characters.list().map((c) => c.id)).slice(0, TEAM_SIZE);
  }

  /** Abre a rodada: sorteia o Speed e o bot já planeja suas ações. */
  startRound(): BattleEvent[] {
    const events = this.battle.startRound();
    this.bot.planTeam(this.battle, 'enemy');
    return events;
  }

  planAction(actorId: string, skillId: string, targetId?: string): PlanResult {
    return this.battle.planAction(actorId, skillId, targetId);
  }
  clearAction(actorId: string): void { this.battle.clearAction(actorId); }

  /** Planeja com a política do bot as ações que o jogador ainda não escolheu. */
  autoPlanPlayer(): void { this.bot.planTeam(this.battle, 'player'); }

  get canResolve(): boolean {
    return this.battle.phase === 'planning' && this.battle.getPendingActors('player').length === 0;
  }
  resolveNextTurn(): TurnResult | null { return this.battle.resolveNextTurn(); }
  resolveRound(): BattleEvent[] { return this.battle.resolveRound(); }
  getSnapshot(): BattleSnapshot { return createBattleSnapshot(this.battle); }
  get phase() { return this.battle.phase; }
  get winner(): TeamId | undefined { return this.battle.winner; }
}
