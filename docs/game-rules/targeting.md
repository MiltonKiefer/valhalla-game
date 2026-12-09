# Alvos

**Regra:** cada habilidade define um tipo de alvo. Habilidades de alvo individual exigem que o jogador escolha um alvo entre os válidos. As demais são resolvidas automaticamente. Só personagens vivos são alvos válidos.

| Tipo | Alvos | Escolha manual |
| --- | --- | --- |
| `SingleEnemy` | Um inimigo vivo | Sim |
| `SingleAlly` | Um aliado vivo (inclui o próprio usuário) | Sim |
| `AllEnemies` | Todos os inimigos vivos | Não |
| `AllAllies` | Todos os aliados vivos, incluindo o usuário | Não |
| `Self` | O próprio usuário | Não |

## Validação na execução

O alvo é verificado de novo quando a ação é executada. Se o alvo individual escolhido morreu antes, a ação é **cancelada**, sem redirecionamento para outro alvo. Nesse caso, a habilidade não é usada: não há custo pago nem cooldown iniciado.

Na interface, o alvo pode ser escolhido nos botões do menu de comando ou clicando no personagem destacado em campo.

## Exemplos

- Hunter's Mark (Cass) e todas as BS atuais são `SingleEnemy`.
- Thunder Strike (Jay) e Godslayer (Jonathan Gold) são `AllEnemies`.
- Squire of Solamnia (Sora) é `AllAllies`.
- Stone Resistance (Kodiak) é `Self`.

## Decisão

Os quatro tipos vêm do plano original. `Self` foi adicionado na implementação, porque Stone Resistance afeta só o Kodiak e não é uma escolha do jogador. Cancelar em vez de redirecionar mantém a regra simples e previsível nesta fase.

## Pontos em aberto

- Nenhuma habilidade atual usa `SingleAlly` ainda. O tipo existe, é testado com dados de teste e será usado por habilidades futuras.

## Implementação

- [`getValidTargets` e `resolveTargets`](../../src/features/skills/domain/targeting.ts)
- [`Battle.planAction` e `executePlanned`](../../src/features/battle/domain/Battle.ts)

## Validado por

- [tests/status-death-targets.test.ts](../../tests/status-death-targets.test.ts): "alvos", "cancela a ação quando o alvo individual morreu" e "personagens mortos não são alvos válidos".
- [tests/combat-core.test.ts](../../tests/combat-core.test.ts): "exige alvo para habilidades individuais e valida o lado do alvo".
