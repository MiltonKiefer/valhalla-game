# Equipes

**Regra:** cada equipe tem exatamente 3 personagens, todos diferentes entre si. A ordem de escolha define a posição em campo (slot 1, 2 e 3). Uma equipe é derrotada quando não tem mais personagens vivos.

## Detalhes

- O jogador escolhe os 3 na tela de seleção. Clicar de novo remove o personagem, e as posições seguintes andam uma casa.
- O bot sorteia 3 personagens distintos entre os 6. A equipe inimiga **pode repetir personagens do jogador** (ex.: Cass contra Cass). Cada lado tem sua própria instância.
- Em campo, o slot 1 fica na frente em cima, o slot 2 atrás no meio e o slot 3 na frente embaixo, espelhados para o inimigo. A posição é só visual: não altera regras.

## Implementação

- [Team.ts](../../../src/features/teams/domain/Team.ts): `createTeam`, `aliveMembers` e `isDefeated`.
- [`TEAM_SIZE`](../../../src/shared/constants/index.ts) = 3.
- [`BattleManager.pickBotTeam`](../../../src/features/battle/domain/BattleManager.ts)

## Validado por

- [tests/status-death-targets.test.ts](../../../tests/status-death-targets.test.ts): "fim da batalha".
