# Como adicionar conteúdo

Nada aqui exige mexer na lógica de combate. Os JSONs são validados ao abrir o jogo; se algo estiver errado, a tela lista o problema (regras em [gameData](../features/gameData/game-data.md)).

## Personagem

Crie `src/features/characters/data/characters/<id>.json`:

```json
{
  "id": "novo",
  "name": "Novo",
  "description": "Text shown on the selection screen.",
  "class": "DAMAGE",
  "complexity": "Simple",
  "sortOrder": 7,
  "stats": { "hp": 90, "energy": 8, "power": 15, "armor": 0.1, "evasion": 8, "speed": { "min": 7, "max": 9.5 } },
  "skills": ["novo-basic", "novo-special"]
}
```

- `armor` é fração (`0.1` = 10%). `hp` e `energy` são inteiros.
- `evasion` é obrigatória, inteira, de 0 a 99 (`8` = 8%). Veja [Esquiva e Parry](../game-rules/evasion.md).
- `speed` segue a escala do elenco atual, de 4,0 a 11,5.
- `sortOrder` define a posição na tela de seleção.
- Recursos próprios: `"resources": { "rage": { "max": 6 } }`.
- Documente em `docs/features/characters/<id>.md` e acrescente uma linha nas tabelas de [characters.md](../features/characters/characters.md).

## Habilidade

Crie `src/features/skills/data/skills/<id>.json` com `category` (BS ou SS), `targetType`, `energyCost`, `energyGain`, `cooldown`, `useLimit` (opcional) e um executor:

```json
{ "executor": "damage", "parameters": { "powerMultiplier": 0.9, "hits": 1 } }
```

```json
{ "executor": "effects", "parameters": { "effects": [
  { "type": "damage", "powerMultiplier": 1.0 },
  { "type": "applyStatus", "statusId": "armor-boost", "duration": 2, "intensity": 0.12, "on": "self" }
] } }
```

Efeitos disponíveis e parâmetros: [skills](../features/skills/skills.md). Em um Ataque, escreva o `damage` antes dos efeitos que dependem de acertar o golpe; `undodgeable` e `requiresHit` abrem exceções à Esquiva. Para um comportamento que os efeitos não cobrem, registre um executor com `registerSkillExecutor` em `SkillExecutor.ts` e documente a regra.

## Status

Crie `src/features/statuses/data/statuses/<id>.json` com `polarity`, `stacking` e `modifiers` (`stat`, `flag` ou `attacker`). Veja [statuses](../features/statuses/statuses.md).

## Textos e tradução

Nomes e descrições nos JSONs são escritos em **inglês**. A descrição em português de cada personagem, habilidade e Status novo entra em `src/i18n/locales/pt-BR.json`, pelo mesmo id:

```json
"content": { "skills": { "novo-basic": { "description": "Texto em português." } } }
```

- Use os mesmos números do texto em inglês; `npm test` compara os dois e acusa tradução faltando.
- Um recurso próprio novo pede o nome em `resource.<id>`, no `en.json` e no `pt-BR.json`.
- Regras de escrita e glossário: [Idiomas e tradução](../architecture/localization.md).

## Arte

