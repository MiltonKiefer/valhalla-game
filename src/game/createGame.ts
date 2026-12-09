import Phaser from 'phaser';
import type { GameBridge } from './bridge';
import { BattleScene, GAME_HEIGHT, GAME_WIDTH } from './scenes/BattleScene';

/** Cria o jogo Phaser dentro de `parent`. A cena conversa com o React apenas pela ponte. */
export function createGame(parent: HTMLElement, bridge: GameBridge): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#080c1f',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [new BattleScene(bridge)],
    banner: false,
    audio: { noAudio: true }, // os efeitos passam por src/audio, junto com os da interface
  });
}
