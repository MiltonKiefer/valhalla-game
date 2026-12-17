import Phaser from "phaser";
import type { BattleSnapshot, CharacterSnapshot } from "@/features/battle";
import type { BattleEvent, HitResult } from "@/shared/types";
import { listBattleArt } from "@/assets/characterArt";
import { playSound, stopMusic } from "@/audio/sound";
import { t } from "@/i18n";
import type { BattleRenderer, GameBridge, PlaybackSpeed } from "../bridge";
import { CharacterView, slanted, type Timing } from "../objects/CharacterView";
import { DODGE_FX, PARRY_FX } from "../rendering/evasionFx";
import {
  BODY_FX,
  CAST_FX,
  DEV_FX_KEYS,
  FX_TUNING,
  HIT_FX_BY_SKILL,
  PARRY_FX_LIB,
  SLASH_REACH,
  STATUS_FX,
  type BodyFx,
} from "../rendering/fxConfig";
import { FX_SCALE, PixelFx } from "../rendering/pixelFx";
import {
  computeFieldLayout,
  type FieldLayout,
  type SafeArea,
} from "../rendering/layout";
import {
  COLORS,
  FONT_BODY,
  FONT_DISPLAY,
  TEAM_COLORS,
  TOKENS,
} from "../rendering/palette";

/** Área segura inicial, até a interface medir o HUD: nenhuma reserva. */
const NO_SAFE_AREA: SafeArea = { top: 0, right: 0, bottom: 0, left: 0 };
/** Duração (ms) da acomodação dos personagens quando a área segura muda (ex.: Registro aberto ou fechado). */
const RELAYOUT_MS = 180;

/**
 * Durações-base (velocidade 1x), em ms. A resolução foi deixada propositalmente
 * lenta para que cada Acerto possa ser lido; o jogador pode acelerar para 2x.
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
  energyGain: 450,
  death: 400,
  skipped: 800,
  endTurn: 500,
};

/** Cena de batalha: apenas representa o estado e reproduz eventos. Nenhuma regra de combate vive aqui. */
export class BattleScene extends Phaser.Scene implements BattleRenderer {
  private views = new Map<string, CharacterView>();
  private latest?: BattleSnapshot;
  private backdrop?: Phaser.GameObjects.Graphics;
  private safeArea: SafeArea = NO_SAFE_AREA;
  private layout: FieldLayout = computeFieldLayout(1, 1, NO_SAFE_AREA);
  private speed: PlaybackSpeed = 1;
  private actorId?: string;
  private readonly reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  private readonly timing: Timing = {
    ms: (base) => Math.round(base / this.speed),
    reducedMotion: this.reducedMotion,
  };

  private readonly fx = new PixelFx(this, this.timing, () => this.layout.scale);

  constructor(private readonly bridge: GameBridge) {
    super("BattleScene");
  }

  preload(): void {
    for (const { id, url } of listBattleArt())
      this.load.image(`char-${id}`, url);
    this.fx.preload();
  }

