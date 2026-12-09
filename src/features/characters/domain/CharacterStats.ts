export type CharacterClass = 'TANK' | 'DAMAGE' | 'SUPPORT' | 'HYBRID';
export type Complexity = 'Simple' | 'Regular' | 'Complex';

export interface SpeedRange {
  min: number;
  max: number;
}

/** Atributos-base. `armor` é uma fração entre 0 e 1 (0.12 = 12%). */
export interface CharacterStats {
  hp: number;
  energy: number;
  power: number;
  armor: number;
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
