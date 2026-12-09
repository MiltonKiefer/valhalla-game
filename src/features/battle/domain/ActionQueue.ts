export interface PlannedAction {
  actorId: string;
  skillId: string;
  /** instanceId do alvo (apenas para alvos individuais). */
  targetId?: string;
}

/** Ações planejadas na rodada, no máximo uma por personagem. */
export class ActionQueue {
  private readonly actions = new Map<string, PlannedAction>();

  set(action: PlannedAction): void { this.actions.set(action.actorId, action); }
  get(actorId: string): PlannedAction | undefined { return this.actions.get(actorId); }
  has(actorId: string): boolean { return this.actions.has(actorId); }
  /** Remove e retorna a ação planejada; usado na execução e no cancelamento. */
  take(actorId: string): PlannedAction | undefined {
    const action = this.actions.get(actorId);
    this.actions.delete(actorId);
    return action;
  }
  cancelFor(actorId: string): PlannedAction | undefined { return this.take(actorId); }
  all(): PlannedAction[] { return [...this.actions.values()]; }
  clear(): void { this.actions.clear(); }
}