  create(): void {
    this.fx.prepare();
    if (import.meta.env.DEV) this.enableFxTestKeys();
    this.backdrop = this.add.graphics();
    this.applyLayout(false);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.on("character-click", (id: string) =>
      this.bridge.emitCharacterClick(id),
    );
    this.bridge.attach(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
      this.bridge.detach(this);
    });
  }

  // ----------------------------------------------------------- BattleRenderer

  setPlaybackSpeed(speed: PlaybackSpeed): void {
    this.speed = speed;
  }

  setSafeArea(safe: SafeArea): void {
    const same = (["top", "right", "bottom", "left"] as const).every(
      (k) => Math.round(safe[k]) === Math.round(this.safeArea[k]),
    );
    if (same) return;
    this.safeArea = safe;
    if (this.backdrop) this.applyLayout(true);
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
    for (const [id, view] of this.views)
      view.setHighlighted(characterIds.includes(id));
  }

  async playEvents(
    events: BattleEvent[],
    after: BattleSnapshot,
  ): Promise<void> {
    const names = { ...this.namesFrom(this.latest), ...this.namesFrom(after) };
    for (const event of events) await this.playEvent(event, names);
    this.endTurnFocus();
    this.sync(after);
    await this.wait(BEAT.endTurn);
  }

  // ------------------------------------------------------------------ eventos

  private async playEvent(
    event: BattleEvent,
    names: Record<string, string>,
  ): Promise<void> {
    switch (event.type) {
      case "turnStarted":
        this.startTurnFocus(event.actorId);
        await this.wait(BEAT.turnFocus);
        return;
      case "turnSkipped":
        playSound("skip");
        this.views
          .get(event.actorId)
          ?.floatText(t(`field.${event.reason}`), COLORS.infoText, {
            size: 24,
          });
        await this.wait(BEAT.skipped);
        return;
      case "actionCancelled":
        playSound("skip");
        this.views
          .get(event.actorId)
          ?.floatText(t("field.cancelled"), COLORS.infoText, { size: 24 });
        await this.wait(BEAT.skipped);
        return;
      case "skillUsed": {
        const actor = this.views.get(event.actorId);
        const actorSnap = this.latest?.characters.find(
          (c) => c.id === event.actorId,
        );
        const skill = actorSnap?.skills.find((s) => s.id === event.skillId);
        for (const id of event.targetIds) this.views.get(id)?.setDimmed(false);
        playSound("cutin");
        await this.cutIn(
          actorSnap,
          skill?.name ?? event.skillId,
          skill?.category ?? "BS",
        );
        playSound([
          `skill-${event.skillId}`,
          `skill-${(skill?.category ?? "BS").toLowerCase()}`,
        ]);
        const target = this.views.get(event.targetIds[0]);
        if (
          actor &&
          target &&
          event.targetIds.length === 1 &&
          event.targetIds[0] !== event.actorId
        )
          await actor.lunge(target.x, target.y - 60);
        else await actor?.pulse();
        const cast = CAST_FX[event.skillId];
        if (cast && actor) {
          this.castFx(cast.name, cast.on, actor, event.targetIds);
          // O dano só aparece quando o efeito atinge (o raio cai, a corrente salta).
          await this.wait(this.fx.impactMs(cast.name));
        }
        await this.wait(BEAT.afterSkill);
        return;
      }
      case "damage": {
        const target = this.views.get(event.targetId);
        if (!target) return;
        // Cada Acerto aparece separado, em sequência, para que Ataques de vários Acertos sejam legíveis.
        const many = event.hits.length > 1;
        for (let i = 0; i < event.hits.length; i++) {
          const { outcome, damage } = event.hits[i];
          if (outcome === "dodge") this.showDodge(target, event.hits, i);
          if (outcome === "parry") await this.showParry(target);
          if (outcome !== "hit") {
            if (i < event.hits.length - 1) await this.wait(BEAT.hitGap);
            continue;
          }
          target.floatText(`${damage}`, COLORS.damageText, {
            size: many ? 26 : 40,
            stroke: COLORS.damageStroke,
            offsetX: many ? ((i % 3) - 1) * 26 : 0,
            offsetY: many ? -Math.floor(i / 3) * 24 : 0,
            hold: many ? 500 + (event.hits.length - i) * BEAT.hitGap : 700,
          });
          target.hitShake();
          this.hitFx(event.skillId, this.views.get(event.sourceId), target);
          // Pequena variação de tom para Acertos seguidos não soarem idênticos.
          playSound([`hit-${event.skillId}`, "hit"], {
            detune: Math.random() * 160 - 80,
          });
          if (this.speed === 1 && !this.reducedMotion && !many)
            this.cameras.main.shake(this.timing.ms(120), 0.004);
          if (i < event.hits.length - 1) await this.wait(BEAT.hitGap);
        }
        if (many && event.total > 0)
          target.floatText(`${event.total}`, COLORS.damageText, {
            size: 40,
            stroke: COLORS.damageStroke,
            offsetY: -56,
            hold: 700,
          });
        target.setHp(event.hpAfter);
        await this.wait(BEAT.readDamage);
        return;
      }
      case "parry": {
        // Só a recompensa: o Parry em si aparece na sequência de Acertos, e a barra já tem o HP final do Ataque.
        const target = this.views.get(event.characterId);
        if (event.healed === 0 && event.energyGained === 0) return;
        playSound(event.healed > 0 ? "heal" : "energy-gain");
        if (event.healed > 0 && target)
          void this.playBodyFx("heal", target);
        if (event.healed > 0)
          target?.floatText(
            t("field.hpChange", { delta: `+${event.healed}` }),
            COLORS.healText,
            { size: 30 },
          );
        if (event.energyGained > 0)
          target?.floatText(
            t("field.energyChange", { delta: `+${event.energyGained}` }),
            COLORS.healText,
            { size: 22, offsetY: 30 },
          );
        await this.wait(PARRY_FX.rewardMs);
        return;
      }
      case "heal": {
        const target = this.views.get(event.targetId);
        playSound("heal");
        target?.floatText(`+${event.amount}`, COLORS.healText, { size: 34 });
        target?.setHp(event.hpAfter);
        // O efeito redesenha o corpo; espera acabar para a figura voltar antes do próximo evento.
        if (!target || !(await this.playBodyFx("heal", target)))
          await this.wait(BEAT.heal);
        return;
      }
      case "energyChanged":
        // A energia do próprio ator aparece na barra; drenos em outros personagens e o ganho por foco ganham destaque.
        if (event.reason === "focus") {
          playSound("energy-gain");
          this.views
            .get(event.characterId)
            ?.floatText(
              t("field.energyChange", { delta: `+${event.delta}` }),
              COLORS.healText,
              { size: 22, offsetY: 30 },
            );
          await this.wait(BEAT.energyGain);
        } else if (event.delta < 0 && event.characterId !== this.actorId) {
          playSound("energy-drain");
          this.views
            .get(event.characterId)
            ?.floatText(
              t("field.energyChange", { delta: String(event.delta) }),
              COLORS.infoText,
              { size: 22, offsetY: 30 },
            );
          await this.wait(BEAT.energyDrain);
        }
        return;
      case "statusApplied": {
        const statusFx = STATUS_FX[event.statusId];
        const holder = this.views.get(event.targetId);
        if (statusFx && holder) {
          const source = this.views.get(event.sourceId);
          const name =
            (source && statusFx.bySource?.[source.definitionId]) ??
            statusFx.name;
          if (statusFx.body && (BODY_FX as readonly string[]).includes(statusFx.name))
            void this.playBodyFx(statusFx.name as BodyFx, holder);
          else void this.fx.play(name, holder.x, this.feetY(holder));
        }
        playSound([`status-${event.statusId}`, "status"]);
        this.views
          .get(event.targetId)
          ?.floatText(
            names[`status:${event.statusId}`] ?? event.statusId,
            COLORS.statusText,
            { size: 24, offsetY: 24 },
          );
        await this.wait(BEAT.status);
        return;
      }
      case "statusExpired":
        playSound("status-expired");
        this.views
          .get(event.characterId)
          ?.floatText(
            t("field.statusEnded", {
              status: names[`status:${event.statusId}`] ?? event.statusId,
            }),
            "#9aa3ba",
            { size: 18 },
          );
        await this.wait(BEAT.statusExpired);
        return;
      case "characterDied": {
        const view = this.views.get(event.characterId);
        playSound("death");
        if (view) {
          if (await this.playBodyFx("disintegrate", view)) view.markDead();
          else await view.showDeath();
        }
        await this.wait(BEAT.death);
        return;
      }
      case "battleEnded":
        stopMusic(); // abre espaço para o tema de vitória ou derrota
        playSound(event.winner === "player" ? "victory" : "defeat");
        return;
      default:
        return; // recursos e demais detalhes aparecem na sincronização final
    }
  }

  /** Desvio do Acerto `index`. Em vários Acertos, o texto fica atrás do personagem para não cobrir os números. */
  private showDodge(
    target: CharacterView,
    hits: HitResult[],
    index: number,
  ): void {
    playSound("dodge", { detune: Math.random() * 160 - 80 });
    target.dodge();
    const text = t("field.dodge");
    if (hits.length === 1) {
      target.floatText(text, COLORS.dodgeText, {
        size: DODGE_FX.textSize,
        hold: DODGE_FX.textHoldMs,
      });
      return;
    }
    const { textSize, textHoldMs, offsetX, offsetY, stackGap } = DODGE_FX.burst;
    const previous = hits
      .slice(0, index)
      .filter((hit) => hit.outcome === "dodge").length;
    target.floatText(text, COLORS.dodgeText, {
      size: textSize,
      hold: textHoldMs,
      offsetX: target.backDirection * offsetX,
      offsetY: offsetY + previous * stackGap,
    });
  }

  /** Parry: as animações ficam lentas por um instante enquanto o personagem brilha. */
  private async showParry(target: CharacterView): Promise<void> {
    playSound("parry");
    void this.fx.play(PARRY_FX_LIB.name, target.x, this.feetY(target), {
      flip: target.teamId === "enemy",
    });
    // O relógio da cena (`wait`) segue normal; só os tweens desaceleram. Por isso o brilho compensa a escala.
    if (!PARRY_FX_LIB.replacesGlow)
      target.parryGlow(this.timing.ms(PARRY_FX.slowMs) * PARRY_FX.slowScale);
    target.floatText(t("field.parry"), COLORS.parryText, {
      size: PARRY_FX.textSize,
      offsetX: -target.backDirection * PARRY_FX.textOffsetX,
      offsetY: PARRY_FX.textOffsetY,
      hold: PARRY_FX.textHoldMs,
    });
    this.tweens.timeScale = PARRY_FX.slowScale;
    await this.wait(PARRY_FX.slowMs);
    this.tweens.timeScale = 1;
  }

  private namesFrom(snapshot?: BattleSnapshot): Record<string, string> {
    const names: Record<string, string> = {};
    for (const c of snapshot?.characters ?? [])
      for (const s of c.statuses) names[`status:${s.id}`] = s.name;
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
  private cutIn(
    actor: CharacterSnapshot | undefined,
    skillName: string,
    category: string,
  ): Promise<void> {
    const team = actor?.teamId ?? "player";
    const fromLeft = team === "player";
    const color = TEAM_COLORS[team];
    const total = this.timing.ms(BEAT.cutIn);
    const slide = this.reducedMotion ? 0 : Math.round(total * 0.2);
    const W = this.scale.width;
    const H = this.scale.height;
    const cy = this.layout.centerY - 10;

    const shade = this.add
      .rectangle(W / 2, H / 2, W, H, TOKENS.ink, 0)
      .setDepth(80);
    const band = this.add.container(0, 0).setDepth(81);
    const g = this.add.graphics();
    const skew = 70;
    g.fillStyle(TOKENS.ink, 0.92).fillPoints(
      slanted(-40, cy - 62, W + 80, 124, skew),
      true,
    );
    g.fillStyle(color, 1).fillPoints(
      slanted(-40, cy - 50, W + 80, 100, skew),
      true,
    );
    g.fillStyle(TOKENS.ink, 1).fillPoints(
      slanted(-40, cy + 30, W + 80, 6, skew),
      true,
    );
    band.add(g);

    const ink = team === "player" ? "#05070f" : "#f2ebdd";
    const textX = fromLeft ? 150 : W - 150;
    const originX = fromLeft ? 0 : 1;
    const who = this.add
      .text(textX, cy - 42, actor ? `${actor.name}  ${category}` : category, {
        fontFamily: FONT_BODY,
        fontStyle: "700",
        fontSize: "18px",
        color: ink,
      })
      .setOrigin(originX, 0);
    const title = this.add
      .text(textX, cy - 22, skillName, {
        fontFamily: FONT_DISPLAY,
        fontStyle: "900",
        fontSize: "54px",
        color: ink,
      })
      .setOrigin(originX, 0);
    band.add([who, title]);

    const artKey = actor ? `char-${actor.definitionId}` : "";
    if (actor && this.textures.exists(artKey)) {
      const art = this.add
        .image(fromLeft ? 80 : W - 80, cy + 50, artKey)
        .setOrigin(0.5, 1);
      art.setScale(Math.min(150 / art.height, 130 / art.width));
      if (!fromLeft) art.setFlipX(true);
      band.add(art);
    }

    band.x = this.reducedMotion ? 0 : fromLeft ? -W : W;
    band.alpha = this.reducedMotion ? 0 : 1;

    return new Promise((resolve) => {
      this.tweens.add({
        targets: shade,
        fillAlpha: 0.4,
        duration: Math.max(1, slide || this.timing.ms(150)),
      });
      this.tweens.chain({
        targets: band,
        tweens: [
          this.reducedMotion
            ? { alpha: 1, duration: this.timing.ms(150) }
            : { x: 0, duration: slide, ease: "Cubic.easeOut" },
          this.reducedMotion
            ? {
                alpha: 0,
                delay: total - this.timing.ms(300),
                duration: this.timing.ms(150),
              }
            : {
                x: fromLeft ? W : -W,
                delay: total - slide * 2,
                duration: slide,
                ease: "Cubic.easeIn",
              },
        ],
        onComplete: () => {
          this.tweens.add({
            targets: shade,
            fillAlpha: 0,
            duration: this.timing.ms(120),
            onComplete: () => shade.destroy(),
          });
          band.destroy(true);
          resolve();
        },
      });
    });
  }

  // ----------------------------------------------------------- Pixel FX (teste)

  /** Pés da figura (a arte fica 2 px acima da origem da view). */
  private feetY(view: CharacterView): number {
    return view.y - 2 * view.scaleY;
  }

  /** Efeitos de um Acerto que fere; os que nascem virados para a direita espelham quando o ator é do time inimigo. */
  private hitFx(
    skillId: string,
    source: CharacterView | undefined,
    target: CharacterView,
  ): void {
    const flip = source?.teamId === "enemy";
    for (const name of HIT_FX_BY_SKILL[skillId] ?? []) {
      // O corte foi desenhado para um alvo a SLASH_REACH px da origem: recua para acertar o alvo.
      const reach =
        name === "sword-slash"
          ? (flip ? 1 : -1) * SLASH_REACH * FX_SCALE * this.layout.scale
          : 0;
      void this.fx.play(name, target.x + reach, this.feetY(target), { flip });
    }
  }

  /**
   * Efeito do ator. `line`: do ator até o centro dos alvos, esticado até lá.
   * `targets`: um em cada alvo.
   */
  private castFx(
    name: string,
    on: "line" | "targets",
    actor: CharacterView,
    targetIds: string[],
  ): void {
    const targets = targetIds
      .map((id) => this.views.get(id))
      .filter((v): v is CharacterView => !!v);
    if (targets.length === 0) return;
    if (on === "targets") {
      for (const v of targets) void this.fx.play(name, v.x, this.feetY(v));
      return;
    }
    const cx = targets.reduce((sum, v) => sum + v.x, 0) / targets.length;
    const cy = targets.reduce((sum, v) => sum + this.feetY(v), 0) / targets.length;
    const ay = this.feetY(actor);
    const dx = cx - actor.x;
    const dy = cy - ay;
    // O raio foi desenhado com o alvo do meio a ~104 px da origem.
    const stretch = Phaser.Math.Clamp(
      Math.hypot(dx, dy) / (104 * FX_SCALE * this.layout.scale),
      0.7,
      1.6,
    );
    void this.fx.play(name, actor.x, ay, {
      rotation: Math.atan2(dy, dx),
      scale: stretch,
    });
  }

  /**
   * Efeito que redesenha o corpo (cura, desintegração, maldição) com a arte do personagem.
   * A figura real some enquanto o efeito a desenha. Devolve false se não há sheet.
   */
  private async playBodyFx(
    kind: BodyFx,
    view: CharacterView,
    restore = kind !== "disintegrate",
  ): Promise<boolean> {
    const name = `${kind}__${view.definitionId}`;
    const meta = this.fx.meta(name);
    if (!meta) return false;
    const [from, to] = meta.body ?? [0, meta.frames];
    await this.fx.play(name, view.x, this.feetY(view), {
      flip: view.teamId === "enemy",
      // As sheets por personagem usam os ajustes do efeito-base (ex.: curse).
      ...(FX_TUNING[kind] ?? {}),
      onFrame: (frame) =>
        view.setFigureHidden(
          frame >= from && (kind === "disintegrate" || frame <= to),
        ),
    });
    if (restore) view.setFigureHidden(false);
    return true;
  }

  /** Só em desenvolvimento: teclas de DEV_FX_KEYS disparam cada efeito no personagem mais perto do mouse. */
  private enableFxTestKeys(): void {
    this.input.keyboard?.on("keydown", (event: KeyboardEvent) => {
      const name = DEV_FX_KEYS[event.key];
      if (!name) return;
      const pointer = this.input.activePointer;
      const view = [...this.views.values()].sort(
        (a, b) =>
          Phaser.Math.Distance.Between(a.x, a.y, pointer.x, pointer.y) -
          Phaser.Math.Distance.Between(b.x, b.y, pointer.x, pointer.y),
      )[0];
      if (!view) return;
      if ((BODY_FX as readonly string[]).includes(name))
        void this.playBodyFx(name as BodyFx, view, true);
      else if (name === "chain-lightning") {
        const enemies = [...this.views.values()].filter((v) => v.teamId !== view.teamId);
        this.castFx(name, "line", view, enemies.map((v) => v.characterId));
      } else if (name === "sword-slash") {
        // Corte vindo do lado oposto ao do personagem sob o mouse.
        const flip = view.teamId === "player";
        const reach = (flip ? 1 : -1) * SLASH_REACH * FX_SCALE * this.layout.scale;
        void this.fx.play(name, view.x + reach, this.feetY(view), { flip });
      } else
        void this.fx.play(name, view.x, this.feetY(view), {
          flip: name === "hit-spark" && view.teamId === "player",
        });
    });
  }

  private wait(baseMs: number): Promise<void> {
    return new Promise((resolve) =>
      this.time.delayedCall(this.timing.ms(baseMs), resolve),
    );
  }

  // -------------------------------------------------------------------- cena

  private createView(character: CharacterSnapshot): void {
    const pos = this.layout.slots[character.teamId][character.slot];
    const view = new CharacterView(this, pos.x, pos.y, character, this.timing);
    view.setScale(this.layout.scale);
    this.views.set(character.id, view);
  }

  private onResize(): void {
    this.applyLayout(false);
  }

  /** Recalcula o layout a partir do tamanho da tela e da área segura e reposiciona fundo e personagens. */
  private applyLayout(animate: boolean): void {
    this.layout = computeFieldLayout(
      this.scale.width,
      this.scale.height,
      this.safeArea,
    );
    this.drawBackdrop();
    for (const view of this.views.values()) {
      const pos = this.layout.slots[view.teamId][this.slotOf(view.characterId)];
      this.tweens.killTweensOf(view);
      if (animate && !this.reducedMotion) {
        this.tweens.add({
          targets: view,
          x: pos.x,
          y: pos.y,
          scaleX: this.layout.scale,
          scaleY: this.layout.scale,
          duration: RELAYOUT_MS,
          ease: "Cubic.easeOut",
        });
      } else {
        view.setPosition(pos.x, pos.y).setScale(this.layout.scale);
      }
    }
  }

  private slotOf(characterId: string): number {
    return this.latest?.characters.find((c) => c.id === characterId)?.slot ?? 0;
  }

  /** Salão nórdico à noite: céu com aurora, montanhas e um círculo rúnico no chão. Ocupa a tela toda. */
  private drawBackdrop(): void {
    const g = this.backdrop;
    if (!g) return;
    g.clear();
    const {
      width: W,
      height: H,
      scale: s,
      centerX,
      centerY,
      rowGap,
      inner,
      outer,
    } = this.layout;
    const horizon = Math.min(H * 0.8, Math.max(H * 0.3, centerY - 90 * s));
    const top = Phaser.Display.Color.ValueToColor(0x1a2552);
    const bottom = Phaser.Display.Color.ValueToColor(TOKENS.nightDeep);
    const steps = 36;
    for (let i = 0; i < steps; i++) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(
        top,
        bottom,
        steps,
        i,
      );
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1).fillRect(
        0,
        (H / steps) * i,
        W,
        H / steps + 1,
      );
    }

    // Estrelas em posições fixas (pseudoaleatórias e estáveis).
    let seed = 7;
    const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 70; i++)
      g.fillStyle(TOKENS.bone, 0.2 + rand() * 0.5).fillRect(
        rand() * W,
        rand() * horizon * 0.8,
        1.5,
        1.5,
      );

    // Aurora: faixas onduladas translúcidas.
    const aurora = [
      { y: 0.28, amp: 18, color: 0x3fb8a0, alpha: 0.1 },
      { y: 0.4, amp: 24, color: 0xe8b53a, alpha: 0.06 },
      { y: 0.5, amp: 14, color: 0x4f8fd6, alpha: 0.08 },
    ];
    for (const band of aurora) {
      const y = band.y * horizon;
      const pts: Phaser.Geom.Point[] = [];
      for (let x = 0; x <= W; x += 24)
        pts.push(
          new Phaser.Geom.Point(x, y + Math.sin(x / 110 + y) * band.amp * s),
        );
      for (let x = W; x >= 0; x -= 24)
        pts.push(
          new Phaser.Geom.Point(
            x,
            y + 34 * s + Math.sin(x / 90 + y) * band.amp * s,
          ),
        );
      g.fillStyle(band.color, band.alpha).fillPoints(pts, true);
    }

    // Montanhas ao fundo.
    const ridge = (baseY: number, color: number, peaks: number[]) => {
      const pts = [new Phaser.Geom.Point(0, H)];
      peaks.forEach((h, i) =>
        pts.push(
          new Phaser.Geom.Point((W / (peaks.length - 1)) * i, baseY - h * s),
        ),
      );
      pts.push(new Phaser.Geom.Point(W, H));
      g.fillStyle(color, 1).fillPoints(pts, true);
    };
    ridge(horizon - 20 * s, 0x141c3e, [20, 70, 30, 95, 40, 80, 25, 60, 15]);
    ridge(horizon, 0x0e1430, [10, 40, 15, 55, 20, 35, 50, 20, 30]);

    // Chão e círculo rúnico central.
    const ringY = centerY + 10 * s;
    const ringR = (inner + outer) / 2; // o anel passa entre os slots internos e o externo
    const ringRy = Math.max(rowGap, 120 * s) * 0.67;
    g.fillStyle(0x0a0f26, 1).fillRect(0, horizon, W, H - horizon);
    g.fillStyle(0x121a3c, 1).fillEllipse(
      centerX,
      ringY,
      W * 1.05,
      Math.max(260 * s, ringRy * 3.2),
    );
    g.lineStyle(2, TOKENS.gold, 0.22).strokeEllipse(
      centerX,
      ringY,
      ringR * 1.79,
      ringRy * 1.875,
    );
    g.lineStyle(1, TOKENS.gold, 0.14).strokeEllipse(
      centerX,
      ringY,
      ringR * 2,
      ringRy * 2.15,
    );
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      const x = centerX + Math.cos(a) * ringR * 0.945;
      const y = ringY + Math.sin(a) * ringRy;
      g.lineStyle(2, TOKENS.gold, 0.2)
        .lineBetween(x, y - 5 * s, x, y + 5 * s)
        .lineBetween(x, y - 5 * s, x + 4 * s, y - s);
    }
    // Faixa diagonal sutil que separa as equipes.
    g.fillStyle(TOKENS.gold, 0.05).fillPoints(
      slanted(centerX - 6, horizon, 12, H - horizon, 30),
      true,
    );
  }
}
