import type { StatusDefinition } from '../domain/Status';

const modules = import.meta.glob('./statuses/*.json', { eager: true, import: 'default' });

/** Dados brutos (ainda não validados) lidos de statuses/*.json. */
export const rawStatusData: unknown[] = Object.values(modules);

export class StatusRepository {
  private readonly byId = new Map<string, StatusDefinition>();

  constructor(definitions: readonly StatusDefinition[]) {
    definitions.forEach((d) => this.byId.set(d.id, d));
  }

  get(id: string): StatusDefinition {
    const definition = this.byId.get(id);
    if (!definition) throw new Error(`Unknown status: ${id}`);
    return definition;
  }

  list(): StatusDefinition[] {
    return [...this.byId.values()];
  }
}
