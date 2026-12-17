/**
 * Quais efeitos do Pixel FX tocam em cada momento da batalha (TESTE).
 * Os nomes são os das sheets em src/assets/effects/.
 */

/** Ajustes de cada efeito, aplicados sempre que ele toca (podem ser sobrescritos na chamada). */
export interface FxTuning {
  /** Multiplica a escala padrão. */
  scale?: number;
  /** Velocidade de reprodução (1 = a original da sheet). */
  speed?: number;
  /** Faz o efeito inteiro durar tantos ms (1x), só acelerando. Para caber nos intervalos de um ataque. */
  fitMs?: number;
  /** Sobe o efeito, em px de efeito (negativo desce). */
  lift?: number;
  /** Corta o efeito depois de tantos ms (1x). Para efeitos em loop. */
  maxMs?: number;
}

export const FX_TUNING: Record<string, FxTuning> = {
  "divine-shield": { scale: 0.75, maxMs: 1300 },
  "divine-shield-blue": { scale: 0.75, maxMs: 1300 },
  "chain-lightning": { scale: 0.2, speed: 1.5 },
  // O raio vem do céu: a sheet é alta (228 px acima do ponto de impacto).
  "lightning-strike": { scale: 0.5, speed: 1.5 },
  // Um por bala: cabe no intervalo entre Acertos (BEAT.hitGap = 170 ms) com uma pequena sobreposição.
  "hit-spark": { fitMs: 260, lift: 12 },
  parry: { scale: 0.8, lift: -10 },
  curse: { speed: 1.5 },
};

/** Efeitos no Acerto que fere, por habilidade (nascem virados para a direita; espelham se o ator é inimigo). */
export const HIT_FX_BY_SKILL: Record<string, string[]> = {
  "alexandre-basic": ["sword-slash"],
  "alexandre-special": ["sword-slash", "crit-hit"],
  "sora-basic": ["sword-slash"],
  "kodiak-basic": ["sword-slash"],
  "jonathan-basic": ["hit-spark"],
  "jonathan-special": ["hit-spark"],
};

/** Distância (px de efeito) entre a origem do corte e o alvo que o efeito foi desenhado para atingir. */
export const SLASH_REACH = 58;

/**
 * Efeito lançado ao usar a habilidade, antes do dano; a batalha espera até o impacto do efeito.
 * `line`: do ator até o centro dos alvos. `targets`: em cada alvo.
 */
export const CAST_FX: Record<string, { name: string; on: "line" | "targets" }> =
  {
    "jay-basic": { name: "chain-lightning", on: "line" },
    "jay-special": { name: "lightning-strike", on: "targets" },
  };

/**
 * Efeito ao receber um Status. `bySource` troca o efeito conforme o personagem que aplicou
 * (id do personagem). `body`: efeito que redesenha o corpo, com a arte de cada personagem.
 */
export const STATUS_FX: Record<
  string,
  { name: string; body?: boolean; bySource?: Record<string, string> }
> = {
  "armor-boost": {
    name: "divine-shield",
    bySource: { sora: "divine-shield-blue" },
  },
  "hunters-mark": { name: "curse", body: true },
  stun: { name: "frost-nova" },
};

/** Parry: o efeito da biblioteca. Com `true`, o brilho dourado do jogo não toca. */
export const PARRY_FX_LIB = { name: "parry", replacesGlow: true };

/** Teclas de teste (só em desenvolvimento) para cada efeito, no personagem sob o mouse. */
export const DEV_FX_KEYS: Record<string, string> = {
  "1": "hit-spark",
  "2": "crit-hit",
  "3": "sword-slash",
  "4": "frost-nova",
  "5": "chain-lightning",
  "6": "lightning-strike",
  "7": "divine-shield",
  "8": "parry",
  "9": "curse",
  "0": "disintegrate",
  h: "heal",
  b: "divine-shield-blue",
};

/** Efeitos que redesenham o corpo: uma sheet por personagem (`<nome>__<id>`). */
export const BODY_FX = ["heal", "disintegrate", "curse"] as const;
export type BodyFx = (typeof BODY_FX)[number];
