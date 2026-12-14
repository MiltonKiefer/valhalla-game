import { describe, expect, it } from 'vitest';
import { contentWith, eventsOfType, fixture, makeBattle, playRound, teamOf3 } from './helpers';

const killer = fixture('killer', { power: 500, speed: { min: 99, max: 99 } });
const content = contentWith([...teamOf3('p'), ...teamOf3('e'), killer]);
const newBattle = () => makeBattle(['p-a', 'p-b', 'p-c'], ['e-a', 'e-b', 'e-c'], content);

describe('duração de Status', () => {
  const soraContent = contentWith([...teamOf3('e')]);
  const soraBattle = () => makeBattle(['sora', 'kodiak', 'jay'], ['e-a', 'e-b', 'e-c'], soraContent);

  it('age imediatamente, mas só perde duração nas vezes seguintes do aplicador', () => {
    const b = soraBattle();
    const sora = b.getCharacter('player:sora')!;
    const kodiak = b.getCharacter('player:kodiak')!;
    sora.energy = 10;
    const baseArmor = kodiak.armor;

    playRound(b, [['player:sora', 'sora-special']]);
    expect(kodiak.armor).toBeCloseTo(baseArmor + 0.12); // efeito imediato
    expect(kodiak.statuses[0].remaining).toBe(2); // não diminuiu na aplicação

    playRound(b);
    expect(kodiak.statuses[0].remaining).toBe(1); // 1ª vez de Sora depois da aplicação

    const events = playRound(b);
    expect(kodiak.statuses).toHaveLength(0); // 2ª vez: expirou
    expect(eventsOfType(events, 'statusExpired').length).toBe(3); // Sora, Kodiak e Jay
    expect(kodiak.armor).toBeCloseTo(baseArmor);
  });

  it('expira no FINAL do turno do aplicador: Hunter\'s Mark (2) vale por dois turnos marcados', () => {
    const b = makeBattle(['cass', 'sora', 'jay'], ['kodiak', 'alexandre', 'jonathan-gold']);
    const cass = b.getCharacter('player:cass')!;
    const kodiak = b.getCharacter('enemy:kodiak')!;
    cass.energy = 4;
    playRound(b, [['player:cass', 'cass-special', 'enemy:kodiak']]); // rodada 1: marca (duração 2)

    const hit = (events: ReturnType<typeof playRound>) => eventsOfType(events, 'damage')[0].total;
    const r2 = playRound(b, [['player:cass', 'cass-basic', 'enemy:kodiak']]);
    expect(hit(r2)).toBe(13); // marcada: Armor 15% - 10% = 5% → 14 × 0,95 = 13,3
    expect(kodiak.statuses[0].remaining).toBe(1);

    const r3 = playRound(b, [['player:cass', 'cass-basic', 'enemy:kodiak']]);
    expect(hit(r3)).toBe(13); // ainda marcada durante o ataque da rodada 3
    const order = r3.map((e) => e.type);
    expect(order.indexOf('statusExpired')).toBeGreaterThan(order.indexOf('damage')); // expira depois do ataque
    expect(kodiak.statuses).toHaveLength(0);

    const r4 = playRound(b, [['player:cass', 'cass-basic', 'enemy:kodiak']]);
    expect(hit(r4)).toBe(12); // sem marca: 14 × 0,85 = 11,9
  });

  it('status permanente (duração null) nunca expira e acumula', () => {
    const b = soraBattle();
    const kodiak = b.getCharacter('player:kodiak')!;
    const base = kodiak.armor;
    for (let i = 0; i < 3; i++) {
      kodiak.energy = 10;
      kodiak.tickCooldowns();
      playRound(b, [['player:kodiak', 'kodiak-special']]);
    }
    playRound(b);
    expect(kodiak.armor).toBeCloseTo(base + 0.12);
  });

  it('respeita o limite de 5 usos da Stone Resistance', () => {
    const b = soraBattle();
    const kodiak = b.getCharacter('player:kodiak')!;
    for (let i = 0; i < 5; i++) {
      kodiak.energy = 10;
      kodiak.tickCooldowns();
      playRound(b, [['player:kodiak', 'kodiak-special']]);
    }
    kodiak.energy = 10;
    b.startRound();
    expect(b.planAction('player:kodiak', 'kodiak-special')).toMatchObject({ ok: false, detail: 'useLimitReached' });
  });

  it('status de um aplicador morto passa a expirar uma vez por rodada', () => {
    const b = makeBattle(['killer', 'kodiak', 'jay'], ['sora', 'e-b', 'e-c'], contentWith([...teamOf3('e'), killer]));
    const kodiak = b.getCharacter('player:kodiak')!;
    const sora = b.getCharacter('enemy:sora')!;
    b.statuses.apply(sora, 'armor-boost', { source: kodiak, duration: 1, intensity: 0.1, round: 0 });
    b.statuses.apply(sora, 'armor-boost', { source: sora, duration: 5, intensity: 0.1, round: 0 });
    kodiak.hp = 0;
    b.statuses.markDead(kodiak, 0);
    b.startRound();
    expect(sora.statuses.map((s) => s.sourceId)).toEqual(['enemy:sora']);
  });
});

