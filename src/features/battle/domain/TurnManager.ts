import type { Character } from '@/features/characters';
import { randomBetween, shuffle, type Rng } from '@/shared/utils/random';
import type { TurnOrderEntry } from '@/shared/types';

/** Sorteia o Speed de cada rodada e define a ordem de ação. */
export class TurnManager {
  round = 0;
  private order: TurnOrderEntry[] = [];
  private cursor = 0;

  constructor(private readonly rng: Rng) {}

  /** Inicia uma nova rodada com os personagens vivos. Empates são desfeitos ao acaso. */
  rollRound(characters: readonly Character[]): TurnOrderEntry[] {
    this.round += 1;
    const rolled = characters
      .filter((c) => c.isAlive)
      .map((c) => {
        const { min, max } = c.speedRange;
        return { characterId: c.instanceId, speed: randomBetween(this.rng, min, max) };
      });
    // Embaralha antes de ordenar: a ordenação é estável, então só os empatados ficam em ordem aleatória.
    this.order = shuffle(this.rng, rolled).sort((a, b) => b.speed - a.speed);
    this.cursor = 0;
    return this.getOrder();
  }

  getOrder(): TurnOrderEntry[] { return this.order.map((entry) => ({ ...entry })); }
  next(): TurnOrderEntry | undefined { return this.order[this.cursor++]; }
  get isRoundDone(): boolean { return this.cursor >= this.order.length; }
  get currentIndex(): number { return this.cursor; }
}
