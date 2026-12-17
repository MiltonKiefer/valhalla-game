import type { TeamId } from "@/shared/types";
import { roundGameValue, roundSignedGameValue } from "@/shared/utils/rounding";
import {
  hasStatusFlag,
  sumStatModifier,
  type StatusInstance,
} from "@/features/statuses/domain/Status";
import type {
  CharacterConfig,
  CharacterClass,
  SpeedRange,
} from "./CharacterStats";
import { EVASION_MAX, EVASION_MIN } from "./evasion";

/** Instância de um personagem em uma batalha: configuração-base + estado mutável. */
export class Character {
  readonly instanceId: string;
  readonly config: CharacterConfig;
  readonly teamId: TeamId;
  /** Posição na equipe (0, 1, 2), conforme a ordem de escolha. */
  readonly slot: number;

  hp: number;
  energy: number;
  statuses: StatusInstance[] = [];
  private readonly cooldowns = new Map<string, number>();
  private readonly skillUses = new Map<string, number>();
  private readonly resources = new Map<string, number>();

  constructor(config: CharacterConfig, teamId: TeamId, slot: number) {
    this.config = config;
    this.teamId = teamId;
    this.slot = slot;
    this.instanceId = `${teamId}:${config.id}`;
    this.hp = config.stats.hp;
    this.energy = 0; // todos começam a partida com 0 de energia
    for (const name of Object.keys(config.resources ?? {}))
      this.resources.set(name, 0);
  }

  get definitionId(): string {
    return this.config.id;
  }
  get name(): string {
    return this.config.name;
  }
  get characterClass(): CharacterClass {
    return this.config.class;
  }
  get skillIds(): readonly string[] {
    return this.config.skills;
  }
  get maxHp(): number {
    return this.config.stats.hp;
  }
  get maxEnergy(): number {
    return this.config.stats.energy;
  }

  get isAlive(): boolean {
    return this.hp > 0 && !hasStatusFlag(this.statuses, "dead");
  }
  get isStunned(): boolean {
    return hasStatusFlag(this.statuses, "stun");
  }

  get power(): number {
    return Math.max(
      0,
      this.config.stats.power + sumStatModifier(this.statuses, "power"),
    );
  }
  /** Armor atual como fração entre 0 e 1. */
  get armor(): number {
    const value =
      this.config.stats.armor + sumStatModifier(this.statuses, "armor");
    return Math.min(1, Math.max(0, value));
  }
  /** Evasion atual (%) em valores inteiros: base + modificadores, limitada a 0–99. */
  get evasion(): number {
    const value = roundGameValue(
      this.config.stats.evasion + sumStatModifier(this.statuses, "evasion"),
    );
    return Math.min(EVASION_MAX, Math.max(EVASION_MIN, value));
  }
  get speedRange(): SpeedRange {
    const modifier = sumStatModifier(this.statuses, "speed");
    const { min, max } = this.config.stats.speed;
    return {
      min: Math.max(0, min + modifier),
      max: Math.max(0, max + modifier),
    };
  }

  /** Retorna o HP efetivamente removido. */
  takeDamage(amount: number): number {
    const dealt = Math.min(this.hp, roundGameValue(amount));
    this.hp -= dealt;
    return dealt;
  }

  /** Retorna o HP efetivamente recuperado (limitado ao máximo). */
  heal(amount: number): number {
    if (!this.isAlive) return 0;
    const healed = Math.min(this.maxHp - this.hp, roundGameValue(amount));
    this.hp += healed;
    return healed;
  }

  /** Soma `delta` à energia (limitada a [0, máximo]); retorna a variação real. */
  changeEnergy(delta: number): number {
    const next = Math.min(
      this.maxEnergy,
      Math.max(0, this.energy + roundSignedGameValue(delta)),
    );
    const actual = next - this.energy;
    this.energy = next;
    return actual;
  }

  getResource(name: string): number {
    return this.resources.get(name) ?? 0;
  }
  getResourceMax(name: string): number | undefined {
    return this.config.resources?.[name]?.max;
  }
  get resourceNames(): string[] {
    return [...this.resources.keys()];
  }
  changeResource(name: string, delta: number): number {
    const max = this.getResourceMax(name);
    if (max === undefined) return 0;
    const current = this.getResource(name);
    const next = Math.min(max, Math.max(0, current + delta));
    this.resources.set(name, next);
    return next - current;
  }

  getCooldown(skillId: string): number {
    return this.cooldowns.get(skillId) ?? 0;
  }
  getSkillUses(skillId: string): number {
    return this.skillUses.get(skillId) ?? 0;
  }

  /** Registra o uso: inicia o cooldown e conta o uso. */
  registerSkillUse(skillId: string, cooldown: number): void {
    this.skillUses.set(skillId, this.getSkillUses(skillId) + 1);
    if (cooldown > 0) this.cooldowns.set(skillId, cooldown);
  }

  /** Fim do turno: reduz cooldowns, exceto o da habilidade ativada neste turno. */
  tickCooldowns(exceptSkillId?: string): void {
    for (const [skillId, remaining] of this.cooldowns) {
      if (skillId === exceptSkillId) continue;
      if (remaining <= 1) this.cooldowns.delete(skillId);
      else this.cooldowns.set(skillId, remaining - 1);
    }
  }
}
