import { describe, expect, it } from 'vitest';
import { FocusTracker } from '@/features/battle/domain/FocusTracker';
import { loadDefaultGameContent } from '@/features/gameData';
import { contentWith, eventsOfType, fixture, makeBattle, playRound, teamOf3 } from './helpers';

const content = contentWith([...teamOf3('p'), ...teamOf3('e'), fixture('weak', { hp: 15 })]);
const duel = (players = ['p-a', 'p-b', 'p-c'], enemies = ['e-a', 'e-b', 'e-c']) => makeBattle(players, enemies, content);
const focusEvents = (events: ReturnType<typeof playRound>) => eventsOfType(events, 'energyChanged').filter((e) => e.reason === 'focus');

describe('Ataque (isAttack)', () => {
  const skills = loadDefaultGameContent().skills;

  it('é Ataque a habilidade com efeito de dano contra oponentes', () => {
    for (const id of ['sora-basic', 'kodiak-basic', 'alexandre-basic', 'alexandre-special', 'jay-basic', 'jay-special', 'jonathan-basic', 'jonathan-special', 'cass-basic']) {
      expect(skills.get(id).isAttack, id).toBe(true);
    }
  });

  it('não é Ataque a habilidade sem dano (Status, buff)', () => {
    for (const id of ['sora-special', 'kodiak-special', 'cass-special']) expect(skills.get(id).isAttack, id).toBe(false);
  });
});

describe('Energy por foco', () => {
  it('o 2º Ataque que fere o mesmo alvo na rodada lhe dá 1 de Energy', () => {
    const b = duel();
    const events = playRound(b, [
      ['player:p-a', 'test-basic', 'enemy:e-a'],
      ['player:p-b', 'test-basic', 'enemy:e-a'],
    ]);
    expect(b.getCharacter('enemy:e-a')!.energy).toBe(1);
    const [focus] = focusEvents(events);
    expect(focus).toMatchObject({ characterId: 'enemy:e-a', delta: 1, energyAfter: 1 });
    // O ganho vem depois do dano do 2º Ataque.
    const order = events.map((e) => e.type);
    expect(order.lastIndexOf('damage')).toBeLessThan(events.indexOf(focus));
  });

  it('um único Ataque não dá Energy', () => {
    const b = duel();
    const events = playRound(b, [['player:p-a', 'test-basic', 'enemy:e-a']]);
    expect(b.getCharacter('enemy:e-a')!.energy).toBe(0);
    expect(focusEvents(events)).toHaveLength(0);
  });

  it('ataques em alvos diferentes não somam', () => {
    const b = duel();
    playRound(b, [
      ['player:p-a', 'test-basic', 'enemy:e-a'],
      ['player:p-b', 'test-basic', 'enemy:e-b'],
    ]);
    expect(['e-a', 'e-b'].map((id) => b.getCharacter(`enemy:${id}`)!.energy)).toEqual([0, 0]);
  });

  it('cada Ataque a partir do 2º dá mais 1: 3 Ataques no mesmo alvo dão +2', () => {
    const b = duel();
    const events = playRound(b, [
      ['player:p-a', 'test-basic', 'enemy:e-a'],
      ['player:p-b', 'test-basic', 'enemy:e-a'],
      ['player:p-c', 'test-basic', 'enemy:e-a'],
    ]);
    expect(b.getCharacter('enemy:e-a')!.energy).toBe(2);
    expect(focusEvents(events).map((e) => [e.delta, e.energyAfter])).toEqual([[1, 1], [1, 2]]);
  });

  // Com equipes de 3 ninguém sofre um 4º Ataque na rodada; o teto é testado no contador.
  it('o bônus tem teto de +2 por rodada, qualquer que seja o número de Ataques', () => {
    const tracker = new FocusTracker();
    const attacks = () => Array.from({ length: 6 }, () => tracker.registerWound('x'));
    expect(attacks()).toEqual([false, true, true, false, false, false]);
    tracker.reset();
    expect(attacks()).toEqual([false, true, true, false, false, false]);
  });

  it('o contador zera a cada rodada', () => {
    const b = duel();
    playRound(b, [['player:p-a', 'test-basic', 'enemy:e-a']]);
    playRound(b, [['player:p-b', 'test-basic', 'enemy:e-a']]);
    expect(b.getCharacter('enemy:e-a')!.energy).toBe(0);
  });

  it('os vários Acertos de um único Ataque não contam como foco (Jonathan: 6 Acertos)', () => {
    const b = duel(['jonathan-gold', 'p-a', 'p-b']);
    const events = playRound(b, [['player:jonathan-gold', 'jonathan-basic', 'enemy:e-a']]);
    expect(eventsOfType(events, 'damage')[0].hits).toHaveLength(6);
    expect(b.getCharacter('enemy:e-a')!.energy).toBe(0);
  });

  it('o Ataque de vários Acertos conta como UM Ataque: com outro Ataque do mesmo alvo, o foco se completa', () => {
    const b = duel(['jonathan-gold', 'p-a', 'p-b']);
    playRound(b, [
      ['player:jonathan-gold', 'jonathan-basic', 'enemy:e-a'],
      ['player:p-a', 'test-basic', 'enemy:e-a'],
    ]);
    expect(b.getCharacter('enemy:e-a')!.energy).toBe(1);
  });

  it('habilidade em todos os inimigos conta um Ataque em cada alvo', () => {
    const b = duel(['jonathan-gold', 'p-a', 'p-b']);
    b.getCharacter('player:jonathan-gold')!.energy = 6;
    playRound(b, [
      ['player:jonathan-gold', 'jonathan-special'],
      ['player:p-a', 'test-basic', 'enemy:e-a'],
    ]);
    expect(['e-a', 'e-b', 'e-c'].map((id) => b.getCharacter(`enemy:${id}`)!.energy)).toEqual([1, 0, 0]);
  });

  it("habilidade sem dano não é Ataque: Hunter's Mark + outro Ataque não completam o foco", () => {
    const b = duel(['cass', 'p-a', 'p-b']);
    b.getCharacter('player:cass')!.energy = 4;
    const events = playRound(b, [
      ['player:cass', 'cass-special', 'enemy:e-a'],
      ['player:p-a', 'test-basic', 'enemy:e-a'],
    ]);
    expect(b.getCharacter('enemy:e-a')!.energy).toBe(0);
    expect(focusEvents(events)).toHaveLength(0);
  });

  it('quem morre no 2º Ataque não recebe Energy', () => {
    const b = duel(['p-a', 'p-b', 'p-c'], ['weak', 'e-b', 'e-c']);
    const events = playRound(b, [
      ['player:p-a', 'test-basic', 'enemy:weak'],
      ['player:p-b', 'test-basic', 'enemy:weak'],
    ]);
    expect(b.getCharacter('enemy:weak')!.isAlive).toBe(false);
    expect(b.getCharacter('enemy:weak')!.energy).toBe(0);
    expect(focusEvents(events)).toHaveLength(0);
  });

  it('respeita o máximo de Energy e não emite evento sem variação', () => {
    const b = duel();
    const target = b.getCharacter('enemy:e-a')!;
    target.energy = target.maxEnergy;
    const events = playRound(b, [
      ['player:p-a', 'test-basic', 'enemy:e-a'],
      ['player:p-b', 'test-basic', 'enemy:e-a'],
    ]);
    expect(target.energy).toBe(target.maxEnergy);
    expect(focusEvents(events)).toHaveLength(0);
  });

  it('o inimigo também ganha: vale para os dois lados', () => {
    const b = duel();
    playRound(b, [
      ['enemy:e-a', 'test-basic', 'player:p-a'],
      ['enemy:e-b', 'test-basic', 'player:p-a'],
    ]);
    expect(b.getCharacter('player:p-a')!.energy).toBe(1);
  });
});

