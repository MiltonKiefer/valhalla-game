# Convenções de código

- **Código em inglês:** classes, funções, variáveis, arquivos, ids de JSON, Status e tipos de alvo (`Character`, `SingleEnemy`, `armor-boost`). Comentários, textos da interface e documentação ficam em português.
- **Feature-first:** cada pasta de `src/features/` reúne domínio (`domain/`), dados (`data/`) e um `index.ts` público. Importe de outra feature pelo `index.ts` dela (`@/features/skills`), não pelos arquivos internos.
- **Núcleo sem interface:** `src/features/` nunca importa React, Phaser, `src/ui/`, `src/game/`, `src/audio/` ou `src/assets/`.
- **Lógica em TypeScript, números em JSON:** valores de balanceamento ficam nos JSONs. Código novo só quando surge um comportamento novo.
- **Composição antes de herança:** habilidades combinam efeitos genéricos e personagens combinam atributos, habilidades e Status. Um executor próprio só entra quando uma regra não cabe nos efeitos existentes.
- **`shared/` só para o que é de fato compartilhado:** tipos de evento, constantes, `Rng` e arredondamento.
- **Alias `@/`** aponta para `src/`.
- **Som só pelo player:** use `playSound` e `playMusic` de `src/audio/sound.ts`, nunca `new Audio()` nem o áudio do Phaser (desligado), para os botões de som valerem em todo lugar. Nomes dos arquivos em [adding-content.md](adding-content.md#som).
- **Aleatoriedade sempre por `Rng`:** nunca use `Math.random()` dentro do núcleo. Assim os testes podem usar sementes fixas.
- **Toda regra nova tem teste** em `tests/` e documento em `docs/` (veja [documentation.md](documentation.md)).
- **Branches e commits:** siga o [fluxo de Git](git-workflow.md).

## Comandos

```bash
npm run dev        # jogo em http://localhost:5173
npm test           # testes do Game Core
npm run typecheck  # checagem de tipos
npm run build      # typecheck + build de produção
npm run sounds     # recria as músicas e os efeitos sintetizados
```
