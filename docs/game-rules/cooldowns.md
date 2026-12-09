# Cooldowns

**Regra:** uma habilidade com cooldown N, usada em um turno, não pode ser usada nos N turnos seguintes do mesmo personagem. O contador não diminui no turno em que a habilidade foi usada. Ele diminui 1 ao final de cada turno seguinte desse personagem.

## Exemplo

Berserker (Alexandre, cooldown 1), usada na rodada 3:

| Rodada | Situação |
| --- | --- |
| 3 | Usada. Ao fim do turno, o contador continua em 1. |
| 4 | Indisponível ("Em recarga"). Ao fim do turno, cai para 0. |
| 5 | Disponível de novo. |

Com cooldown 2 (Hunter's Mark, Thunder Strike), a habilidade fica indisponível por duas rodadas. Com cooldown 3 (Squire of Solamnia), por três. Cooldown 0 pode ser usada todo turno.

O contador também diminui em turnos em que o personagem não age: quando está atordoado, quando não tinha ação ou quando a ação foi cancelada.

## Decisão

Regra do plano original. Não reduzir no turno de uso garante que cooldown 1 signifique de fato "um turno sem poder usar".

## Implementação

- [`Character.registerSkillUse` e `tickCooldowns`](../../src/features/characters/domain/Character.ts)
- [`Battle.runTurn`](../../src/features/battle/domain/Battle.ts): chama `tickCooldowns` ao final de todo turno, ignorando apenas a habilidade usada naquele turno.

## Validado por

- [tests/combat-core.test.ts](../../tests/combat-core.test.ts): "cooldown".
- [tests/status-death-targets.test.ts](../../tests/status-death-targets.test.ts): "stun" (o turno atordoado também reduz o cooldown).
