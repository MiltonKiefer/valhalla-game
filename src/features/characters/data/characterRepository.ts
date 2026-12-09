import type { CharacterConfig } from '../domain/CharacterStats';

const modules = import.meta.glob('./characters/*.json', { eager: true, import: 'default' });

/** Dados brutos (ainda não validados) lidos de characters/*.json. */
export const rawCharacterData: unknown[] = Object.values(modules);

export class CharacterRepository {
  private readonly byId = new Map<string, CharacterConfig>();

  constructor(configs: readonly CharacterConfig[]) {
    configs.forEach((c) => this.byId.set(c.id, c));
  }

  get(id: string): CharacterConfig {
    const config = this.byId.get(id);
    if (!config) throw new Error(`Unknown character: ${id}`);
    return config;
  }

  has(id: string): boolean { return this.byId.has(id); }

  /** Lista ordenada por `sortOrder` (e depois pelo nome). */
  list(): CharacterConfig[] {
    return [...this.byId.values()].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.name.localeCompare(b.name));
  }
}
