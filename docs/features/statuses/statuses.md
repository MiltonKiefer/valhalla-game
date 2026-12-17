# Status

Um Status é uma condição que fica no personagem por um tempo, ao contrário de um efeito, que acontece uma vez. Ele começa a agir assim que é aplicado. A duração segue [Duração de Status](../../game-rules/status-duration.md).

## Definição (JSON)

`name` e `description` são escritos em inglês. A descrição em português fica em `pt-BR.json`; o nome não é traduzido (veja [Idiomas e tradução](../../architecture/localization.md)).

| Campo | Significado |
| --- | --- |
| `polarity` | `positive` ou `negative`. Define a cor do chip na interface. |
| `stacking` | `stack`: cada aplicação é uma instância nova e os efeitos se somam. `refresh`: reaplicar o mesmo Status, pelo mesmo aplicador, substitui a instância anterior (renova duração e intensidade). |
| `modifiers` | Lista do que o Status altera (abaixo). |

A **duração** e a **intensidade** não ficam no Status: vêm do efeito `applyStatus` da habilidade. Assim, o mesmo Status pode ser usado com valores diferentes (+12% por 2 turnos na Sora, +4% permanente no Kodiak).

## Modificadores

| Tipo | Efeito |
| --- | --- |
| `stat` | Soma ao atributo (`power`, `armor`, `speed` ou `evasion`) o `value` fixo ou, sem ele, a intensidade aplicada. |
| `flag` | `stun`: o personagem perde a ação. `dead`: o personagem está fora de jogo. |
| `attacker` | `armorPierce` e `lifesteal`: valem **só para os ataques de quem aplicou o Status** contra o portador. |

## Catálogo

| Status | Polaridade | Stacking | Modificador | Origem |
| --- | --- | --- | --- | --- |
| Armor Boost (`armor-boost`) | positivo | stack | Armor + intensidade | Squire of Solamnia (+12%, 2 turnos), Stone Resistance (+4%, permanente) |
| Hunter's Mark (`hunters-mark`) | negativo | refresh | penetração 0,10 e roubo de vida 0,5 para quem aplicou | Hunter's Mark (2 turnos) |
| Stun (`stun`) | negativo | refresh | flag `stun` | Nenhuma habilidade atual |
| Death (`death`) | negativo | refresh | flag `dead` | Aplicado pelo jogo na morte. Obrigatório nos dados. |

**Atordoado:** não pode receber ação no planejamento e perde o turno na resolução. O turno ainda conta para os cooldowns e para a duração dos Status que ele aplicou.

## Pontos em aberto

- `stun` está implementado e testado, mas nenhuma habilidade o aplica ainda. Ele será usado por habilidades futuras.
- Death não aparece na interface como chip: o personagem morto é mostrado como derrotado.

## Implementação

- [Status.ts](../../../src/features/statuses/domain/Status.ts): tipos e modificadores.
- [StatusManager.ts](../../../src/features/statuses/domain/StatusManager.ts): aplicar, expirar e marcar morte.
- Dados: [src/features/statuses/data/statuses/](../../../src/features/statuses/data/statuses/)

## Validado por

- [tests/status-death-targets.test.ts](../../../tests/status-death-targets.test.ts): "duração de Status", "morte" e "stun".
