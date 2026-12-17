import Phaser from "phaser";
import { listEffectSheets, type EffectMeta } from "@/assets/effectArt";
import type { Timing } from "../objects/CharacterView";
import { FX_TUNING, type FxTuning } from "./fxConfig";

/** Os efeitos do Pixel FX são feitos para um boneco de 38 px; a figura em campo tem 132 px. */
export const FX_SCALE = 132 / 38;

/** Ajustes de `FX_TUNING` (escala, velocidade, ajuste de duração, altura, corte) valem como padrão. */
export interface PlayOptions extends FxTuning {
  /** Espelha o efeito em torno do pivô (ele nasce virado para a direita). */
  flip?: boolean;
  rotation?: number;
  depth?: number;
  /** Chamado a cada quadro (índice) do efeito, inclusive o 0. */
  onFrame?: (frame: number) => void;
}

const key = (name: string) => `fx-${name}`;

/** Carrega, prepara e toca as sprite sheets de efeitos. */
export class PixelFx {
  private readonly metas = new Map<string, EffectMeta>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly timing: Timing,
    private readonly fieldScale: () => number,
  ) {}

  /** Em `preload`: enfileira todas as sheets. */
  preload(): void {
    for (const { name, url, meta } of listEffectSheets()) {
      this.metas.set(name, meta);
      this.scene.load.spritesheet(key(name), url, {
        frameWidth: meta.frameSize[0],
        frameHeight: meta.frameSize[1],
        endFrame: meta.frames - 1,
      });
    }
  }

  /** Em `create`: pixels nítidos e uma animação por efeito. */
  prepare(): void {
    for (const [name, meta] of this.metas) {
      this.scene.textures
        .get(key(name))
        .setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.scene.anims.create({
        key: key(name),
        frames: this.scene.anims.generateFrameNumbers(key(name), {
          start: 0,
          end: meta.frames - 1,
        }),
        frameRate: meta.fps,
        repeat: 0,
      });
    }
  }

  has(name: string): boolean {
    return this.metas.has(name);
  }

  meta(name: string): EffectMeta | undefined {
    return this.metas.get(name);
  }

  names(): string[] {
    return [...this.metas.keys()];
  }

  /** Velocidade de reprodução efetiva (1 = a da sheet), somando `speed` e `fitMs`. */
  private speedOf(name: string, o: FxTuning): number {
    const meta = this.metas.get(name);
    if (!meta) return 1;
    const fit = o.fitMs ? Math.max(1, (meta.frames / meta.fps) * 1000 / o.fitMs) : 1;
    return (o.speed ?? 1) * fit;
  }

  /** Quanto tempo (ms, 1x) até o impacto do efeito, já com a velocidade de reprodução. */
  impactMs(name: string, o: FxTuning = {}): number {
    const meta = this.metas.get(name);
    if (!meta) return 0;
    const tuned = { ...FX_TUNING[name], ...o };
    return (meta.impact / meta.fps) * 1000 / this.speedOf(name, tuned);
  }

  /** Toca o efeito com o pivô em (x, y). Resolve quando ele termina (ou é cortado). */
  play(name: string, x: number, y: number, opts: PlayOptions = {}): Promise<void> {
    const meta = this.metas.get(name);
    if (!meta || this.timing.reducedMotion) return Promise.resolve();
    const o = { ...FX_TUNING[name], ...opts };
    const scale = FX_SCALE * this.fieldScale() * (o.scale ?? 1);
    const sprite = this.scene.add
      .sprite(x, y - (o.lift ?? 0) * FX_SCALE * this.fieldScale(), key(name), 0)
      .setOrigin(meta.pivot[0] / meta.frameSize[0], meta.pivot[1] / meta.frameSize[1])
      .setScale(o.flip ? -scale : scale, scale)
      .setRotation(o.rotation ?? 0)
      .setDepth(o.depth ?? 40);
    // 2x acelera o efeito junto com o resto da batalha.
    sprite.anims.timeScale = (1000 / this.timing.ms(1000)) * this.speedOf(name, o);
    o.onFrame?.(0);

    return new Promise((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        sprite.destroy();
        resolve();
      };
      sprite.on(Phaser.Animations.Events.ANIMATION_UPDATE, (_: unknown, f: Phaser.Animations.AnimationFrame) =>
        o.onFrame?.(Number(f.index) - 1),
      );
      sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, finish);
      if (o.maxMs !== undefined)
        this.scene.time.delayedCall(this.timing.ms(o.maxMs), () => {
          if (finished) return;
          this.scene.tweens.add({
            targets: sprite,
            alpha: 0,
            duration: this.timing.ms(160),
            onComplete: finish,
          });
        });
      sprite.play(key(name));
    });
  }
}
