# Jay Thorden

> A young Sorcerer that manipulates Lightning and Energy to his favor. His energetic nature makes him a hard target to hit and a real threat when fully charged.

| Classe | Complexidade | HP | Energy máx. | Power | Armor | Evasion | Speed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Damage | Regular | 65 | 12 | 16 | 0% | 18% | 8,5–10,9 |

## BS: Shocking Grasp

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Um inimigo | 0 | +3 | 0 |

Causa 85% do Power em um inimigo, e o alvo perde 1 de Energy (nunca abaixo de 0). Se o golpe for [desviado](../../game-rules/evasion.md), não há dano nem dreno, e o Jay não ganha os 3 de Energy.

## SS: Thunder Strike

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Todos os inimigos | 4 | 0 | 2 |

Causa a cada inimigo 80% do Power **mais 1 por ponto de Energy que sobrou depois de pagar o custo**. A Armor reduz o total (Power + bônus).

## Exemplos

| Energy antes de usar | Sobra | vs 0% | vs Kodiak (15%) |
| --- | --- | --- | --- |
| 4 | 0 | 13 | 11 |
| 6 | 2 | 15 | 13 |
| 12 | 8 | 21 | 18 |

- Shocking Grasp: 14 em alvo com 0% (13,6); 12 em Kodiak.
- Com o ganho de +3, duas BS acertadas já pagam a SS. Guardar Energy aumenta o dano da Thunder Strike.
- Na Thunder Strike, cada inimigo sorteia a Esquiva sozinho: um pode desviar e os outros não.
- É o personagem mais frágil (65 HP, 0% Armor) e um dos mais rápidos. A Evasion de 18%, a maior do elenco junto com a da Cass, é a única defesa dele.
- É quem mais perde ao errar uma BS: os 3 de Energy são o maior ganho do elenco.

## Implementação

- [jay.json](../../../src/features/characters/data/characters/jay.json), [jay-basic.json](../../../src/features/skills/data/skills/jay-basic.json), [jay-special.json](../../../src/features/skills/data/skills/jay-special.json)
- `flatPerEnergy` e `modifyEnergy` em [effects.ts](../../../src/features/skills/domain/effects.ts). O custo é pago antes dos efeitos em [SkillExecutor.ts](../../../src/features/skills/domain/SkillExecutor.ts).

## Validado por

- [characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): "Jay: BS drena 1 de Energy do alvo; SS soma 1 de dano por Energy restante e atinge todos".
- [evasion.test.ts](../../../tests/evasion.test.ts): Shocking Grasp desviado e acertado, e "Thunder Strike: cada inimigo sorteia sozinho".
