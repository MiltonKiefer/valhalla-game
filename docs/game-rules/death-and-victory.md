# Morte e fim da batalha

**Regra:** um personagem morre quando o HP chega a 0. Nesse momento:

1. Todos os seus Status são removidos e ele recebe apenas `Death`.
2. Todas as ações que ele ainda tinha planejadas na rodada são canceladas.
3. Ele não age mais, não entra na ordem das próximas rodadas e deixa de ser alvo válido.

A batalha termina quando uma equipe não tem mais personagens vivos. A verificação acontece ao fim de cada turno: a rodada é interrompida na hora, mesmo que ainda haja personagens para agir.

## Exemplos

- Alexandre tem ação planejada, mas morre para o Jay, que age antes: a ação do Alexandre é cancelada e o registro mostra "A ação de Alexandre foi cancelada: ele foi derrotado."
- Os Status que um personagem morto aplicou em outros continuam ativos e expiram uma vez por rodada (veja [Duração de Status](status-duration.md)).
- Na tela, o personagem morto vira um marco de pedra.

## Decisão

Regra do plano original. Remover os Status do morto evita efeitos que continuariam agindo sobre um personagem fora de jogo. Cancelar as ações dele evita que alguém aja depois de morrer.

## Implementação

- [`StatusManager.markDead`](../../src/features/statuses/domain/StatusManager.ts)
- [`applyDamage`](../../src/features/skills/domain/effects.ts): detecta a morte no Acerto que zera o HP.
- [`Battle.cancelActionsOfDead` e `checkVictory`](../../src/features/battle/domain/Battle.ts)
- [`Team.isDefeated`](../../src/features/teams/domain/Team.ts)

## Validado por

- [tests/status-death-targets.test.ts](../../tests/status-death-targets.test.ts): "morte" e "fim da batalha".
- [tests/characters-bot-simulation.test.ts](../../tests/characters-bot-simulation.test.ts): "batalha completa" (40 batalhas simuladas sempre terminam).
