# Dados do jogo

Personagens, habilidades e Status vêm de arquivos JSON. Na inicialização, todos são carregados, validados e convertidos em repositórios tipados (`GameContent`), que são injetados no núcleo. Se houver erro, o jogo não abre a batalha e a tela lista os problemas encontrados.

## Validações

**Gerais**
- Todo item tem um `id` único dentro do seu tipo.
- O Status `death` é obrigatório.
- Há pelo menos um personagem.

**Personagem**
- `name`, `class` (TANK, DAMAGE, SUPPORT ou HYBRID), `complexity` (Simple, Regular ou Complex) e `skills` não vazia.
- `stats.hp`, `stats.energy` e `stats.power` maiores que 0. HP e Energy inteiros.
- `stats.armor` entre 0 e 1. `stats.evasion` inteiro entre 0 e 99. `stats.speed` com `min ≤ max`.
- Exatamente uma BS e uma SS, todas existentes.
- Todo recurso usado pelas habilidades (ex.: `rage`) está declarado em `resources`.

**Habilidade**
- `name`, `category` (BS ou SS) e `targetType` válidos.
- `energyCost`, `energyGain` e `cooldown` inteiros ≥ 0. `useLimit`, se existir, ≥ 1.
- `executor` registrado e `parameters` presente.
- Cada efeito é de um tipo conhecido. `damage` tem `powerMultiplier`. `applyStatus` aponta para um Status existente. `undodgeable` e `requiresHit`, se existirem, são verdadeiro ou falso.
- Em um Ataque, um efeito que exige acerto vem depois de um efeito `damage` (veja [Esquiva nos efeitos](../skills/skills.md#esquiva-nos-efeitos)).

**Status**
- `name`, `polarity` e `stacking` válidos.
- Modificadores: `stat` em power, armor, speed ou evasion; `flag` em stun ou dead; ou `attacker`.

## Implementação

- [validateGameData.ts](../../../src/features/gameData/validateGameData.ts)
- [createGameContent.ts](../../../src/features/gameData/createGameContent.ts): carregamento e `GameDataError`.
- [App.tsx](../../../src/app/App.tsx): exibe os erros.

## Validado por

- [tests/damage-and-data.test.ts](../../../tests/damage-and-data.test.ts): "dados JSON".
- [tests/evasion.test.ts](../../../tests/evasion.test.ts): "Evasion: validação dos dados" e "Esquiva: validação das habilidades".
