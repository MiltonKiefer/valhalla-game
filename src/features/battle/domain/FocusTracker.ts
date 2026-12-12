/** A partir de qual Ataque que causa dano, na mesma rodada, o personagem ganha Energy de foco. */
export const FOCUS_ATTACKS_REQUIRED = 2;
/** Energy concedida por cada um desses Ataques. */
export const FOCUS_ENERGY_GAIN = 1;
/** Teto do bônus de foco por personagem em uma rodada (limita equipes maiores). */
export const FOCUS_MAX_GAIN_PER_ROUND = 2;

/**
 * Conta, por rodada, os Ataques que feriram cada personagem. Dano fora do uso de uma
 * habilidade (ex.: um futuro dano passivo) não entra. Veja docs/game-rules/energy.md.
 */
export class FocusTracker {
  private readonly wounds = new Map<string, number>();

  reset(): void {
    this.wounds.clear();
  }

  /** Registra um Ataque que feriu o personagem; retorna true se este Ataque dá Energy de foco. */
  registerWound(characterId: string): boolean {
    const count = (this.wounds.get(characterId) ?? 0) + 1;
    this.wounds.set(characterId, count);
    const bonusNumber = count - FOCUS_ATTACKS_REQUIRED + 1;
    return (
      bonusNumber >= 1 &&
      bonusNumber * FOCUS_ENERGY_GAIN <= FOCUS_MAX_GAIN_PER_ROUND
    );
  }
}
