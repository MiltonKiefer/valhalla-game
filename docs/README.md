# Documentação de Valhalla

Esta pasta descreve as regras, as mecânicas e a arquitetura **como estão implementadas no código**. Quando código e documento divergirem, o código é a verdade e o documento deve ser corrigido (veja [guidelines/documentation.md](guidelines/documentation.md)).

## Como está organizada

| Pasta | Conteúdo |
| --- | --- |
| [architecture/](architecture/) | Plano original e decisões consolidadas, visão das camadas, camada de apresentação e idiomas. |
| [guidelines/](guidelines/) | Convenções de código, como adicionar conteúdo, como manter esta documentação e fluxo de Git. |
| [game-rules/](game-rules/) | Regras transversais do combate: valem para todos os personagens e habilidades. |
| [features/](features/) | Um documento por pasta de `src/features/`, com o mesmo nome. |

## Índice

**Arquitetura**
- [Plano de arquitetura (POC e fase 2)](architecture/poc-plan.md)
- [Visão geral das camadas](architecture/overview.md)
- [Apresentação: interface, ritmo, arte e som](architecture/presentation.md)
- [Idiomas e tradução](architecture/localization.md)

**Guidelines**
- [Convenções de código](guidelines/code-conventions.md)
- [Como adicionar conteúdo](guidelines/adding-content.md): personagens, habilidades, Status, arte e [som](guidelines/adding-content.md#som)
- [Como manter a documentação](guidelines/documentation.md)
- [Git: fluxo, branches e commits](guidelines/git-workflow.md)
- [Simulação de balanceamento](guidelines/simulation.md): `npm run simulate`

**Regras do jogo**
- [Arredondamento](game-rules/rounding.md)
- [Ataques e Acertos](game-rules/attacks-and-hits.md)
- [Esquiva e Parry](game-rules/evasion.md)
- [Dano e Armor](game-rules/damage-and-armor.md)
- [Energy](game-rules/energy.md)
- [Speed e ordem de turno](game-rules/speed-and-turn-order.md)
- [Cooldowns](game-rules/cooldowns.md)
- [Duração de Status](game-rules/status-duration.md)
- [Alvos](game-rules/targeting.md)
- [Morte e fim da batalha](game-rules/death-and-victory.md)

**Features** (espelham `src/features/`)
- [characters](features/characters/characters.md): Sora, Kodiak, Alexandre, Jay, Jonathan Gold e Cass
- [skills](features/skills/skills.md)
- [statuses](features/statuses/statuses.md)
- [battle](features/battle/battle.md)
- [teams](features/teams/teams.md)
- [bot](features/bot/bot.md)
- [gameData](features/gameData/game-data.md)

## Como validar uma regra

Todo documento de regra segue o mesmo formato:

- **Regra:** o que o jogo faz, em uma ou duas frases.
- **Exemplos:** casos numéricos com os valores atuais do jogo.
- **Decisão:** por que é assim.
- **Implementação:** onde a regra está no código.
- **Validado por:** os testes automatizados que garantem a regra.
- **Pontos em aberto:** só quando existe algo ainda não decidido.

Para validar: leia a regra, confira um exemplo com os números do jogo e rode `npm test`. Se o teste listado em "Validado por" passa, a regra está valendo.
