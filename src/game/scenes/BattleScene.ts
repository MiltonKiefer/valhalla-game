import Phaser from 'phaser';
import type { BattleSnapshot, CharacterSnapshot } from '@/features/battle';
import type { BattleEvent } from '@/shared/types';
import { listBattleArt } from '@/assets/characterArt';
import { playSound, stopMusic } from '@/audio/sound';
import type { BattleRenderer, GameBridge, PlaybackSpeed } from '../bridge';
import { CharacterView, slanted, type Timing } from '../objects/CharacterView';
import { COLORS, FONT_BODY, FONT_DISPLAY, TEAM_COLORS, TOKENS } from '../rendering/palette';

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

/** Posições em campo (pés do personagem): slot 0, 1 e 2 (ordem de escolha) de cada equipe. */
const SLOT_POSITIONS = {
  player: [{ x: 330, y: 220 }, { x: 160, y: 340 }, { x: 330, y: 460 }],
  enemy: [{ x: 630, y: 220 }, { x: 800, y: 340 }, { x: 630, y: 460 }],
};

/**
 * Durações-base (velocidade 1x), em ms. A resolução foi deixada propositalmente
 * lenta para que cada golpe possa ser lido; o jogador pode acelerar para 2x.
 */
const BEAT = {
  turnFocus: 450,
  cutIn: 1050,
  afterSkill: 150,
  hitGap: 170,
  readDamage: 450,
  heal: 600,
  status: 650,
  statusExpired: 450,
  energyDrain: 450,
  death: 400,
  skipped: 800,
  endTurn: 500,
};

/** Cena de batalha: apenas representa o estado e reproduz eventos. Nenhuma regra de combate vive aqui. */
export class BattleScene extends Phaser.Scene implements BattleRenderer {
  private views = new Map<string, CharacterView>();
  private latest?: BattleSnapshot;
  private speed: PlaybackSpeed = 1;
  private actorId?: string;
  private readonly reducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  private readonly timing: Timing = {
    ms: (base) => Math.round(base / this.speed),
    reducedMotion: this.reducedMotion,
  };

  constructor(private readonly bridge: GameBridge) {
    super('BattleScene');
  }

  preload(): void {
    for (const { id, url } of listBattleArt()) this.load.image(`char-${id}`, url);
  }

  create(): void {
    this.drawBackdrop();
    this.events.on('character-click', (id: string) => this.bridge.emitCharacterClick(id));
    this.bridge.attach(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.bridge.detach(this));
  }

  // ----------------------------------------------------------- BattleRenderer

  setPlaybackSpeed(speed: PlaybackSpeed): void {
    this.speed = speed;
  }

  sync(snapshot: BattleSnapshot): void {
    this.latest = snapshot;
    for (const character of snapshot.characters) {
      const view = this.views.get(character.id);
      if (view) view.applySnapshot(character);
      else this.createView(character);
    }
    const ids = new Set(snapshot.characters.map((c) => c.id));
    for (const [id, view] of this.views) {
      if (!ids.has(id)) {
        view.destroy();
        this.views.delete(id);
      }
    }
  }

  highlight(characterIds: string[]): void {
    for (const [id, view] of this.views) view.setHighlighted(characterIds.includes(id));
  }

  async playEvents(events: BattleEvent[], after: BattleSnapshot): Promise<void> {
    const names = { ...this.namesFrom(this.latest), ...this.namesFrom(after) };
    for (const event of events) await this.playEvent(event, names);
    this.endTurnFocus();
    this.sync(after);
    await this.wait(BEAT.endTurn);
  }

  // ------------------------------------------------------------------ eventos

