import Phaser from "phaser";
import type { CharacterSnapshot } from "@/features/battle";
import { resourceName } from "@/i18n/content";
import { DODGE_FX, PARRY_FX } from "../rendering/evasionFx";
import {
  bodyColorFor,
  CLASS_COLORS,
  COLORS,
  FONT_BODY,
  FONT_DISPLAY,
  TEAM_COLORS,
  TOKENS,
} from "../rendering/palette";

const BAR_W = 68;
const FIGURE_H = 132;
/** Inclinação das placas (px de deslocamento horizontal por altura). */
const SLANT = 8;
/** Área de clique, a partir dos pés: cobre a moldura de alvo e a placa de nome inteiras. */
const CLICK_HALF_W = 70;
const CLICK_TOP = -FIGURE_H - 6;
const CLICK_BOTTOM = 58;
const GLOW_NAME = "parry-glow";

export interface Timing {
  /** Converte uma duração-base (1x) para a velocidade atual. */
  ms(base: number): number;
  reducedMotion: boolean;
}

/**
 * Personagem em campo. A origem do container fica nos pés: a figura cresce
 * para cima e a placa de nome/HP fica logo abaixo.
 */
export class CharacterView extends Phaser.GameObjects.Container {
  readonly characterId: string;
  readonly definitionId: string;
  readonly teamId: CharacterSnapshot["teamId"];
  private readonly figure: Phaser.GameObjects.Container;
  private readonly bars: Phaser.GameObjects.Graphics;
  private readonly hpLabel: Phaser.GameObjects.Text;
  private readonly statusLabel: Phaser.GameObjects.Text;
  private readonly tomb: Phaser.GameObjects.Container;
  private readonly marker: Phaser.GameObjects.Graphics;
  private readonly ring: Phaser.GameObjects.Graphics;
  private hpRatio = 1;
  private energyRatio = 0;
  private maxHp = 1;
  private shownHp = 0;
  /** Opacidade da figura em repouso (menor quando está fora da ação atual). */
  private restAlpha = 1;
  /** Tremor ou desvio em andamento. */
  private reactions: Phaser.Tweens.Tween[] = [];

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    snapshot: CharacterSnapshot,
    private readonly timing: Timing,
  ) {
    super(scene, x, y);
    this.characterId = snapshot.id;
    this.definitionId = snapshot.definitionId;
    this.teamId = snapshot.teamId;
    const teamColor = TEAM_COLORS[snapshot.teamId];

    // Plataforma: sombra + anel na cor da equipe.
    const base = scene.add.graphics();
    base.fillStyle(TOKENS.ink, 0.55).fillEllipse(0, 0, 118, 26);
    base.lineStyle(2, teamColor, 0.55).strokeEllipse(0, 0, 118, 26);
    this.ring = scene.add.graphics();
    this.figure = scene.add.container(0, 0);
    this.figure.add(this.buildFigure(scene, snapshot));

    // Placa inclinada com nome, HP e Energy.
    const plate = scene.add.graphics();
    plate
      .fillStyle(TOKENS.ink, 0.82)
      .fillPoints(slanted(-62, 10, 124, 46), true);
    plate.fillStyle(teamColor, 1).fillPoints(slanted(-62, 10, 6, 46), true);
    const name = scene.add
      .text(-50, 12, snapshot.name, {
        fontFamily: FONT_DISPLAY,
        fontStyle: "800",
        fontSize: "17px",
        color: "#f2ebdd",
      })
      .setOrigin(0, 0);
    // Nome ocupa a linha inteira; o HP numérico fica à direita da barra.
    if (name.width > 112) name.setScale(112 / name.width, 1);
    this.hpLabel = scene.add
      .text(60, 31, "", {
        fontFamily: FONT_BODY,
        fontStyle: "700",
        fontSize: "11px",
        color: "#f2ebdd",
      })
      .setOrigin(1, 0);
    this.bars = scene.add.graphics();
    this.statusLabel = scene.add
      .text(0, -FIGURE_H - 14, "", {
        fontFamily: FONT_BODY,
        fontStyle: "600",
        fontSize: "12px",
        color: "#f2ebdd",
        align: "center",
        stroke: "#05070f",
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1);

    // Indicador de quem está agindo: losango dourado acima da cabeça.
    this.marker = scene.add.graphics();
    this.marker
      .fillStyle(TOKENS.gold, 1)
      .fillPoints(
        [
          new Phaser.Geom.Point(0, -FIGURE_H - 6),
          new Phaser.Geom.Point(9, -FIGURE_H - 18),
          new Phaser.Geom.Point(0, -FIGURE_H - 30),
          new Phaser.Geom.Point(-9, -FIGURE_H - 18),
        ],
        true,
      );
    this.marker.setVisible(false);

    // Marco de pedra que substitui a figura quando o personagem cai.
    this.tomb = scene.add.container(0, 0);
    const stone = scene.add.graphics();
    stone
      .fillStyle(0x1a2240, 1)
      .fillRoundedRect(-30, -84, 60, 84, { tl: 26, tr: 26, bl: 2, br: 2 });
    stone
      .lineStyle(2, TOKENS.ash, 0.6)
      .strokeRoundedRect(-30, -84, 60, 84, { tl: 26, tr: 26, bl: 2, br: 2 });
    stone
      .lineStyle(3, TOKENS.ash, 0.8)
      .lineBetween(0, -66, 0, -24)
      .lineBetween(-12, -52, 12, -52);
    this.tomb.add(stone).setVisible(false);

    this.add([
      base,
      this.ring,
      this.figure,
      this.tomb,
      plate,
      name,
      this.hpLabel,
      this.bars,
      this.statusLabel,
      this.marker,
    ]);
    this.setInteractive(
      new Phaser.Geom.Rectangle(
        -CLICK_HALF_W,
        CLICK_TOP,
        CLICK_HALF_W * 2,
        CLICK_BOTTOM - CLICK_TOP,
      ),
      Phaser.Geom.Rectangle.Contains,
    );
    if (this.input) this.input.cursor = "pointer";
    this.on("pointerdown", () =>
      scene.events.emit("character-click", this.characterId),
    );
    scene.add.existing(this);
    this.applySnapshot(snapshot, false);
  }

  private buildFigure(
    scene: Phaser.Scene,
    s: CharacterSnapshot,
  ): Phaser.GameObjects.GameObject[] {
    const key = `char-${s.definitionId}`;
    if (scene.textures.exists(key)) {
      const img = scene.add.image(0, -2, key).setOrigin(0.5, 1);
      const scale = FIGURE_H / img.height;
      img.setScale(Math.min(scale, 150 / img.width));
      if (s.teamId === "enemy") img.setFlipX(true);
      return [img];
    }
    // Placeholder: carta inclinada na cor da classe com a inicial.
    const g = scene.add.graphics();
    const flip = s.teamId === "enemy" ? -1 : 1;
    g.fillStyle(CLASS_COLORS[s.characterClass], 1).fillPoints(
      slanted(-38, -FIGURE_H + 6, 76, FIGURE_H - 10, SLANT * flip),
      true,
    );
    g.fillStyle(bodyColorFor(s.definitionId), 1).fillPoints(
      slanted(-33, -FIGURE_H + 11, 66, FIGURE_H - 20, SLANT * flip),
      true,
    );
    g.fillStyle(TOKENS.ink, 0.25).fillPoints(
      slanted(-33, -40, 66, 31, SLANT * flip),
      true,
    );
    const initial = scene.add
      .text(0, -FIGURE_H / 2, s.name.charAt(0), {
        fontFamily: FONT_DISPLAY,
        fontStyle: "900",
        fontSize: "58px",
        color: "#f2ebdd",
      })
      .setOrigin(0.5);
    return [g, initial];
  }

  /** Sincroniza o visual com o estado; barras deslizam quando `animate` é true. */
  applySnapshot(s: CharacterSnapshot, animate = true): void {
    this.maxHp = s.maxHp;
    this.setHp(s.hp, animate);
    this.tweenRatio(
      "energyRatio",
      s.maxEnergy > 0 ? s.energy / s.maxEnergy : 0,
      animate,
    );
    const resources = s.resources
      .map((r) => `${resourceName(r.name).toUpperCase()} ${r.value}/${r.max}`)
      .join("  ");
    this.statusLabel.setText(
      [
        resources,
        ...s.statuses.map((st) =>
          st.remaining === null ? st.name : `${st.name} ${st.remaining}`,
        ),
      ]
        .filter(Boolean)
        .join("\n"),
    );
    this.setDead(!s.alive);
  }

  setHp(hp: number, animate = true): void {
    this.shownHp = Math.max(0, hp);
    this.tweenRatio("hpRatio", Math.max(0, hp) / this.maxHp, animate);
  }

  private setDead(dead: boolean): void {
    this.figure.setVisible(!dead);
    this.tomb.setVisible(dead);
    this.statusLabel.setVisible(!dead);
    if (dead) this.marker.setVisible(false);
    this.setAlpha(dead ? 0.8 : 1);
  }

  showDeath(): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this.figure,
        alpha: 0,
        y: 16,
        duration: this.timing.ms(600),
        ease: "Quad.easeIn",
        onComplete: () => {
          this.figure.setAlpha(1).setY(0);
          this.setDead(true);
          resolve();
        },
      });
    });
  }

  /** Esconde a figura enquanto um efeito do Pixel FX redesenha o corpo no lugar dela. */
  setFigureHidden(hidden: boolean): void {
    this.figure.setVisible(!hidden);
  }

  /** Fim da morte por efeito: a figura já sumiu, só a lápide fica. */
  markDead(): void {
    this.setDead(true);
  }

  setActing(acting: boolean): void {
    this.marker.setVisible(acting);
  }

  /** Escurece quem não está envolvido na ação atual. */
  setDimmed(dimmed: boolean): void {
    this.restAlpha = dimmed ? 0.45 : 1;
    this.scene.tweens.add({
      targets: this.figure,
      alpha: this.restAlpha,
      duration: this.timing.ms(200),
    });
  }

  setHighlighted(on: boolean): void {
    this.ring.clear();
    if (on) {
      this.ring
        .lineStyle(3, COLORS.highlight, 1)
        .strokePoints(slanted(-56, -FIGURE_H - 4, 112, FIGURE_H + 10), true);
      this.ring
        .fillStyle(COLORS.highlight, 0.08)
        .fillPoints(slanted(-56, -FIGURE_H - 4, 112, FIGURE_H + 10), true);
    }
  }

  floatText(
    text: string,
    color: string,
    opts: {
      size?: number;
      stroke?: string;
      offsetX?: number;
      offsetY?: number;
      hold?: number;
    } = {},
  ): void {
    const size = opts.size ?? 22;
    const label = this.scene.add
      .text(
        this.x + (opts.offsetX ?? 0),
        this.y - (FIGURE_H + 4) * this.scaleY + (opts.offsetY ?? 0),
        text,
        {
          fontFamily: FONT_DISPLAY,
          fontStyle: "900",
          fontSize: `${size}px`,
          color,
          stroke: opts.stroke ?? "#05070f",
          strokeThickness: Math.max(4, Math.round(size / 6)),
        },
      )
      .setOrigin(0.5)
      .setDepth(50)
      .setScale(this.timing.reducedMotion ? 1 : 1.5);
    if (!this.timing.reducedMotion)
      this.scene.tweens.add({
        targets: label,
        scale: 1,
        duration: this.timing.ms(140),
        ease: "Back.easeOut",
      });
    this.scene.tweens.add({
      targets: label,
      y: label.y - (this.timing.reducedMotion ? 0 : 36),
      alpha: 0,
      delay: this.timing.ms(opts.hold ?? 650),
      duration: this.timing.ms(650),
      ease: "Cubic.easeIn",
      onComplete: () => label.destroy(),
    });
  }

  hitShake(): void {
    this.resetReaction();
    if (this.timing.reducedMotion) {
      this.react({ alpha: 0.4, duration: this.timing.ms(90), yoyo: true });
      return;
    }
    this.react({
      x: { from: -7, to: 7 },
      duration: this.timing.ms(40),
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        this.figure.x = 0;
      },
    });
    this.react({ alpha: 0.4, duration: this.timing.ms(70), yoyo: true });
  }

  /** Sentido do recuo: para longe da equipe adversária. */
  get backDirection(): 1 | -1 {
    return this.teamId === "player" ? -1 : 1;
  }

  /** Desvio: passo para trás (ou, às vezes, para a frente) e volta, mais transparente. Com "reduzir movimento", só a transparência. */
  dodge(): void {
    this.resetReaction();
    // Sorteio só visual: o resultado do Acerto já veio do Core.
    const direction =
      Math.random() < DODGE_FX.forwardChance
        ? -this.backDirection
        : this.backDirection;
    this.react({
      alpha: this.restAlpha * DODGE_FX.alpha,
      x: this.timing.reducedMotion ? 0 : direction * DODGE_FX.distance,
      duration: this.timing.ms(DODGE_FX.stepMs),
      hold: this.timing.ms(DODGE_FX.holdMs),
      yoyo: true,
      ease: "Quad.easeOut",
    });
  }

  /** Brilho dourado em volta da figura; `holdMs` é o tempo com ele no máximo. */
  parryGlow(holdMs: number): void {
    this.resetReaction();
    this.figure.getByName(GLOW_NAME)?.destroy(); // Parry em sequência: recomeça o brilho
    const glow = this.scene.add
      .container(0, 0, this.buildGlow())
      .setName(GLOW_NAME);
    this.figure.addAt(glow, 0);
    this.scene.tweens.add({
      targets: glow,
      alpha: 0,
      delay: holdMs,
      duration: this.timing.ms(PARRY_FX.glowFadeMs),
      onComplete: () => glow.destroy(),
    });
  }

  /**
   * Três anéis de cópias da arte, pintadas de dourado e deslocadas em círculo. O glow por
   * shader do Phaser processa a tela inteira e derrubava os quadros em vídeo integrado.
   */
  private buildGlow(): Phaser.GameObjects.GameObject[] {
    const art = this.figure.list.find(
      (child) => child instanceof Phaser.GameObjects.Image,
    );
    const copies: Phaser.GameObjects.GameObject[] = [];
    for (let ring = 3; ring >= 1; ring--) {
      const radius = (PARRY_FX.glowRadius * ring) / 3;
      const alpha = PARRY_FX.glowAlpha / ring;
      if (!art) {
        // Placeholder sem arte: contorna a carta.
        const flip = this.teamId === "enemy" ? -1 : 1;
        copies.push(
          this.scene.add
            .graphics()
            .lineStyle(radius * 2, COLORS.parryGlow, alpha)
            .strokePoints(
              slanted(-38, -FIGURE_H + 6, 76, FIGURE_H - 10, SLANT * flip),
              true,
            ),
        );
        continue;
      }
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12;
        copies.push(
          this.scene.add
            .image(
              art.x + Math.cos(angle) * radius,
              art.y + Math.sin(angle) * radius,
              art.texture.key,
            )
            .setOrigin(art.originX, art.originY)
            .setScale(art.scaleX, art.scaleY)
            .setFlipX(art.flipX)
            .setTintFill(COLORS.parryGlow)
            .setAlpha(alpha),
        );
      }
    }
    return copies;
  }

  private react(
    config: Omit<Phaser.Types.Tweens.TweenBuilderConfig, "targets">,
  ): void {
    this.reactions.push(
      this.scene.tweens.add({ ...config, targets: this.figure }),
    );
  }

  /** Acertos seguidos se sobrepõem: a reação anterior para antes de a próxima começar. */
  private resetReaction(): void {
    for (const tween of this.reactions) tween.stop();
    this.reactions = [];
    this.figure.setX(0).setAlpha(this.restAlpha);
  }

  lunge(toX: number, toY: number): Promise<void> {
    if (this.timing.reducedMotion) return Promise.resolve();
    const dx = (toX - this.x) * 0.42;
    const dy = (toY - this.y) * 0.42;
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this.figure,
        x: dx,
        y: dy,
        duration: this.timing.ms(260),
        hold: this.timing.ms(120),
        yoyo: true,
        ease: "Quad.easeOut",
        onComplete: () => {
          this.figure.setPosition(0, 0);
          resolve();
        },
      });
    });
  }

  /** Pequeno salto no lugar, para habilidades em área ou em si mesmo. */
  pulse(): Promise<void> {
    if (this.timing.reducedMotion) return Promise.resolve();
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this.figure,
        y: -14,
        duration: this.timing.ms(180),
        yoyo: true,
        ease: "Quad.easeOut",
        onComplete: () => {
          this.figure.y = 0;
          resolve();
        },
      });
    });
  }

  private tweenRatio(
    key: "hpRatio" | "energyRatio",
    target: number,
    animate: boolean,
  ): void {
    if (!animate) {
      this[key] = target;
      this.drawBars();
      return;
    }
    this.scene.tweens.add({
      targets: this,
      [key]: target,
      duration: this.timing.ms(500),
      ease: "Cubic.easeOut",
      onUpdate: () => this.drawBars(),
    });
  }

  private drawBars(): void {
    const g = this.bars.clear();
    const x = -50;
    g.fillStyle(COLORS.barBack, 1)
      .fillRect(x, 34, BAR_W, 8)
      .fillRect(x, 46, BAR_W, 4);
    g.fillStyle(this.hpRatio > 0.3 ? COLORS.hp : COLORS.hpLow, 1).fillRect(
      x,
      34,
      BAR_W * Math.max(0, this.hpRatio),
      8,
    );
    g.fillStyle(COLORS.energy, 1).fillRect(
      x,
      46,
      BAR_W * Math.max(0, Math.min(1, this.energyRatio)),
      4,
    );
    this.hpLabel.setText(`${this.shownHp}/${this.maxHp}`);
  }
}

/** Paralelogramo com a borda superior deslocada `slant` px para a direita. */
export function slanted(
  x: number,
  y: number,
  w: number,
  h: number,
  slant = SLANT,
): Phaser.Geom.Point[] {
  return [
    new Phaser.Geom.Point(x + slant, y),
    new Phaser.Geom.Point(x + w + slant, y),
    new Phaser.Geom.Point(x + w - slant, y + h),
    new Phaser.Geom.Point(x - slant, y + h),
  ];
}
