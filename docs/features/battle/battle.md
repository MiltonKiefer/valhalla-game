# Batalha

A batalha conduz o ciclo **rodada → planejamento → resolução** até uma equipe cair. Ela não conhece React nem Phaser: recebe comandos e devolve eventos e snapshots.

## Fases

| Fase | Significado |
| --- | --- |
| `idle` | Entre rodadas. |
| `planning` | Speed sorteado. Os jogadores escolhem as ações. |
| `resolving` | As ações estão sendo executadas, turno a turno. |
| `finished` | Uma equipe foi derrotada. |

## Rodada

1. **Início:** os Status de aplicadores mortos perdem 1 de duração. Cada personagem vivo sorteia o Speed e a ordem é definida ([Speed e ordem de turno](../../game-rules/speed-and-turn-order.md)). O bot já planeja a equipe inimiga.
2. **Planejamento:** cada personagem vivo e não atordoado recebe uma ação (habilidade + alvo, quando individual). A ação pode ser trocada ou desfeita até a resolução. "Planejar o restante" usa a política do [bot](../bot/bot.md) nos personagens sem ação.
3. **Resolução:** só começa quando todos os personagens aptos do jogador têm ação. Os turnos são executados na ordem sorteada.

## Turno de um personagem

1. Se ele morreu antes da vez, o turno é pulado.
2. Atordoado: perde a vez. Sem ação: perde a vez. Caso contrário, a ação é validada de novo e executada (ou cancelada, se a habilidade ficou indisponível ou o alvo morreu). Se a habilidade é um Ataque, quem sofreu dano dele é registrado e, a partir do segundo Ataque da rodada contra o mesmo personagem, cada um lhe dá Energy, até o teto ([Energy por foco](../../game-rules/energy.md#energy-por-foco)).
3. **Fim do turno:** os Status que **ele** aplicou em rodadas anteriores perdem 1 de duração ([Duração de Status](../../game-rules/status-duration.md)).
4. Os cooldowns dele diminuem, exceto o da habilidade usada neste turno.
5. As ações planejadas de quem morreu são canceladas.
6. Se uma equipe ficou sem personagens vivos, a batalha termina na hora.

## Eventos

O núcleo descreve tudo o que acontece como eventos. A interface usa os eventos para animar o campo e escrever o registro. Nenhuma regra depende deles.

`roundStarted`, `turnStarted`, `turnSkipped`, `actionCancelled`, `skillUsed`, `damage` (um Ataque contra um alvo, com o resultado de cada Acerto; veja [Ataques e Acertos](../../game-rules/attacks-and-hits.md)), `parry` (um por [Parry](../../game-rules/evasion.md#parry), depois do `damage`), `heal`, `energyChanged` (com `reason: 'focus'` no ganho por foco), `resourceChanged`, `statusApplied`, `statusExpired`, `characterDied` e `battleEnded`.

## Snapshot

`getSnapshot()` devolve uma cópia somente leitura do estado: fase, rodada, ordem, ações planejadas e, para cada personagem, HP, Energy, atributos atuais, recursos, Status e disponibilidade de cada habilidade (com o motivo). A interface só lê o snapshot. Toda mudança passa pelo `BattleManager`.

## Implementação

- [Battle.ts](../../../src/features/battle/domain/Battle.ts): fases, planejamento e turno.
- [BattleManager.ts](../../../src/features/battle/domain/BattleManager.ts): fachada usada pela interface (inclui o bot).
- [TurnManager.ts](../../../src/features/battle/domain/TurnManager.ts), [ActionQueue.ts](../../../src/features/battle/domain/ActionQueue.ts), [BattleSnapshot.ts](../../../src/features/battle/domain/BattleSnapshot.ts), [FocusTracker.ts](../../../src/features/battle/domain/FocusTracker.ts) (contador da Energy por foco, zerado a cada rodada)
- Eventos: [BattleEvent.ts](../../../src/shared/types/BattleEvent.ts)

## Validado por

- [tests/combat-core.test.ts](../../../tests/combat-core.test.ts)
- [tests/status-death-targets.test.ts](../../../tests/status-death-targets.test.ts)
- [tests/characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): "batalha completa".
- [tests/attacks-and-focus.test.ts](../../../tests/attacks-and-focus.test.ts): Ataques e Energy por foco.
