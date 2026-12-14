# Visão geral da arquitetura

O jogo tem três camadas. As regras vivem apenas no núcleo; React e Phaser só apresentam o estado e enviam comandos.

```
            comandos (planejar, resolver)
React (telas, HUD) ───────────────────────────▶ Game Core ◀── JSON validado
      ▲       │                                     │
      │       │ snapshot + eventos do turno         │ snapshot + eventos
      │       ▼                                     ▼
      │   GameBridge ────────────────────────▶ Phaser (campo, animações)
      └──────────── clique em personagem ◀──────────┘
```

| Camada | Pasta | Responsabilidade | Pode importar |
| --- | --- | --- | --- |
| Game Core | `src/features/` | Regras, estado da batalha, dados | `src/shared/` |
| Interface | `src/ui/`, `src/app/` | Telas, HUD, comandos do jogador | Game Core, `GameBridge`, arte, som, textos |
| Campo | `src/game/` | Desenhar o estado e animar eventos | Tipos do Game Core, arte, som, textos |
| Textos | `src/i18n/` | Inglês e português, e o idioma escolhido | — |
| Som | `src/audio/` | Tocar música e efeitos e guardar as opções de mudo | Arquivos de `src/assets/` |
| Arte e sons | `src/assets/` | Imagens dos personagens, músicas e efeitos | — |

## Pastas

```
src/
├── app/App.tsx                 navegação entre seleção e batalha, erro de dados
├── features/                   Game Core (ver docs/features/)
│   ├── characters/  skills/  statuses/  battle/  teams/  bot/  gameData/
├── game/                       Phaser
│   ├── bridge.ts               GameBridge: React ↔ Phaser
│   ├── createGame.ts
│   ├── scenes/BattleScene.ts   campo, ritmo e cut-in
│   ├── objects/CharacterView.ts
│   └── rendering/              palette.ts (tokens visuais) e layout.ts (slots, escala e área segura)
├── ui/                         React
│   ├── screens/                TeamSelectScreen, BattleScreen
│   ├── components/             placas, menu de comando, ordem, registro...
│   ├── hooks/                  useBattleController.ts, useSafeArea.ts (mede o HUD para o campo)
│   └── styles.css              tokens visuais da interface
├── i18n/                       index.ts, content.ts e locales/ (en, pt-BR)
├── audio/                      sound.ts (música e efeitos) e uiSounds.ts (botões)
├── assets/                     characterArt.ts + characters/<id>/, soundFiles.ts + sounds/
└── shared/                     tipos de evento, constantes, Rng, arredondamento
scripts/                        generate-sounds.mjs (`npm run sounds`)
tests/                          Vitest: Game Core e traduções
docs/                           esta documentação
```

## Fluxo de uma rodada

1. `useBattleController` chama `BattleManager.startRound()`: Speed sorteado e bot planejado.
2. O jogador planeja pela interface (`planAction`, `clearAction`, `autoPlanPlayer`).
3. "Resolver rodada" chama `resolveNextTurn()` turno a turno. Para cada turno, a interface envia os eventos ao Phaser pela `GameBridge`, espera a animação terminar e só então acrescenta o turno ao registro.
4. Quando a rodada acaba, uma nova começa automaticamente, até o fim da batalha.

## Decisões

- **Núcleo independente:** nenhum arquivo em `src/features/` importa React ou Phaser. Isso permite testar todas as regras sem abrir o jogo.
- **Eventos em vez de chamadas visuais:** o núcleo descreve o que aconteceu (`damage`, `statusApplied`...). A cena decide como mostrar, então mudar uma animação nunca exige mudar testes de regra.
- **Textos fora do núcleo:** o núcleo entrega ids e códigos, e a interface e o campo os transformam em frases com `src/i18n/`. Veja [Idiomas e tradução](localization.md).
- **Aleatoriedade injetável (`Rng`):** testes usam sementes fixas.
- **Arte e som fora do núcleo:** `src/assets/` e `src/audio/` só são usados pela interface e pelo Phaser. Há um único player de áudio para os dois.

Veja também [Apresentação](presentation.md) e o [plano de arquitetura](poc-plan.md).
