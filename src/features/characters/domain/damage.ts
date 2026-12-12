import { roundGameValue } from '@/shared/utils/rounding';

/**
 * Dano final de UM Acerto: finalDamage = hitDamage - (hitDamage * armor), arredondado
 * para inteiro. `armor` é uma fração entre 0 e 1; o resultado nunca é negativo e um
 * Acerto com dano positivo nunca é arredondado para zero.
 */
export function calculateFinalDamage(hitDamage: number, armor: number): number {
  const clampedArmor = Math.min(1, Math.max(0, armor));
  return roundGameValue(hitDamage - hitDamage * clampedArmor);
}

/**
 * Armor efetiva contra um atacante que penetra `armorPierce` pontos.
 * Modificadores de Armor são somados (não multiplicados) e a penetração
 * nunca deixa a Armor negativa.
 */
export function effectiveArmor(armor: number, armorPierce: number): number {
  return Math.max(0, armor - armorPierce);
}