  private async playEvent(event: BattleEvent, names: Record<string, string>): Promise<void> {
    switch (event.type) {
      case 'turnStarted':
        this.startTurnFocus(event.actorId);
        await this.wait(BEAT.turnFocus);
        return;
      case 'turnSkipped':
        playSound('skip');
        this.views.get(event.actorId)?.floatText(event.reason === 'stunned' ? 'Atordoado' : 'Sem ação', COLORS.infoText, { size: 24 });
        await this.wait(BEAT.skipped);
        return;
      case 'actionCancelled':
        playSound('skip');
        this.views.get(event.actorId)?.floatText('Cancelado', COLORS.infoText, { size: 24 });
        await this.wait(BEAT.skipped);
        return;
      case 'skillUsed': {
        const actor = this.views.get(event.actorId);
        const actorSnap = this.latest?.characters.find((c) => c.id === event.actorId);
        const skill = actorSnap?.skills.find((s) => s.id === event.skillId);
        for (const id of event.targetIds) this.views.get(id)?.setDimmed(false);
        playSound('cutin');
        await this.cutIn(actorSnap, skill?.name ?? event.skillId, skill?.category ?? 'BS');
        playSound([`skill-${event.skillId}`, `skill-${(skill?.category ?? 'BS').toLowerCase()}`]);
        const target = this.views.get(event.targetIds[0]);
        if (actor && target && event.targetIds.length === 1 && event.targetIds[0] !== event.actorId) await actor.lunge(target.x, target.y - 60);
        else await actor?.pulse();
        await this.wait(BEAT.afterSkill);
        return;
      }
      case 'damage': {
        const target = this.views.get(event.targetId);
        if (!target) return;
        // Cada golpe aparece separado, em sequência, para que golpes múltiplos sejam legíveis.
        const many = event.hits.length > 1;
        for (let i = 0; i < event.hits.length; i++) {
          target.floatText(`${event.hits[i]}`, COLORS.damageText, {
            size: many ? 26 : 40,
            stroke: COLORS.damageStroke,
            offsetX: many ? ((i % 3) - 1) * 26 : 0,
            offsetY: many ? -Math.floor(i / 3) * 24 : 0,
            hold: many ? 500 + (event.hits.length - i) * BEAT.hitGap : 700,
          });
          void target.hitShake();
          // Pequena variação de tom para golpes seguidos não soarem idênticos.
          playSound([`hit-${event.skillId}`, 'hit'], { detune: Math.random() * 160 - 80 });
          if (this.speed === 1 && !this.reducedMotion && !many) this.cameras.main.shake(this.timing.ms(120), 0.004);
          if (i < event.hits.length - 1) await this.wait(BEAT.hitGap);
        }
        if (many) target.floatText(`${event.total}`, COLORS.damageText, { size: 40, stroke: COLORS.damageStroke, offsetY: -56, hold: 700 });
        target.setHp(event.hpAfter);
        await this.wait(BEAT.readDamage);
        return;
      }
      case 'heal': {
        const target = this.views.get(event.targetId);
        playSound('heal');
        target?.floatText(`+${event.amount}`, COLORS.healText, { size: 34 });
        target?.setHp(event.hpAfter);
        await this.wait(BEAT.heal);
        return;
      }
      case 'energyChanged':
        // A energia do próprio ator aparece na barra; drenos em outros personagens ganham destaque.
        if (event.delta < 0 && event.characterId !== this.actorId) {
          playSound('energy-drain');
          this.views.get(event.characterId)?.floatText(`${event.delta} Energy`, COLORS.infoText, { size: 22, offsetY: 30 });
          await this.wait(BEAT.energyDrain);
        }
        return;
      case 'statusApplied':
        playSound([`status-${event.statusId}`, 'status']);
        this.views.get(event.targetId)?.floatText(names[`status:${event.statusId}`] ?? event.statusId, COLORS.statusText, { size: 24, offsetY: 24 });
        await this.wait(BEAT.status);
        return;
      case 'statusExpired':
        playSound('status-expired');
        this.views.get(event.characterId)?.floatText(`${names[`status:${event.statusId}`] ?? event.statusId} terminou`, '#9aa3ba', { size: 18 });
        await this.wait(BEAT.statusExpired);
        return;
      case 'characterDied': {
        const view = this.views.get(event.characterId);
        playSound('death');
        if (view) await view.showDeath();
        await this.wait(BEAT.death);
        return;
      }
      case 'battleEnded':
        stopMusic(); // abre espaço para o tema de vitória ou derrota
        playSound(event.winner === 'player' ? 'victory' : 'defeat');
        return;
      default:
        return; // recursos e demais detalhes aparecem na sincronização final
    }
  }

