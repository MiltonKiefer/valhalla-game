export type CharacterClass = "TANK" | "DAMAGE" | "SUPPORT" | "HYBRID";
export type Complexity = "Simple" | "Regular" | "Complex";

export interface SpeedRange {
  min: number;
  max: number;
}

/**
 * Atributos-base. HP, ENERGY, POWER, ARMOR, EVASION e SPEED.
 * Valores inteiros, exceto ARMOR (0–1).
 */
export interface CharacterStats {
  hp: number;
  energy: number;
  power: number;
  armor: number;
  evasion: number;
  speed: SpeedRange;
}

/** Configuração-base lida do JSON. O estado mutável da partida vive em `Character`. */
export interface CharacterConfig {
  id: string;
  name: string;
  description: string;
  class: CharacterClass;
  complexity: Complexity;
  sortOrder?: number;
  stats: CharacterStats;
  skills: string[];
  /** Recursos próprios do personagem (ex.: RAGE do Alexandre). */
  resources?: Record<string, { max: number }>;
}
