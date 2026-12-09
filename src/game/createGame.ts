import Phaser from 'phaser';
import type { GameBridge } from './bridge';
import { BattleScene } from './scenes/BattleScene';

/** Cria o jogo Phaser dentro de `parent`, que deve ocupar o espaço que o campo vai ter. A cena conversa com o React apenas pela ponte. */
export function createGame(parent: HTMLElement, bridge: GameBridge): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: '100%',
    height: '100%',
    backgroundColor: '#080c1f',
    // O canvas acompanha o tamanho da tela; a cena calcula o layout (src/game/rendering/layout.ts).
    scale: { mode: Phaser.Scale.RESIZE },
    scene: [new BattleScene(bridge)],
    banner: false,
    audio: { noAudio: true }, // os efeitos passam por src/audio, junto com os da interface
  });
}
