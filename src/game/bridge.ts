import type { BattleSnapshot } from "@/features/battle";
import type { BattleEvent } from "@/shared/types";
import type { SafeArea } from "./rendering/layout";

export type PlaybackSpeed = 1 | 2;

/** Contrato que a cena Phaser implementa. O Game Core não conhece esta interface. */
export interface BattleRenderer {
  sync(snapshot: BattleSnapshot): void;
  /** Anima os eventos de um turno e termina sincronizado com `after`. */
  playEvents(events: BattleEvent[], after: BattleSnapshot): Promise<void>;
  highlight(characterIds: string[]): void;
  setPlaybackSpeed(speed: PlaybackSpeed): void;
  setSafeArea(safe: SafeArea): void;
}

/**
 * Ponte entre React e Phaser: React envia estado/eventos; Phaser devolve cliques.
 * Funciona mesmo sem renderer anexado (ex.: antes do canvas montar).
 */
export class GameBridge {
  private renderer?: BattleRenderer;
  private latest?: BattleSnapshot;
  private highlighted: string[] = [];
  private speed: PlaybackSpeed = 1;
  private safeArea?: SafeArea;
  private clickListener?: (characterId: string) => void;

  attach(renderer: BattleRenderer): void {
    this.renderer = renderer;
    renderer.setPlaybackSpeed(this.speed);
    if (this.safeArea) renderer.setSafeArea(this.safeArea);
    if (this.latest) renderer.sync(this.latest);
    renderer.highlight(this.highlighted);
  }
  detach(renderer: BattleRenderer): void {
    if (this.renderer === renderer) this.renderer = undefined;
  }
  sync(snapshot: BattleSnapshot): void {
    this.latest = snapshot;
    this.renderer?.sync(snapshot);
  }
  async playEvents(
    events: BattleEvent[],
    after: BattleSnapshot,
  ): Promise<void> {
    this.latest = after;
    if (this.renderer) await this.renderer.playEvents(events, after);
  }
  highlight(characterIds: string[]): void {
    this.highlighted = characterIds;
    this.renderer?.highlight(characterIds);
  }
  setPlaybackSpeed(speed: PlaybackSpeed): void {
    this.speed = speed;
    this.renderer?.setPlaybackSpeed(speed);
  }
  setSafeArea(safe: SafeArea): void {
    this.safeArea = safe;
    this.renderer?.setSafeArea(safe);
  }
  onCharacterClick(
    listener: ((characterId: string) => void) | undefined,
  ): void {
    this.clickListener = listener;
  }
  emitCharacterClick(characterId: string): void {
    this.clickListener?.(characterId);
  }
}