/** Tabela de docs/game-rules/energy.md: em que rodada a SS pode ser planejada pela primeira vez. */
describe('rodada da 1ª SS usando a BS (personagem vivo)', () => {
  const firstSpecialRound = (hero: string, attackers: number) => {
    const b = duel([hero, 'p-a', 'p-b']);
    const character = b.getCharacter(`player:${hero}`)!;
    const [basic, special] = character.skillIds;
    const cost = b.content.skills.get(special).definition.energyCost;
    for (let round = 1; round <= 5; round++) {
      if (character.energy >= cost) return round;
      playRound(b, [
        [character.instanceId, basic, 'enemy:e-a'],
        ...['e-a', 'e-b', 'e-c'].slice(0, attackers).map((id) => [`enemy:${id}`, 'test-basic', character.instanceId] as [string, string, string]),
      ]);
    }
    return undefined;
  };

  it.each([
    // personagem, sem foco, focado por 2, focado por 3
    ['sora', 4, 3, 3],
    ['kodiak', 4, 3, 2],
    ['alexandre', 4, 3, 2],
    ['jay', 3, 2, 2],
    ['jonathan-gold', 4, 3, 3],
    ['cass', 3, 3, 2],
  ])('%s: rodada %i sem foco, %i focado por 2, %i focado por 3', (hero, none, two, three) => {
    expect([0, 2, 3].map((attackers) => firstSpecialRound(hero, attackers))).toEqual([none, two, three]);
  });
});