  private namesFrom(snapshot?: BattleSnapshot): Record<string, string> {
    const names: Record<string, string> = {};
    for (const c of snapshot?.characters ?? []) for (const s of c.statuses) names[`status:${s.id}`] = s.name;
    return names;
  }

  private startTurnFocus(actorId: string): void {
    this.actorId = actorId;
    for (const [id, view] of this.views) {
      view.setActing(id === actorId);
      view.setDimmed(id !== actorId);
    }
  }

  private endTurnFocus(): void {
    this.actorId = undefined;
    for (const view of this.views.values()) {
      view.setActing(false);
      view.setDimmed(false);
    }
  }

  /**
   * Faixa diagonal que atravessa o palco anunciando quem age e qual habilidade:
   * o momento de destaque da batalha.
   */
  private cutIn(actor: CharacterSnapshot | undefined, skillName: string, category: string): Promise<void> {
    const team = actor?.teamId ?? 'player';
    const fromLeft = team === 'player';
    const color = TEAM_COLORS[team];
    const total = this.timing.ms(BEAT.cutIn);
    const slide = this.reducedMotion ? 0 : Math.round(total * 0.2);
    const cy = GAME_HEIGHT / 2 - 10;

    const shade = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, TOKENS.ink, 0).setDepth(80);
    const band = this.add.container(0, 0).setDepth(81);
    const g = this.add.graphics();
    const skew = 70;
    g.fillStyle(TOKENS.ink, 0.92).fillPoints(slanted(-40, cy - 62, GAME_WIDTH + 80, 124, skew), true);
    g.fillStyle(color, 1).fillPoints(slanted(-40, cy - 50, GAME_WIDTH + 80, 100, skew), true);
    g.fillStyle(TOKENS.ink, 1).fillPoints(slanted(-40, cy + 30, GAME_WIDTH + 80, 6, skew), true);
    band.add(g);

    const ink = team === 'player' ? '#05070f' : '#f2ebdd';
    const textX = fromLeft ? 150 : GAME_WIDTH - 150;
    const originX = fromLeft ? 0 : 1;
    const who = this.add
      .text(textX, cy - 42, actor ? `${actor.name}  ${category}` : category, { fontFamily: FONT_BODY, fontStyle: '700', fontSize: '18px', color: ink })
      .setOrigin(originX, 0);
    const title = this.add
      .text(textX, cy - 22, skillName, { fontFamily: FONT_DISPLAY, fontStyle: '900', fontSize: '54px', color: ink })
      .setOrigin(originX, 0);
    band.add([who, title]);

    const artKey = actor ? `char-${actor.definitionId}` : '';
    if (actor && this.textures.exists(artKey)) {
      const art = this.add.image(fromLeft ? 80 : GAME_WIDTH - 80, cy + 50, artKey).setOrigin(0.5, 1);
      art.setScale(Math.min(150 / art.height, 130 / art.width));
      if (!fromLeft) art.setFlipX(true);
      band.add(art);
    }

    band.x = this.reducedMotion ? 0 : fromLeft ? -GAME_WIDTH : GAME_WIDTH;
    band.alpha = this.reducedMotion ? 0 : 1;

