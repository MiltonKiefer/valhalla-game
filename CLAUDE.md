# CLAUDE.md

Guia para trabalhar neste repositório: regras do projeto, onde procurar e os fluxos mais comuns.

## O projeto

**Valhalla** é um RPG tático 2D por turnos, com combate 3 contra 3 contra um bot. A stack é TypeScript, React (telas e HUD), Phaser (campo de batalha), Vite e Vitest. Personagens, habilidades e Status são dados em JSON.

**O jogo tem som:** música de fundo na seleção e na batalha e efeitos nos menus, na escolha de personagens e no combate. Os arquivos são encontrados pelo nome (`music-battle`, `hit-<habilidade>`...), gerados por script ou adicionados de fora. Leve isso em conta em qualquer tela, botão, evento, personagem ou habilidade nova.

**O jogo tem dois idiomas:** inglês (padrão) e português, com i18next em `src/i18n/`. A troca fica só fora do combate. Todo texto novo da interface, do campo ou do conteúdo precisa existir nos dois (`docs/architecture/localization.md`).

```bash
npm run dev        # jogo em http://localhost:3000
npm test           # testes (Vitest): Game Core e traduções
npm run typecheck  # checagem de tipos
npm run build      # typecheck + build de produção
npm run sounds     # recria as músicas e os efeitos sintetizados
npm run simulate   # simula batalhas entre bots (docs/guidelines/simulation.md)
```

## Regras inegociáveis

**VOCÊ NÃO COMMITA.** Nunca faça `git commit`, `push`, `merge`, `rebase` nem abra pull request. Os commits são do autor do projeto, que os usa para revisar a implementação. Ao terminar, deixe as mudanças no diretório de trabalho e, se ajudar, sugira o nome da branch e a mensagem de commit no padrão de `docs/guidelines/git-workflow.md`. Um pedido explícito do autor para uma ação específica vale só para ela.

1. **O Game Core é independente.** Nada em `src/features/` importa React, Phaser, `src/ui/`, `src/game/`, `src/audio/`, `src/assets/` ou `src/i18n/`. Toda regra de combate vive no Core; React e Phaser só mostram o estado e enviam comandos.
2. **Código em inglês, documentação em português.** Nomes, arquivos, ids de JSON, Status e tipos de alvo ficam em inglês. Comentários e `docs/` ficam em português. Nenhum texto do jogo é escrito direto no componente ou na cena: ele vem de `t()`, e os JSONs do jogo são escritos em inglês.
3. **Números de balanceamento ficam no JSON.** Ajustar HP, Power, custo ou multiplicador é editar dados, não código. Código novo só entra para um comportamento novo.
4. **Dano, cura, HP e Energy são inteiros.** Use `roundGameValue` (`src/shared/utils/rounding.ts`). Não arredonde de outro jeito.
5. **Armor é sempre somada em pontos percentuais.** A penetração não deixa a Armor negativa (`effectiveArmor`).
6. **Aleatoriedade só pelo `Rng` injetado.** Nunca use `Math.random()` no Core.
7. **Toda mudança de regra vem com teste e documento.** Teste em `tests/`, documento em `docs/`. Os documentos descrevem o que o código faz hoje; se divergirem, corrija o documento junto com o código.
8. **Não quebre o contrato de eventos sem atualizar quem consome.** Os `BattleEvent` são lidos pelo registro (`src/ui/format.ts`) e pela cena (`src/game/scenes/BattleScene.ts`).
9. **Comentários curtos e diretos, de no máximo 2 a 3 linhas.** Só passe disso quando um módulo do código precisar mesmo de uma explicação melhor.

## Onde olhar

### Na documentação (`docs/`)

| Preciso de... | Arquivo |
| --- | --- |
| Visão geral e índice | `docs/README.md` |
| Uma regra de combate (dano, Esquiva, Energy, turnos, cooldown, Status, alvos, morte) | `docs/game-rules/<regra>.md` |
| O que é Ataque e Acerto, e em qual nível cada mecânica age | `docs/game-rules/attacks-and-hits.md` |
| Como funciona uma feature | `docs/features/<pasta>/`, com o mesmo nome de `src/features/<pasta>` |
| Atributos e habilidades de um personagem | `docs/features/characters/<id>.md` e as tabelas de `characters.md` |
| Camadas, pastas e fluxo de dados | `docs/architecture/overview.md` |
| Interface, ritmo da batalha (`BEAT`), arte, o que toca quando, tokens visuais | `docs/architecture/presentation.md` |
| Nomes dos sons, geração por script, áudio externo | `docs/guidelines/adding-content.md` (seção Som) |
| Idiomas, tradução, regras de escrita e glossário | `docs/architecture/localization.md` |
| Por que algo foi decidido; escopo | `docs/architecture/poc-plan.md` (seções 13 e 14) |
| Convenções, como adicionar conteúdo, como documentar | `docs/guidelines/` |
| Branches, fluxo de Git e padrão de commit | `docs/guidelines/git-workflow.md` |

