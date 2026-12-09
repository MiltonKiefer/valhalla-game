/** Fonte de aleatoriedade injetável: permite testes determinísticos. */
export interface Rng {
  /** Retorna um número em [0, 1). */
  next(): number;
}

export const defaultRng: Rng = { next: () => Math.random() };

/** PRNG determinístico (mulberry32) para testes e simulações. */
export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

export function randomBetween(rng: Rng, min: number, max: number): number {
  return min + rng.next() * (max - min);
}

export function pickRandom<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new Error('pickRandom: empty list');
  return items[Math.floor(rng.next() * items.length)];
}

/** Fisher–Yates; retorna uma nova lista. */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
