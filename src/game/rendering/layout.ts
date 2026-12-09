/**
 * Layout do campo de batalha. O canvas ocupa a tela inteira e o HUD (React) fica por cima;
 * a interface informa a "área segura" (o que o HUD cobre) e os personagens ficam só no que sobra.
 * Funções puras, sem Phaser: a mesma conta serve a qualquer tamanho de tela (inclusive um futuro porte mobile).
 */

export interface SafeArea { top: number; right: number; bottom: number; left: number }
export interface Point { x: number; y: number }

/** Alcance de um personagem a partir dos pés, em px na escala 1: figura + losango + Status; placa de nome; meia largura. */
export const REACH = { up: 192, down: 60, half: 66 } as const;

/** Escala dos personagens: limites para não ficarem minúsculos nem estourarem em telas muito grandes. */
export const SCALE_LIMITS = { min: 0.55, max: 1.15 } as const;

/** Espaço entre as linhas de personagens (escala 1): o da formação original e o máximo quando há folga vertical. */
const ROW_GAP_BASE = 120;
const ROW_GAP = 150;
/** Proporções da formação original (960 px): slot interno a 150 px e externo a 320 px do centro. */
const OUTER_RATIO = 1 / 3;
const INNER_OF_OUTER = 150 / 320;

export interface FieldLayout {
  width: number;
  height: number;
  /** Escala aplicada a cada personagem. */
  scale: number;
  /** Centro horizontal e vertical da arena (dentro da área segura). */
  centerX: number;
  centerY: number;
  /** Distância entre as linhas de personagens. */
  rowGap: number;
  /** Distâncias horizontais dos slots ao centro (interno = slots 0 e 2; externo = slot 1). */
  inner: number;
  outer: number;
  slots: { player: Point[]; enemy: Point[] };
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function computeFieldLayout(width: number, height: number, safe: SafeArea): FieldLayout {
  const left = safe.left;
  const right = Math.max(left, width - safe.right);
  const top = safe.top;
  const bottom = Math.max(top, height - safe.bottom);
  const areaW = right - left;
  const areaH = bottom - top;

  // A formação original ocupa ~764 x 492 px; a escala é a que faz esse bloco caber na área.
  const scale = clamp(Math.min(areaH / (2 * ROW_GAP_BASE + REACH.up + REACH.down), areaW / 764), SCALE_LIMITS.min, SCALE_LIMITS.max);

  const centerX = left + areaW / 2;
  const firstFeet = top + REACH.up * scale;
  const lastFeet = bottom - REACH.down * scale;
  const rowGap = clamp((lastFeet - firstFeet) / 2, 0, ROW_GAP * scale);
  const centerY = (firstFeet + lastFeet) / 2;

  const outer = Math.max(0, Math.min(areaW * OUTER_RATIO, areaW / 2 - REACH.half * scale));
  const inner = outer * INNER_OF_OUTER;

  const side = (sign: 1 | -1): Point[] => [
    { x: centerX + sign * inner, y: centerY - rowGap },
    { x: centerX + sign * outer, y: centerY },
    { x: centerX + sign * inner, y: centerY + rowGap },
  ];

  return { width, height, scale, centerX, centerY, rowGap, inner, outer, slots: { player: side(-1), enemy: side(1) } };
}
