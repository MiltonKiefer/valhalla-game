import { Skill, type SkillDefinition } from '../domain/Skill';

const modules = import.meta.glob('./skills/*.json', { eager: true, import: 'default' });

/** Dados brutos (ainda não validados) lidos de skills/*.json. */
export const rawSkillData: unknown[] = Object.values(modules);

export class SkillRepository {
  private readonly byId = new Map<string, Skill>();

  constructor(definitions: readonly SkillDefinition[]) {
    definitions.forEach((d) => this.byId.set(d.id, new Skill(d)));
  }

  get(id: string): Skill {
    const skill = this.byId.get(id);
    if (!skill) throw new Error(`Unknown skill: ${id}`);
    return skill;
  }

  has(id: string): boolean { return this.byId.has(id); }
}
