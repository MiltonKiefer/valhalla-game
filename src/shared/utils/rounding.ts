/**
 * Arredondamento oficial de Valhalla para dano, vida e energia.
 * - Valores <= 0 viram 0.
 * - Meio para cima: 14.3 → 14, 14.5 → 15.
 * - Um valor positivo nunca é arredondado para zero: 0.3 → 1.
 * O epsilon evita que erros de ponto flutuante (2.4999999…) mudem o resultado.
 */
export function roundGameValue(value: number): number {
  if (!(value > 0)) return 0;
  const rounded = Math.floor(value + 0.5 + 1e-9);
  return rounded === 0 ? 1 : rounded;
}

/** Igual a `roundGameValue`, preservando o sinal (para variações de energia). */
export function roundSignedGameValue(value: number): number {
  return value < 0 ? -roundGameValue(-value) : roundGameValue(value);
}
