import type { CharacterClass } from "@/features/characters";

/** Tokens da identidade visual (mesmos valores de src/ui/styles.css). */
export const TOKENS = {
  night: 0x0f1733,
  nightDeep: 0x080c1f,
  rune: 0x1e2c5e,
  gold: 0xe8b53a,
  blood: 0xc8252c,
  bone: 0xf2ebdd,
  ash: 0x7d879f,
  ink: 0x05070f,
};

export const FONT_DISPLAY = '"Big Shoulders Display", Impact, sans-serif';
export const FONT_BODY = '"Barlow Semi Condensed", "Arial Narrow", sans-serif';

/** Cores das molduras de classe. */
export const CLASS_COLORS: Record<CharacterClass, number> = {
  DAMAGE: 0xc8252c,
  TANK: 0x1f9d61,
  SUPPORT: 0x3e7bd6,
  HYBRID: 0xa9a9b3,
};

/** Cor de cada equipe em campo: ouro para o jogador, sangue para o inimigo. */
export const TEAM_COLORS = {
  player: TOKENS.gold,
  enemy: TOKENS.blood,
} as const;

const BODY_COLORS = [
  0x3b4a7a, 0x6a3f3a, 0x2f5a6e, 0x5e5530, 0x3f5e48, 0x6a3a58, 0x48506b,
];

/** Cor estável por personagem para o placeholder (quando não há arte). */
export function bodyColorFor(definitionId: string): number {
  let hash = 0;
  for (const ch of definitionId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return BODY_COLORS[hash % BODY_COLORS.length];
}

export const COLORS = {
  hp: 0xf2ebdd,
  hpLow: 0xc8252c,
  energy: 0xe8b53a,
  barBack: 0x05070f,
  highlight: 0xe8b53a,
  damageText: "#ffffff",
  damageStroke: "#c8252c",
  healText: "#7fe0a8",
  statusText: "#f2ebdd",
  infoText: "#e8b53a",
  dodgeText: "#f2ebdd",
  parryText: "#e8b53a",
  parryGlow: 0xe8b53a,
};
