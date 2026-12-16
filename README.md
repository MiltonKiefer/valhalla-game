# Valhalla

RPG tático 2D por turnos, com combate 3 contra 3 contra um bot. Stack: TypeScript, React, Phaser, Vite, Vitest, i18next e dados em JSON. O jogo é em inglês e tem tradução para português.

## Como rodar

```bash
npm install
npm run dev        # jogo em http://localhost:3000
npm test           # testes do Game Core e das traduções (sem interface)
npm run typecheck  # checagem de tipos
npm run build      # typecheck + build de produção
npm run sounds     # recria as músicas e os efeitos sintetizados
```

## Arquitetura

```
React (menus, HUD, comandos) → Game Core ← JSON
                                  ↓ eventos / snapshots
                        Phaser (campo, sprites, animações)
```

- `src/features/*`: regras e dados por funcionalidade (characters, skills, statuses, battle, teams, bot, gameData). **Não importam React nem Phaser.**
- `src/game/`: Phaser. A cena só desenha o estado e reproduz eventos; a comunicação com o React passa pela `GameBridge`.
- `src/ui/`: telas e componentes React; `useBattleController` conecta o `BattleManager` à interface.
- `src/audio/`: player de música e efeitos, usado pelo React e pelo Phaser.
- `src/assets/`: arte dos personagens e sons, encontrados por convenção de arquivo.
- `src/i18n/`: textos em inglês e português, usados pelo React e pelo Phaser.
- `tests/`: Vitest. A aleatoriedade é injetável (`Rng`), então os testes são determinísticos.

## Documentação

Regras, mecânicas e decisões ficam em [docs/](docs/README.md) e refletem o que está implementado:

- [Regras do jogo](docs/README.md#índice): arredondamento, dano e Armor, Esquiva e Parry, Energy, Speed, cooldowns, Status, alvos, morte.
- [Personagens](docs/features/characters/characters.md): elenco, atributos e habilidades.
- [Como adicionar conteúdo](docs/guidelines/adding-content.md): personagens, habilidades, Status, arte e som.
- [Apresentação](docs/architecture/presentation.md): interface, ritmo da batalha, arte e som.
- [Idiomas](docs/architecture/localization.md): inglês, português e como traduzir.
- [Git](docs/guidelines/git-workflow.md): branches `main` e `dev`, e commits no padrão `tipo(módulo): descrição`.
- [Plano de arquitetura](docs/architecture/poc-plan.md): intenção original e decisões da fase 2.

Regras de trabalho e fluxos comuns (adicionar conteúdo, corrigir bugs, mudar regras): [CLAUDE.md](CLAUDE.md).
