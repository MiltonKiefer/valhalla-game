import type { Character } from '@/features/characters';
import type { GameContent } from '@/features/gameData';
import { executeSkill, getValidTargets, resolveTargets, type Skill, type UnusableReason } from '@/features/skills';
import { StatusManager, type ExpiredStatus } from '@/features/statuses';
import type { BattleTeams } from '@/features/teams';
import { opposingTeam, type BattleEvent, type TeamId, type TurnOrderEntry } from '@/shared/types';
import type { Rng } from '@/shared/utils/random';
import { ActionQueue, type PlannedAction } from './ActionQueue';
import { FOCUS_ENERGY_GAIN, FocusTracker } from './FocusTracker';
import { TurnManager } from './TurnManager';

/** idle: aguardando nova rodada · planning: jogadores planejam · resolving: turnos em execução. */
export type BattlePhase = 'idle' | 'planning' | 'resolving' | 'finished';

export type PlanFailureReason =
  | 'wrongPhase'
  | 'unknownCharacter'
  | 'unknownSkill'
  | 'actorCannotAct'
  | 'skillUnavailable'
  | 'targetRequired'
  | 'invalidTarget';

export type PlanResult = { ok: true } | { ok: false; reason: PlanFailureReason; detail?: UnusableReason };

export interface TurnResult {
  actorId: string;
  events: BattleEvent[];
  roundComplete: boolean;
}

/** Estado e fluxo da batalha. Não conhece React nem Phaser. */
export class Battle {
  phase: BattlePhase = 'idle';
  winner?: TeamId;
  readonly queue = new ActionQueue();
  readonly statuses: StatusManager;
  private readonly turns: TurnManager;
  private readonly focus = new FocusTracker();
  private readonly rng: Rng;

  constructor(
    readonly teams: BattleTeams,
    readonly content: GameContent,
    rng: Rng,
  ) {
    this.rng = rng;
    this.turns = new TurnManager(rng);
    this.statuses = new StatusManager((id) => content.statuses.get(id));
  }

  get isFinished(): boolean { return this.phase === 'finished'; }
  get round(): number { return this.turns.round; }
  get characters(): Character[] { return [...this.teams.player.members, ...this.teams.enemy.members]; }
  get turnOrder(): TurnOrderEntry[] { return this.turns.getOrder(); }
  /** Id de quem age no próximo turno (durante a resolução). */
  get nextActorId(): string | undefined {
    return this.phase === 'resolving' ? this.turnOrder[this.turns.currentIndex]?.characterId : undefined;
  }

  getCharacter(instanceId: string): Character | undefined {
    return this.characters.find((c) => c.instanceId === instanceId);
  }

  getSkillsOf(character: Character): Skill[] {
    return character.skillIds.map((id) => this.content.skills.get(id));
  }

  getValidTargets(actorId: string, skillId: string): Character[] {
    const actor = this.getCharacter(actorId);
    if (!actor || !actor.skillIds.includes(skillId)) return [];
    return getValidTargets(this.content.skills.get(skillId), actor, this.teams);
  }

  // ---------------------------------------------------------------- rodada

  /** Nova rodada: sorteia o Speed e abre o planejamento. */
  startRound(): BattleEvent[] {
    if (this.phase !== 'idle') throw new Error(`Cannot start a round during phase "${this.phase}".`);
    this.queue.clear();
    this.focus.reset();
    const order = this.turns.rollRound(this.characters);
    const events: BattleEvent[] = this.expiredToEvents(this.statuses.tickOrphaned(this.characters, this.round));
    events.push({ type: 'roundStarted', round: this.round, order });
    this.phase = 'planning';
    return events;
  }

  // ---------------------------------------------------------- planejamento

  planAction(actorId: string, skillId: string, targetId?: string): PlanResult {
    if (this.phase !== 'planning') return { ok: false, reason: 'wrongPhase' };
    const actor = this.getCharacter(actorId);
    if (!actor) return { ok: false, reason: 'unknownCharacter' };
    if (!actor.skillIds.includes(skillId)) return { ok: false, reason: 'unknownSkill' };
    if (!actor.isAlive || actor.isStunned) return { ok: false, reason: 'actorCannotAct' };

    const skill = this.content.skills.get(skillId);
    const availability = skill.canUse(actor);
    if (!availability.usable) return { ok: false, reason: 'skillUnavailable', detail: availability.reason };

    if (skill.requiresTargetSelection) {
      if (!targetId) return { ok: false, reason: 'targetRequired' };
      if (resolveTargets(skill, actor, this.teams, targetId).length === 0) return { ok: false, reason: 'invalidTarget' };
    }
    this.queue.set({ actorId, skillId, targetId: skill.requiresTargetSelection ? targetId : undefined });
    return { ok: true };
  }

  clearAction(actorId: string): void {
    if (this.phase === 'planning') this.queue.cancelFor(actorId);
  }

  getPlannedAction(actorId: string): PlannedAction | undefined {
    return this.queue.get(actorId);
  }

  /** Personagens vivos de uma equipe que ainda precisam de ação (atordoados não precisam). */
  getPendingActors(teamId: TeamId): Character[] {
    return this.teams[teamId].aliveMembers.filter((c) => !c.isStunned && !this.queue.has(c.instanceId));
  }

  // ------------------------------------------------------------- resolução