### No código

| Assunto | Onde |
| --- | --- |
| Fluxo da batalha: rodada, planejamento, turno, vitória | `src/features/battle/domain/Battle.ts` (`startRound`, `planAction`, `runTurn`) |
| Fachada usada pela interface | `src/features/battle/domain/BattleManager.ts` |
| Ordem de Speed | `src/features/battle/domain/TurnManager.ts` |
| Personagem: estado, HP, Energy, cooldowns | `src/features/characters/domain/Character.ts` |
| Fórmula de dano e Armor | `src/features/characters/domain/damage.ts` |
| Esquiva: sorteio por Acerto, limites e recompensa do Parry | `src/features/characters/domain/evasion.ts` (`rollHit`) |
| Executar uma habilidade (custo, efeitos, ganho) | `src/features/skills/domain/SkillExecutor.ts` |
| Energy por foco (a partir do 2º Ataque que fere o alvo na rodada, com teto) | `src/features/battle/domain/FocusTracker.ts` e `Battle.executePlanned` |
| Efeitos (dano, cura, Status, Energy, recursos) | `src/features/skills/domain/effects.ts` |
| Disponibilidade de habilidade e se ela é um Ataque | `src/features/skills/domain/Skill.ts` (`canUse`, `isAttack`) |
| Alvos | `src/features/skills/domain/targeting.ts` |
| Status: aplicar, expirar, morte | `src/features/statuses/domain/StatusManager.ts` |
| Bot | `src/features/bot/domain/BotPlayer.ts` |
| Validação dos JSONs | `src/features/gameData/validateGameData.ts` |
| Dados | `src/features/{characters,skills,statuses}/data/**/*.json` |
| Eventos de batalha | `src/shared/types/BattleEvent.ts` |
| Ponte React ↔ Phaser | `src/game/bridge.ts` e `src/ui/hooks/useBattleController.ts` |
| Campo, animações e ritmo | `src/game/scenes/BattleScene.ts` e `src/game/objects/CharacterView.ts` |
| Telas e HUD | `src/ui/screens/` e `src/ui/components/` |
| Estilos e tokens visuais | `src/ui/styles.css` e `src/game/rendering/palette.ts` (manter iguais) |
| Textos e traduções | `src/i18n/locales/{en,pt-BR}.json`, `src/i18n/index.ts` e `content.ts` |
| Arte dos personagens | `src/assets/characterArt.ts` e `src/assets/characters/<id>/` |
| Player de música e efeitos; som dos botões | `src/audio/sound.ts` e `src/audio/uiSounds.ts` |
| Arquivos de som e síntese | `src/assets/soundFiles.ts`, `src/assets/sounds/` e `scripts/generate-sounds.mjs` |
| Testes e utilitários de teste | `tests/` e `tests/helpers.ts` (`makeBattle`, `playRound`, `fixture`, `contentWith`, `rollsRng`). Os helpers zeram a Evasion dos personagens reais, salvo com `keepEvasion` |

## Fluxos comuns

### Adicionar um personagem
1. Crie as duas habilidades em `src/features/skills/data/skills/` (uma BS, uma SS).
2. Crie `src/features/characters/data/characters/<id>.json`. `hp` e `energy` são inteiros, `armor` é uma fração (`0.12` = 12%) e `evasion` é obrigatória, inteira, de 0 a 99 (`12` = 12%). Defina `sortOrder` e declare em `resources` qualquer recurso próprio.
3. Se precisar de um Status novo, crie-o em `src/features/statuses/data/statuses/`.
4. Rode `npm test`. O teste de dados JSON espera a lista oficial de personagens em `tests/damage-and-data.test.ts`; atualize-a.
5. Adicione um teste do comportamento das habilidades em `tests/characters-bot-simulation.test.ts`.
6. Documente em `docs/features/characters/<id>.md`, seguindo um personagem existente, e atualize as tabelas de `characters.md`.
7. Opcional: arte em `src/assets/characters/<id>/portrait.png` e `battle.png`.
8. Opcional: sons `select-<id>`, `skill-<habilidade>` e `hit-<habilidade>` (sem eles, tocam os genéricos).
9. Escreva os textos dos JSONs em inglês e as descrições em português em `src/i18n/locales/pt-BR.json` (`content`). Recurso próprio novo pede um nome em `resource`, nos dois idiomas.

