import { describe, expect, it } from 'vitest';
import { calculateFinalDamage } from '@/features/characters';
import { createGameContent, getDefaultRawGameData, loadDefaultGameContent, validateGameData } from '@/features/gameData';

describe('fórmula de dano', () => {
  it('reduz o dano pela fração de armor', () => {
    expect(calculateFinalDamage(20, 0.15)).toBe(17);
    expect(calculateFinalDamage(16, 0)).toBe(16);
  });
  it('nunca retorna dano negativo, mesmo com armor inválido', () => {
    expect(calculateFinalDamage(10, 1)).toBe(0);
    expect(calculateFinalDamage(10, 3)).toBe(0);
    expect(calculateFinalDamage(-5, 0.2)).toBe(0);
  });
});

describe('dados JSON', () => {
  it('carrega e valida os seis personagens oficiais', () => {
    const content = loadDefaultGameContent();
    expect(content.characters.list().map((c) => c.id)).toEqual(['sora', 'kodiak', 'alexandre', 'jay', 'jonathan-gold', 'cass']);
    for (const c of content.characters.list()) {
      expect(c.skills).toHaveLength(2);
      content.skills.get(c.skills[0]);
    }
  });

  it('armazena armor como fração (Sora = 0.12)', () => {
    expect(loadDefaultGameContent().characters.get('sora').stats.armor).toBe(0.12);
  });

  it('detecta IDs duplicados, referências inexistentes e campos ausentes', () => {
    const raw = getDefaultRawGameData();
    const broken = {
      characters: [
        ...raw.characters,
        { ...(raw.characters[0] as object) },
        { id: 'ghost', name: 'Ghost', class: 'TANK', complexity: 'Simple', skills: ['nope'], stats: { hp: 1, energy: 1, power: 1, armor: 0, speed: { min: 1, max: 2 } } },
        { id: 'nameless' },
      ],
      skills: [
        ...raw.skills,
        { id: 'bad-status', name: 'x', category: 'SS', targetType: 'Self', energyCost: 0, energyGain: 0, cooldown: 0, executor: 'effects', parameters: { effects: [{ type: 'applyStatus', statusId: 'missing', duration: 1 }] } },
      ],
      statuses: raw.statuses,
    };
    const dupId = (broken.characters[0] as { id: string }).id;
    const errors = validateGameData(broken).join('\n');
    expect(errors).toContain(`duplicate character id "${dupId}"`);
    expect(errors).toMatch(/unknown skill "nope"/);
    expect(errors).toMatch(/unknown status "missing"/);
    expect(errors).toMatch(/character "nameless"/);
    expect(() => createGameContent(broken)).toThrow(/Invalid game data/);
  });

  it('exige o status Death', () => {
    const raw = getDefaultRawGameData();
    const errors = validateGameData({ ...raw, statuses: raw.statuses.filter((s) => (s as { id: string }).id !== 'death') });
    expect(errors.join()).toMatch(/"death" is required/);
  });
});
