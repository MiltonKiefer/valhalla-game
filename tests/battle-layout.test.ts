import { describe, expect, it } from 'vitest';
import { computeFieldLayout, REACH, SCALE_LIMITS, type SafeArea } from '@/game/rendering/layout';

const SIZES: Array<[number, number]> = [[1920, 1080], [1366, 768], [1280, 720], [3440, 1440]];
const HUD: SafeArea = { top: 90, right: 0, bottom: 280, left: 0 };

describe('layout do campo de batalha', () => {
  it.each(SIZES)('mantém todos os personagens dentro da área segura (%i x %i)', (w, h) => {
    const layout = computeFieldLayout(w, h, HUD);
    const { scale } = layout;
    for (const p of [...layout.slots.player, ...layout.slots.enemy]) {
      expect(p.y - REACH.up * scale).toBeGreaterThanOrEqual(HUD.top - 0.5);
      expect(p.y + REACH.down * scale).toBeLessThanOrEqual(h - HUD.bottom + 0.5);
      expect(p.x - REACH.half * scale).toBeGreaterThanOrEqual(HUD.left - 0.5);
      expect(p.x + REACH.half * scale).toBeLessThanOrEqual(w - HUD.right + 0.5);
    }
  });

  it('espelha as equipes em torno do centro, com o slot 1 na ponta', () => {
    const { slots, centerX } = computeFieldLayout(1920, 1080, HUD);
    slots.player.forEach((p, i) => expect(p.x + slots.enemy[i].x).toBeCloseTo(2 * centerX));
    slots.player.forEach((p, i) => expect(p.y).toBeCloseTo(slots.enemy[i].y));
    expect(slots.player[1].x).toBeLessThan(slots.player[0].x);
    expect(slots.player[0].y).toBeLessThan(slots.player[1].y);
    expect(slots.player[1].y).toBeLessThan(slots.player[2].y);
  });

  it('limita a escala e não deixa o HUD cobrir os personagens quando a área reservada cresce', () => {
    expect(computeFieldLayout(3840, 2160, HUD).scale).toBe(SCALE_LIMITS.max);
    const tight = computeFieldLayout(1280, 500, HUD);
    expect(tight.scale).toBe(SCALE_LIMITS.min);
    expect(Number.isFinite(tight.centerY)).toBe(true);
  });

  it('reserva a lateral (ex.: Registro aberto) e desloca o centro', () => {
    const free = computeFieldLayout(1920, 1080, HUD);
    const withLog = computeFieldLayout(1920, 1080, { ...HUD, right: 320 });
    expect(withLog.centerX).toBeLessThan(free.centerX);
    for (const p of withLog.slots.enemy) expect(p.x + REACH.half * withLog.scale).toBeLessThanOrEqual(1920 - 320 + 0.5);
  });
});