describe('morte', () => {
  it('remove todos os Status e mantém somente Death', () => {
    const b = newBattle();
    const victim = b.getCharacter('enemy:e-a')!;
    b.statuses.apply(victim, 'armor-boost', { source: victim, duration: 3, intensity: 0.1, round: 0 });
    b.statuses.apply(victim, 'stun', { source: victim, duration: 3, round: 0 });
    victim.hp = 1;
    playRound(b, [['player:p-a', 'test-basic', 'enemy:e-a']]);
    expect(victim.isAlive).toBe(false);
    expect(victim.statuses.map((s) => s.definition.id)).toEqual(['death']);
  });

  it('cancela as ações planejadas do personagem que morreu', () => {
    const c = contentWith([...teamOf3('p'), ...teamOf3('e'), killer, fixture('slowpoke', { hp: 5 })]);
    const b = makeBattle(['killer', 'p-a', 'p-b'], ['slowpoke', 'e-a', 'e-b'], c);
    b.startRound();
    b.planAction('player:killer', 'test-basic', 'enemy:slowpoke');
    b.planAction('enemy:slowpoke', 'test-basic', 'player:p-a');
    const events = b.resolveRound();
    expect(b.queue.has('enemy:slowpoke')).toBe(false);
    expect(eventsOfType(events, 'actionCancelled')).toContainEqual(expect.objectContaining({ actorId: 'enemy:slowpoke', reason: 'actorDied' }));
    expect(eventsOfType(events, 'skillUsed').map((e) => e.actorId)).not.toContain('enemy:slowpoke');
    expect(b.getCharacter('player:p-a')!.hp).toBe(100);
  });

  it('cancela a ação quando o alvo individual morreu antes da execução (sem redirecionar)', () => {
    const b = makeBattle(['killer', 'p-a', 'p-b'], ['e-a', 'e-b', 'e-c'], content);
    b.startRound();
    b.planAction('player:killer', 'test-basic', 'enemy:e-a');
    b.planAction('player:p-a', 'test-basic', 'enemy:e-a');
    const events = b.resolveRound();
    expect(eventsOfType(events, 'actionCancelled')).toContainEqual(expect.objectContaining({ actorId: 'player:p-a', reason: 'targetInvalid' }));
    expect(b.getCharacter('player:p-a')!.energy).toBe(0);
    expect(b.getCharacter('enemy:e-b')!.hp).toBe(100);
  });

  it('personagens mortos não são alvos válidos', () => {
    const b = newBattle();
    b.getCharacter('enemy:e-a')!.hp = 0;
    b.statuses.markDead(b.getCharacter('enemy:e-a')!, 0);
    b.startRound();
    expect(b.getValidTargets('player:p-a', 'test-basic').map((c) => c.instanceId)).toEqual(['enemy:e-b', 'enemy:e-c']);
    expect(b.planAction('player:p-a', 'test-basic', 'enemy:e-a')).toEqual({ ok: false, reason: 'invalidTarget' });
  });
});

describe('stun', () => {
  it('personagem atordoado não age, mas o turno conta (cooldowns e status do aplicador)', () => {
    const b = newBattle();
    const a = b.getCharacter('player:p-a')!;
    a.energy = 10;
    playRound(b, [['player:p-a', 'test-special', 'enemy:e-a']]);
    b.statuses.apply(a, 'stun', { source: b.getCharacter('enemy:e-a')!, duration: 2, round: b.round });
    b.startRound();
    expect(b.planAction('player:p-a', 'test-basic', 'enemy:e-a')).toEqual({ ok: false, reason: 'actorCannotAct' });
    const events = b.resolveRound();
    expect(eventsOfType(events, 'turnSkipped')).toContainEqual({ type: 'turnSkipped', actorId: 'player:p-a', reason: 'stunned' });
    expect(a.getCooldown('test-special')).toBe(0);
    expect(b.getPendingActors('player').map((c) => c.instanceId)).not.toContain('player:p-a');
  });
});

describe('alvos', () => {
  it('habilidades de equipe e Self não exigem seleção; individuais mostram só alvos válidos', () => {
    const b = makeBattle(['sora', 'kodiak', 'jay'], ['cass', 'alexandre', 'jonathan-gold']);
    b.startRound();
    expect(b.getValidTargets('player:sora', 'sora-special')).toHaveLength(3);
    expect(b.getValidTargets('player:kodiak', 'kodiak-special').map((c) => c.instanceId)).toEqual(['player:kodiak']);
    expect(b.getValidTargets('player:jay', 'jay-special')).toHaveLength(3);
    expect(b.getValidTargets('player:sora', 'sora-basic').every((c) => c.teamId === 'enemy')).toBe(true);
    expect(b.planAction('player:sora', 'sora-basic').ok).toBe(false);
  });
});

describe('fim da batalha', () => {
  it('termina com vitória quando a equipe inimiga não tem mais personagens aptos', () => {
    const cc = contentWith([...teamOf3('p'), ...teamOf3('e', { hp: 1 }), killer]);
    const b = makeBattle(['killer', 'p-a', 'p-b'], ['e-a', 'e-b', 'e-c'], cc);
    playRound(b, [['player:killer', 'test-basic', 'enemy:e-a'], ['player:p-a', 'test-basic', 'enemy:e-b'], ['player:p-b', 'test-basic', 'enemy:e-c']]);
    expect(b.phase).toBe('finished');
    expect(b.winner).toBe('player');
  });

  it('interrompe a rodada assim que um lado perde (derrota do jogador)', () => {
    const cc = contentWith([...teamOf3('p', { hp: 1 }), ...teamOf3('e', { speed: { min: 20, max: 20 } })]);
    const b = makeBattle(['p-a', 'p-b', 'p-c'], ['e-a', 'e-b', 'e-c'], cc);
    const events = playRound(b, [['enemy:e-a', 'test-basic', 'player:p-a'], ['enemy:e-b', 'test-basic', 'player:p-b'], ['enemy:e-c', 'test-basic', 'player:p-c']]);
    expect(b.winner).toBe('enemy');
    expect(eventsOfType(events, 'battleEnded')).toEqual([{ type: 'battleEnded', winner: 'enemy' }]);
    expect(b.resolveNextTurn()).toBeNull();
    expect(() => b.startRound()).toThrow();
  });
});