  /** Resolve o turno do próximo personagem da ordem. Retorna null se não há rodada em andamento. */
  resolveNextTurn(): TurnResult | null {
    if (this.phase === 'planning') this.phase = 'resolving';
    if (this.phase !== 'resolving') return null;

    const slot = this.turns.next();
    if (!slot) {
      this.phase = 'idle';
      return null;
    }
    const events: BattleEvent[] = [];
    this.runTurn(slot.characterId, (e) => events.push(e));

    const finished = this.isFinished;
    const roundComplete = this.turns.isRoundDone || finished;
    if (roundComplete && !finished) this.phase = 'idle';
    return { actorId: slot.characterId, events, roundComplete };
  }

  /** Resolve todos os turnos restantes da rodada. */
  resolveRound(): BattleEvent[] {
    const events: BattleEvent[] = [];
    for (let turn = this.resolveNextTurn(); turn; turn = turn.roundComplete ? null : this.resolveNextTurn()) {
      events.push(...turn.events);
    }
    return events;
  }

  private runTurn(actorId: string, emit: (event: BattleEvent) => void): void {
    const actor = this.getCharacter(actorId)!;
    if (!actor.isAlive) {
      this.queue.cancelFor(actorId); // morreu antes de agir; o cancelamento já foi emitido
      return;
    }
    emit({ type: 'turnStarted', round: this.round, actorId });

    const planned = this.queue.take(actorId);
    let usedSkillId: string | undefined;
    if (actor.isStunned) {
      emit({ type: 'turnSkipped', actorId, reason: 'stunned' });
    } else if (!planned) {
      emit({ type: 'turnSkipped', actorId, reason: 'noAction' });
    } else {
      usedSkillId = this.executePlanned(actor, planned, emit);
    }

    // Fim do turno do aplicador: seus status de rodadas anteriores perdem 1 turno.
    // Contar no fim (e não no início) garante que uma duração N cubra N turnos completos do aplicador.
    this.expiredToEvents(this.statuses.tickFromSource(actorId, this.characters, this.round)).forEach(emit);
    actor.tickCooldowns(usedSkillId);
    this.cancelActionsOfDead(emit);
    this.checkVictory(emit);
  }

  /** Valida no momento da execução; retorna o id da habilidade se ela foi de fato usada. */
  private executePlanned(actor: Character, planned: PlannedAction, emit: (event: BattleEvent) => void): string | undefined {
    const skill = this.content.skills.get(planned.skillId);
    if (!skill.canUse(actor).usable) {
      emit({ type: 'actionCancelled', actorId: actor.instanceId, skillId: skill.id, reason: 'skillUnavailable' });
      return undefined;
    }
    const targets = resolveTargets(skill, actor, this.teams, planned.targetId);
    if (targets.length === 0) {
      // Alvo individual morreu antes da resolução: ação cancelada, sem redirecionamento.
      emit({ type: 'actionCancelled', actorId: actor.instanceId, skillId: skill.id, reason: 'targetInvalid' });
      return undefined;
    }
    if (!skill.isAttack) {
      executeSkill(skill, { user: actor, targets, round: this.round, statusManager: this.statuses, rng: this.rng, emit });
      return skill.id;
    }

    // Ataque: guarda quem sofreu dano de pelo menos um Acerto deste uso (Energy por foco).
    const wounded = new Set<string>();
    const trackedEmit = (event: BattleEvent): void => {
      emit(event);
      if (event.type === 'damage' && event.sourceId === actor.instanceId && event.total > 0) wounded.add(event.targetId);
    };
    executeSkill(skill, { user: actor, targets, round: this.round, statusManager: this.statuses, rng: this.rng, emit: trackedEmit });
    this.grantFocusEnergy(wounded, emit);
    return skill.id;
  }

  /** A partir do 2º Ataque que fere o mesmo personagem na rodada, cada um lhe dá Energy, até o teto. */
  private grantFocusEnergy(woundedIds: ReadonlySet<string>, emit: (event: BattleEvent) => void): void {
    for (const id of woundedIds) {
      const target = this.getCharacter(id);
      if (!target?.isAlive || !this.focus.registerWound(id)) continue;
      const delta = target.changeEnergy(FOCUS_ENERGY_GAIN);
      if (delta !== 0) emit({ type: 'energyChanged', characterId: id, delta, energyAfter: target.energy, reason: 'focus' });
    }
  }

  private cancelActionsOfDead(emit: (event: BattleEvent) => void): void {
    for (const character of this.characters) {
      if (character.isAlive) continue;
      const cancelled = this.queue.cancelFor(character.instanceId);
      if (cancelled) {
        emit({ type: 'actionCancelled', actorId: character.instanceId, skillId: cancelled.skillId, reason: 'actorDied' });
      }
    }
  }

  private checkVictory(emit: (event: BattleEvent) => void): void {
    for (const teamId of ['player', 'enemy'] as TeamId[]) {
      if (this.teams[teamId].isDefeated) {
        this.winner = opposingTeam(teamId);
        this.phase = 'finished';
        emit({ type: 'battleEnded', winner: this.winner });
        return;
      }
    }
  }

  private expiredToEvents(expired: ExpiredStatus[]): BattleEvent[] {
    return expired.map(({ holder, status }) => ({
      type: 'statusExpired' as const,
      characterId: holder.instanceId,
      statusId: status.definition.id,
    }));
  }
}
