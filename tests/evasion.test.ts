import { describe, expect, it } from 'vitest';
import { Character, EVASION_MAX } from '@/features/characters';
import { getDefaultRawGameData, loadDefaultGameContent, validateGameData } from '@/features/gameData';
import type { StatusDefinition } from '@/features/statuses';
import { fixture } from './helpers';

/** Modificador genérico de Evasion, como o armor-boost faz com a Armor. */
const evasionBoost: StatusDefinition = {
  id: 'evasion-boost-test', name: 'Evasion Boost', description: '', polarity: 'positive', stacking: 'stack',
  modifiers: [{ type: 'stat', stat: 'evasion' }],
};

function withEvasion(base: number, ...modifiers: number[]): Character {
  const character = new Character(fixture('x', { evasion: base }), 'player', 0);
  character.statuses = modifiers.map((intensity) => ({ definition: evasionBoost, sourceId: 'player:x', remaining: null, intensity, appliedRound: 0 }));
  return character;
}

describe('Evasion: atributo', () => {
  it('usa os valores definidos para cada personagem', () => {
    const evasion = Object.fromEntries(loadDefaultGameContent().characters.list().map((c) => [c.id, c.stats.evasion]));
    expect(evasion).toEqual({ sora: 10, kodiak: 4, alexandre: 6, jay: 18, 'jonathan-gold': 12, cass: 18 });
  });

  it('soma modificadores em pontos, como a Armor (Jay 18 + 10 = 28)', () => {
    expect(withEvasion(18).evasion).toBe(18);
    expect(withEvasion(18, 10).evasion).toBe(28);
    expect(withEvasion(18, 10, -5).evasion).toBe(23);
  });

  it('fica entre 0 e 99', () => {
    expect(withEvasion(95, 10).evasion).toBe(EVASION_MAX);
    expect(withEvasion(4, -10).evasion).toBe(0);
  });

  it('é inteira, com o arredondamento do jogo (10 + 2,5 = 13)', () => {
    expect(withEvasion(10, 2.5).evasion).toBe(13);
    expect(withEvasion(10, 2.4).evasion).toBe(12);
  });
});

describe('Evasion: validação dos dados', () => {
  const withSoraEvasion = (evasion: unknown) => {
    const raw = getDefaultRawGameData();
    const [sora, ...rest] = raw.characters as { stats: Record<string, unknown> }[];
    const stats = { ...sora.stats, evasion };
    if (evasion === undefined) delete stats.evasion;
    return validateGameData({ ...raw, characters: [{ ...sora, stats }, ...rest] }).join('\n');
  };

  it('aceita inteiros de 0 a 99', () => {
    expect(withSoraEvasion(0)).toBe('');
    expect(withSoraEvasion(99)).toBe('');
  });

  it.each([[undefined], [12.5], [-1], [100], ['10']])('recusa evasion = %s', (value) => {
    expect(withSoraEvasion(value)).toMatch(/stats\.evasion must be an integer between 0 and 99/);
  });

  it('aceita "evasion" como atributo de modificador de Status', () => {
    const raw = getDefaultRawGameData();
    const status = { id: 'evasion-boost-test', name: 'x', description: '', polarity: 'positive', stacking: 'stack', modifiers: [{ type: 'stat', stat: 'evasion' }] };
    expect(validateGameData({ ...raw, statuses: [...raw.statuses, status] })).toEqual([]);
  });
});