    return new Promise((resolve) => {
      this.tweens.add({ targets: shade, fillAlpha: 0.4, duration: Math.max(1, slide || this.timing.ms(150)) });
      this.tweens.chain({
        targets: band,
        tweens: [
          this.reducedMotion
            ? { alpha: 1, duration: this.timing.ms(150) }
            : { x: 0, duration: slide, ease: 'Cubic.easeOut' },
          this.reducedMotion
            ? { alpha: 0, delay: total - this.timing.ms(300), duration: this.timing.ms(150) }
            : { x: fromLeft ? GAME_WIDTH : -GAME_WIDTH, delay: total - slide * 2, duration: slide, ease: 'Cubic.easeIn' },
        ],
        onComplete: () => {
          this.tweens.add({ targets: shade, fillAlpha: 0, duration: this.timing.ms(120), onComplete: () => shade.destroy() });
          band.destroy(true);
          resolve();
        },
      });
    });
  }

  private wait(baseMs: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(this.timing.ms(baseMs), resolve));
  }

  // -------------------------------------------------------------------- cena

  private createView(character: CharacterSnapshot): void {
    const pos = SLOT_POSITIONS[character.teamId][character.slot];
    this.views.set(character.id, new CharacterView(this, pos.x, pos.y, character, this.timing));
  }

  /** Salão nórdico à noite: céu com aurora, montanhas e um círculo rúnico no chão. */
  private drawBackdrop(): void {
    const g = this.add.graphics();
    const top = Phaser.Display.Color.ValueToColor(0x1a2552);
    const bottom = Phaser.Display.Color.ValueToColor(TOKENS.nightDeep);
    const steps = 36;
    for (let i = 0; i < steps; i++) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, steps, i);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1).fillRect(0, (GAME_HEIGHT / steps) * i, GAME_WIDTH, GAME_HEIGHT / steps + 1);
    }

    // Estrelas em posições fixas (pseudoaleatórias e estáveis).
    let seed = 7;
    const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 70; i++) g.fillStyle(TOKENS.bone, 0.2 + rand() * 0.5).fillRect(rand() * GAME_WIDTH, rand() * 200, 1.5, 1.5);

    // Aurora: faixas onduladas translúcidas.
    const aurora = [
      { y: 70, amp: 18, color: 0x3fb8a0, alpha: 0.1 },
      { y: 100, amp: 24, color: 0xe8b53a, alpha: 0.06 },
      { y: 125, amp: 14, color: 0x4f8fd6, alpha: 0.08 },
    ];
    for (const band of aurora) {
      const pts: Phaser.Geom.Point[] = [];
      for (let x = 0; x <= GAME_WIDTH; x += 24) pts.push(new Phaser.Geom.Point(x, band.y + Math.sin(x / 110 + band.y) * band.amp));
      for (let x = GAME_WIDTH; x >= 0; x -= 24) pts.push(new Phaser.Geom.Point(x, band.y + 34 + Math.sin(x / 90 + band.y) * band.amp));
      g.fillStyle(band.color, band.alpha).fillPoints(pts, true);
    }

    // Montanhas ao fundo.
    const ridge = (baseY: number, color: number, peaks: number[]) => {
      const pts = [new Phaser.Geom.Point(0, GAME_HEIGHT)];
      peaks.forEach((h, i) => pts.push(new Phaser.Geom.Point((GAME_WIDTH / (peaks.length - 1)) * i, baseY - h)));
      pts.push(new Phaser.Geom.Point(GAME_WIDTH, GAME_HEIGHT));
      g.fillStyle(color, 1).fillPoints(pts, true);
    };
    ridge(230, 0x141c3e, [20, 70, 30, 95, 40, 80, 25, 60, 15]);
    ridge(250, 0x0e1430, [10, 40, 15, 55, 20, 35, 50, 20, 30]);

    // Chão e círculo rúnico central.
    g.fillStyle(0x0a0f26, 1).fillRect(0, 250, GAME_WIDTH, GAME_HEIGHT - 250);
    g.fillStyle(0x121a3c, 1).fillEllipse(GAME_WIDTH / 2, 350, GAME_WIDTH * 1.05, 260);
    g.lineStyle(2, TOKENS.gold, 0.22).strokeEllipse(GAME_WIDTH / 2, 350, 420, 150);
    g.lineStyle(1, TOKENS.gold, 0.14).strokeEllipse(GAME_WIDTH / 2, 350, 470, 172);
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      const x = GAME_WIDTH / 2 + Math.cos(a) * 222;
      const y = 350 + Math.sin(a) * 80;
      g.lineStyle(2, TOKENS.gold, 0.2).lineBetween(x, y - 5, x, y + 5).lineBetween(x, y - 5, x + 4, y - 1);
    }
    // Faixa diagonal sutil que separa as equipes.
    g.fillStyle(TOKENS.gold, 0.05).fillPoints(slanted(GAME_WIDTH / 2 - 6, 250, 12, GAME_HEIGHT - 250, 30), true);
  }
}
