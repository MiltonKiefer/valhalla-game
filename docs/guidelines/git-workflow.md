# Git: fluxo, branches e commits

Como o código vai do desenvolvimento à produção. Hoje o projeto tem uma única pessoa desenvolvendo.

**Commits são feitos somente pelo autor do projeto**, que aproveita o momento para revisar a implementação. Assistentes de IA não fazem commit, push nem merge (veja [CLAUDE.md](../../CLAUDE.md)).

## Branches

| Branch     | Papel                                     | Nasce de | Volta para |
| ---------- | ----------------------------------------- | -------- | ---------- |
| `main`     | Produção: só o que está pronto e testado  | —        | —          |
| `dev`      | Desenvolvimento: onde o jogo é construído | `main`   | `main`     |
| `feat/...` | Uma funcionalidade ou conteúdo novo       | `dev`    | `dev`      |
| `fix/...`  | Uma correção específica                   | `dev`    | `dev`      |

Mudanças pequenas e avulsas (documentação, organização, ajuste de balanceamento) podem ir direto na `dev`. Nada é commitado direto na `main`.

### Nome das branches

`<tipo>/<módulo>-<descrição-curta>`, em minúsculas, com hífens e sem acentos. O tipo é `feat` ou `fix`, e o módulo é um da [lista abaixo](#módulos).

```
feat/character-novo-guerreiro
feat/audio-sons-de-ambiente
fix/battle-ordem-dos-turnos
```

## Fluxo

Uma mudança específica:

```bash
git switch dev
git pull
git checkout -b fix/battle-ordem-dos-turnos
# ...implementar, revisar e commitar...
git switch dev
git merge --no-ff fix/battle-ordem-dos-turnos
git push
git branch -d fix/battle-ordem-dos-turnos
```

Publicar em produção, quando a `dev` estiver estável:

```bash
git switch main
git pull
git merge --no-ff dev
git push
git switch dev
```

- Antes de levar para a `dev` ou para a `main`, `npm test`, `npm run typecheck` e `npm run build` precisam passar, e a mudança visual ou de som precisa ter sido conferida no jogo.
- O `--no-ff` mantém no histórico o agrupamento de cada branch. O commit de merge usa a mensagem padrão do Git.
- **Correção urgente em produção:** crie a branch `fix/...` a partir da `main`, faça o merge na `main` e depois na `dev`, para a correção não se perder.

## Commits

Seguem o [Conventional Commits](https://www.conventionalcommits.org/pt-br/):

```
tipo(módulo): descrição
```

```
feat(character): adiciona personagem novo
fix(battle): conserta erro na ordem dos personagens
docs(git): explica o fluxo de branches
```

- Descrição em português, em minúsculas, curta e sem ponto final. De preferência começando com um verbo no presente ("adiciona", "conserta").
- Um commit trata de um assunto. O teste e o documento de uma mudança entram no mesmo commit que ela.
- Se precisar explicar o motivo, escreva no corpo do commit, depois de uma linha em branco.

### Tipos

| Tipo       | Quando usar                                         |
| ---------- | --------------------------------------------------- |
| `feat`     | Funcionalidade ou conteúdo novo                     |
| `fix`      | Correção de erro                                    |
| `docs`     | Só documentação                                     |
| `refactor` | Reorganiza o código sem mudar o comportamento       |
| `test`     | Só testes                                           |
| `style`    | Só formatação do código                             |
| `perf`     | Melhora de desempenho                               |
| `chore`    | Manutenção: configuração, dependências, organização |

Mudança de aparência do jogo é `feat` ou `fix` no módulo `ui` ou `field`, e não `style`.

### Módulos

| Módulo      | Abrange                                                                             |
| ----------- | ----------------------------------------------------------------------------------- |
| `character` | Personagens: `src/features/characters/`                                             |
| `skill`     | Habilidades e efeitos: `src/features/skills/`                                       |
| `status`    | Status: `src/features/statuses/`                                                    |
| `battle`    | Fluxo da batalha: `src/features/battle/`                                            |
| `team`      | Equipes: `src/features/teams/`                                                      |
| `bot`       | Bot inimigo: `src/features/bot/`                                                    |
| `simulation`| Scripts de Simulação: `src/scripts/simulate.ts`                                     |                                        
| `data`      | Carga e validação dos JSONs: `src/features/gameData/`                               |
| `ui`        | Telas e HUD em React: `src/ui/`, `src/app/`                                         |
| `field`     | Campo e animações em Phaser: `src/game/`                                            |
| `audio`     | Música e efeitos: `src/audio/`, `src/assets/sounds/`, `scripts/generate-sounds.mjs` |
| `art`       | Imagens: `src/assets/characters/`                                                   |
| `git`       | Fluxo de versionamento                                                              |
| `valhalla`  | O projeto como um todo ou várias áreas de uma vez                                   |

Um personagem novo com habilidades, arte e sons é um assunto só: use `character`.
