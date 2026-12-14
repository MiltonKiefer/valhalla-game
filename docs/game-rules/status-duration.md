# Duração de Status

**Regra:** um Status produz efeito no momento em que a habilidade é executada. A duração é contada nos **turnos do personagem que aplicou o Status**: o contador não diminui na aplicação e cai 1 **no final** de cada turno seguinte do aplicador, em rodadas posteriores. Ao chegar a 0, o Status é removido nesse mesmo momento, depois da ação do aplicador. Uma duração N cobre, portanto, N turnos completos do aplicador após a aplicação. Duração `null` significa permanente.

## Exemplos

**Squire of Solamnia (Sora, duração 2), usada na rodada 1:**

| Momento | Armor Boost nos aliados |
| --- | --- |
| Rodada 1, turno da Sora | Aplicado (+12%), contador 2. |
| Rodada 2, fim do turno da Sora | Contador 1. Segue ativo. |
| Rodada 3, fim do turno da Sora | Contador 0: removido. |

O buff protege desde a aplicação até o fim do turno da Sora duas rodadas depois.

**Hunter's Mark (Cass, duração 2), aplicada na rodada 1:**

| Momento | Marca |
| --- | --- |
| Rodada 1, turno da Cass | Aplicada, contador 2. |
| Rodada 2, turno da Cass | Turno marcado: os Ataques dela ao alvo são marcados. No fim do turno, contador 1. |
| Rodada 3, turno da Cass | Turno marcado. No fim do turno, contador 0: removida. |
| Rodada 4 | Sem marca. |

**Stone Resistance (Kodiak):** duração `null`, o +4% nunca expira. Cada uso acumula outro +4%, porque Armor Boost é do tipo `stack`.

**Status de um aplicador morto:** sem turnos próprios, ele nunca expiraria. Por isso, esses Status passam a perder 1 de duração no início de cada rodada.

## Decisão

Contar pelo aplicador vem do plano original: quem aplica controla o ritmo do próprio efeito. A regra dos aplicadores mortos foi decidida na implementação, para evitar Status eternos.

**Fase 2 (fim do turno):** antes, o contador caía no **início** do turno do aplicador. Com isso, a Hunter's Mark de duração 2 expirava antes do segundo turno da Cass e rendia um único turno marcado. A regra passou a contar no **final** do turno, para que uma duração N signifique N turnos completos do aplicador. Ela vale para qualquer Status com duração.

## Implementação

- [`StatusManager.apply`, `tickFromSource` e `tickOrphaned`](../../src/features/statuses/domain/StatusManager.ts)
- [`Battle.runTurn`](../../src/features/battle/domain/Battle.ts): conta os Status do personagem no final do turno dele, depois da ação e antes dos cooldowns. [`Battle.startRound`](../../src/features/battle/domain/Battle.ts) conta os Status órfãos.

## Validado por

- [tests/status-death-targets.test.ts](../../tests/status-death-targets.test.ts): "duração de Status", incluindo "expira no FINAL do turno do aplicador: Hunter's Mark (2) vale por dois turnos marcados".
