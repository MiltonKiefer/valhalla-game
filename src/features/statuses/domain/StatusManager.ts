import type { Character } from '@/features/characters';
import type { StatusDefinition, StatusInstance } from './Status';

export interface ApplyStatusOptions {
  source: Character;
  /** Número de turnos do aplicador; null = permanente. */
  duration: number | null;
  intensity?: number;
  round: number;
}

export interface ExpiredStatus {
  holder: Character;
  status: StatusInstance;
}

export const DEATH_STATUS_ID = 'death';

/**
 * Aplica, expira e remove Status. O status age imediatamente, mas seu contador só
 * diminui ao FINAL de cada turno do personagem que o aplicou, em rodadas posteriores.
 */
export class StatusManager {
  constructor(private readonly getDefinition: (id: string) => StatusDefinition) {}

  apply(target: Character, statusId: string, options: ApplyStatusOptions): StatusInstance {
    const definition = this.getDefinition(statusId);
    const instance: StatusInstance = {
      definition,
      sourceId: options.source.instanceId,
      remaining: options.duration,
      intensity: options.intensity ?? 0,
      appliedRound: options.round,
    };
    if (definition.stacking === 'refresh') {
      const index = target.statuses.findIndex((s) => s.definition.id === statusId && s.sourceId === instance.sourceId);
      if (index >= 0) {
        target.statuses[index] = instance;
        return instance;
      }
    }
    target.statuses.push(instance);
    return instance;
  }

  /** Fim do turno do aplicador: reduz a duração dos status que ele aplicou antes desta rodada. */
  tickFromSource(sourceId: string, characters: readonly Character[], round: number): ExpiredStatus[] {
    return this.tick(characters, round, (status) => status.sourceId === sourceId);
  }

  /** Status cujo aplicador morreu nunca teriam turno para expirar; contam uma vez por rodada. */
  tickOrphaned(characters: readonly Character[], round: number): ExpiredStatus[] {
    const deadIds = new Set(characters.filter((c) => !c.isAlive).map((c) => c.instanceId));
    return this.tick(characters, round, (status) => deadIds.has(status.sourceId));
  }

  /** Morte: remove todos os status e deixa somente `Death`. */
  markDead(character: Character, round: number): void {
    character.statuses = [];
    this.apply(character, DEATH_STATUS_ID, { source: character, duration: null, round });
  }

  private tick(characters: readonly Character[], round: number, matches: (status: StatusInstance) => boolean): ExpiredStatus[] {
    const expired: ExpiredStatus[] = [];
    for (const holder of characters) {
      if (!holder.isAlive) continue;
      holder.statuses = holder.statuses.filter((status) => {
        if (!matches(status) || status.remaining === null || status.appliedRound >= round) return true;
        status.remaining -= 1;
        if (status.remaining <= 0) {
          expired.push({ holder, status });
          return false;
        }
        return true;
      });
    }
    return expired;
  }
}