### Adicionar uma habilidade com comportamento novo
1. Tente primeiro compor com os efeitos existentes (`damage`, `heal`, `applyStatus`, `modifyEnergy`, `gainResource`, `consumeResource`).
2. Se faltar um parâmetro genérico (algo que outras habilidades também usariam), adicione-o ao efeito em `effects.ts` e à validação em `validateGameData.ts`.
3. Se a regra for realmente única, registre um executor com `registerSkillExecutor` em `SkillExecutor.ts`.
4. Se a habilidade emitir algo novo para a tela, crie o evento em `BattleEvent.ts` e trate-o em `format.ts` e `BattleScene.ts` (com o som dele e os textos em `en.json` e `pt-BR.json`).
5. Escreva o teste, traduza a descrição no `pt-BR.json` e documente em `docs/features/skills/skills.md` e no personagem.
6. Opcional: sons `skill-<habilidade>` e `hit-<habilidade>`.

### Adicionar ou trocar um som
Detalhes em `docs/guidelines/adding-content.md` (seção Som).
1. **Arquivo externo:** salve em `src/assets/sounds/<nome>.(mp3|ogg|wav)`. Ele vence o gerado e não pede mudança de código. Registre origem e licença no README da pasta.
2. **Sintetizado:** edite o catálogo (`SOUNDS` ou `MUSIC`) em `scripts/generate-sounds.mjs` e rode `npm run sounds`. Nunca edite `src/assets/sounds/generated/` à mão.
3. **Momento novo:** `data-sfx` no botão ou `playSound`/`playMusic` na interface ou na cena. Nunca no Core, e sempre pelo player (o áudio do Phaser está desligado).
4. Atualize as tabelas de som em `docs/architecture/presentation.md` e ouça no jogo.

### Mudar ou criar uma regra de jogo
1. Leia o documento da regra em `docs/game-rules/` e o teste listado em "Validado por".
2. Escreva ou ajuste o teste primeiro, com os números esperados.
3. Altere o Core e rode `npm test` e `npm run typecheck`.
4. Atualize o documento da regra e **todos os exemplos numéricos afetados**, inclusive nos arquivos de personagem.
5. Registre a decisão em `docs/architecture/poc-plan.md` (seção 13 para a regra, seção 14 para a mudança).

### Corrigir um bug
1. Descubra a camada: o número está errado (Core), a tela mostra errado (`src/ui/`) ou a animação está errada (`src/game/`)?
2. Bug de regra: reproduza com um teste em `tests/`, usando `makeBattle` e `playRound` com semente fixa, e veja-o falhar antes de corrigir.
3. Compare com o documento da regra. Se o código estiver certo e o documento errado, corrija o documento. Se a regra em si for discutível, pergunte antes de mudá-la.
4. Corrija, rode `npm test`, `npm run typecheck` e, para bugs visuais, verifique no jogo com `npm run dev`.

### Mudar a interface ou as animações
- O Core não muda. Os testes de regra não devem precisar de alteração; se precisarem, a mudança está na camada errada.
- Texto novo entra em `en.json` e `pt-BR.json` e é lido com `t()`; confira se cabe nos dois idiomas.
- Botões novos já têm som; use `data-sfx` se o som certo for outro (voltar, cancelar...). Tela ou animação nova pode pedir música ou efeito.
- Tempos de animação: `BEAT` em `BattleScene.ts`. Tudo respeita 1x/2x (`timing.ms`) e "reduzir movimento".
- Cores e fontes: mantenha `styles.css` e `palette.ts` em sincronia.
- Verifique no navegador e atualize `docs/architecture/presentation.md`.

### Ajustar balanceamento
1. Edite o JSON. Se o número aparece na descrição, atualize o texto em inglês no JSON e o português no `pt-BR.json`.
2. Rode `npm test`; testes com números exatos podem precisar de novos valores esperados.
3. Recalcule os exemplos e as tabelas em `docs/features/characters/`.

## Git

- Branches: `main` (produção), `dev` (desenvolvimento), `feat/<módulo>-<descrição>` e `fix/<módulo>-<descrição>` saindo da `dev`.
- Commits: Conventional Commits em português, `tipo(módulo): descrição`. Ex.: `fix(battle): conserta erro na ordem dos personagens`.
- Tipos, módulos e passo a passo: `docs/guidelines/git-workflow.md`.
- Quem commita é o autor, não você.

## Definição de pronto

- [ ] `npm test` e `npm run typecheck` passam (`npm run build` para mudanças de interface).
- [ ] Regra nova ou alterada tem teste.
- [ ] `docs/` reflete o código: regra, exemplos numéricos, "Implementação" e "Validado por".
- [ ] Nenhum import de React ou Phaser entrou em `src/features/`.
- [ ] Texto novo existe em inglês e em português.
- [ ] Mudança visual ou de som verificada no jogo.
