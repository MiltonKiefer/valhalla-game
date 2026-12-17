import type { HitOutcome } from "@/shared/types";
import type { Rng } from "@/shared/utils/random";

/** Limites mínimo da Evasion efetiva, em pontos percentuais inteiros (18 = 18%). */
export const EVASION_MIN = 0;
/** Limites máximo da Evasion efetiva, em pontos percentuais inteiros (18 = 18%). */
export const EVASION_MAX = 99;

/** Recompensa do Parry (valores de teste, ainda em avaliação). */
export const PARRY_ENERGY_GAIN = 1;
export const PARRY_HEAL = 5;

export type { HitOutcome };

/** Sorteia um Acerto contra a Evasion do alvo: 1 a 100; acima acerta, abaixo desvia, igual é Parry. */
export function rollHit(
  rng: Rng,
  evasion: number,
  undodgeable = false,
): HitOutcome {
  if (undodgeable || evasion <= 0) return "hit"; // sem sorteio: não consome o Rng

  const roll = Math.floor(rng.next() * 100) + 1;
  if (roll > evasion) return "hit";
  return roll === evasion ? "parry" : "dodge";
}