Salve `portrait.png` e `battle.png` em `src/assets/characters/<id>/`. Formatos e tamanhos em [Apresentação](../architecture/presentation.md#arte-dos-personagens).

## Som

O jogo tem música e efeitos. O que toca em cada momento está em [Apresentação](../architecture/presentation.md#som); aqui está como criar e adicionar sons.

Cada som é um arquivo, e o **nome do arquivo** (sem extensão) é o que o código pede. Há duas origens:

| Pasta | Origem | Prioridade |
| --- | --- | --- |
| `src/assets/sounds/` | Arquivo externo (gravado, baixado, composto) | Vence |
| `src/assets/sounds/generated/` | Sintetizado por `npm run sounds` | Usado se não houver externo |

### Nomes

Minúsculas com hífen, em inglês, no formato `<grupo>-<id>`. O `<id>` é o mesmo do JSON.

| Padrão | Quando toca | Se não existir |
| --- | --- | --- |
| `music-<tela>` | Música de fundo (`music-select`, `music-battle`) | Silêncio |
| `ui-<ação>` | Menus e botões | Silêncio |
| `select-<personagem>` | Escolher o personagem | `select-add` |
| `skill-<habilidade>` | Execução da habilidade | `skill-bs` ou `skill-ss` |
| `hit-<habilidade>` | Cada Acerto que causa dano | `hit` |
| `status-<status>` | Status aplicado | `status` |

Nomes sem grupo são momentos fixos: `battle-start`, `cutin`, `heal`, `energy-drain`, `energy-gain`, `skip`, `death`, `victory` e `defeat`. Completam a lista `select-remove` e `status-expired`.

Atenção ao id: o personagem é `jonathan-gold` (`select-jonathan-gold`), mas as habilidades são `jonathan-basic` e `jonathan-special` (`hit-jonathan-basic`). Um nome errado não gera erro: o jogo usa o genérico ou fica em silêncio.

Personagem, habilidade ou Status novo já funciona com os genéricos. Um som próprio, com o nome certo, passa a valer sem mudar código.

### Adicionar um som externo (sem script)

1. Salve o arquivo em `src/assets/sounds/` (**fora** de `generated/`) com o nome do som: `hit-kodiak-basic.mp3`.
2. Pronto. Não é preciso mudar código, JSON nem o script; o Vite recarrega a página.
3. Teste no jogo com `npm run dev`.

- Formatos: `.mp3`, `.ogg` ou `.wav`, com a extensão em minúsculas.
- Um arquivo por nome: não deixe `hit.mp3` e `hit.ogg` juntos.
- Efeitos: curtos e sem silêncio no começo, para casar com a animação.
- Músicas: precisam emendar do fim para o começo. Prefira `.ogg` ou `.wav`, porque o `.mp3` costuma deixar uma pequena pausa no loop.
- O volume do arquivo conta: o player só aplica um volume geral por canal (música e efeitos). Ajuste o arquivo se ele destoar dos outros.
- Use apenas áudio que você tenha licença para distribuir, e registre a origem e a licença em [assets/sounds/README.md](../../src/assets/sounds/README.md).

Para voltar ao som gerado, apague o arquivo externo.

### Gerar um som por script

[generate-sounds.mjs](../../scripts/generate-sounds.mjs) sintetiza todos os sons com Node, sem dependências. A saída é WAV mono, 22050 Hz, 16 bits.

| Seção do script | Conteúdo |
| --- | --- |
| síntese | `tone` (oscilador), `noise` (ruído filtrado), `notes` (arpejo), `mix` e `toWav` |
| ingredientes | Blocos reutilizáveis: `swoosh`, `thud`, `clang`, `gunshot`, `zap`, `growl` |
| catálogo (`SOUNDS`) | Efeitos: `nome: [pico, camadas]` |
| músicas (`MUSIC`) | Trilhas em loop: `nome: [pico, { seconds, layers }]`, montadas por `selectTheme` e `battleTheme` |
| saída | Apaga os `.wav` de `generated/` e grava tudo de novo |

Um efeito é uma lista de camadas tocadas juntas:

```js
'hit-novo-basic': [0.7, [thud(), noise({ dur: 0.08, freq: 2500 }), ...clang(660)]],
```

- `dur` e `at` (atraso) são em segundos; `freq` e `to` (frequência inicial e final) em Hz.
- `tone` aceita `wave` (`sine`, `square`, `saw`, `triangle`), `vol`, `attack`, `release`, `curve` (quanto maior, mais rápido some) e `vibrato`.
- `noise` aceita `filter` (`low`, `band`, `high`), `q`, `vol`, `attack`, `curve` e `crackle` (estalos elétricos).
- `clang`, `gunshot` e `zap` devolvem várias camadas: use `...`.
- O **pico** define o volume relativo. Referências: passar o mouse 0,18; menus 0,35 a 0,6; golpes 0,65 a 0,95; músicas 0,55 a 0,6.

Passos:

1. Acrescente a entrada em `SOUNDS` (ou em `MUSIC`).
2. Rode `npm run sounds`.
3. Ouça no jogo e ajuste.
4. Versione juntos o script e os arquivos de `generated/`: o build usa os arquivos, não roda o script.

Não edite arquivos de `generated/` à mão nem guarde nada lá, porque a pasta é reescrita. O ruído vem de uma sequência fixa, então a saída é sempre igual para o mesmo script; inserir um som com ruído pode mudar os bytes dos que vêm depois, o que é esperado.

### Um momento novo no jogo

Só quando nenhum nome existente cobre o caso é preciso mudar código:

| Onde toca | Como |
| --- | --- |
| Botão com som diferente do clique comum | Atributo `data-sfx="<nome>"` (`"none"` silencia) |
| Resultado de uma ação na interface | `playSound('<nome>')` |
| Evento de batalha | ``playSound([`hit-${skillId}`, 'hit'])`` em [BattleScene.ts](../../src/game/scenes/BattleScene.ts): o primeiro que existir |
| Música de uma tela nova | `playMusic('music-<tela>')` em [App.tsx](../../src/app/App.tsx) |

Botões comuns já têm som sem fazer nada. Depois, crie o arquivo e atualize as tabelas de [Apresentação](../architecture/presentation.md#som). Nada em `src/features/` toca som.
