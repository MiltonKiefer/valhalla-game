# Jonathan Gold

> A precise and agile Gunslinger, able to fire a hail of bullets on his foes. His weapons were forged in Gold and his bullets were made with Silver. There is no target he can't hit.

| Classe | Complexidade | HP | Energy máx. | Power | Armor | Evasion | Speed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Damage | Regular | 75 | 8 | 10 | 6% | 12% | 8,2–10,2 |

## BS: Golden Pistols

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Um inimigo | 0 | +2 | 0 |

Seis tiros de 40% do Power em um inimigo. Cada tiro aplica a Armor e é arredondado separadamente. Se o alvo morre, os tiros restantes não acontecem.

## SS: Godslayer

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Todos os inimigos | 6 | 0 | 0 |

Cinco tiros de 30% do Power em cada inimigo, com o mesmo arredondamento por tiro.

## Exemplos

| Armor do alvo | Golden Pistols (por tiro → total) | Godslayer (por tiro → total por inimigo) |
| --- | --- | --- |
| 0% | 4 → 24 | 3 → 15 |
| 6% | 3,76 → 4 → 24 | 2,82 → 3 → 15 |
| 15% (Kodiak) | 3,4 → 3 → 18 | 2,55 → 3 → 15 |
| 27% (Kodiak + Squire) | 2,92 → 3 → 18 | 2,19 → 2 → 10 |
| 35% (Kodiak no limite) | 2,6 → 3 → 18 | 1,95 → 2 → 10 |

- Como os tiros são pequenos, o arredondamento por tiro faz Armor baixa reduzir pouco ou nada (o Godslayer ignora na prática até cerca de 16% de Armor). Esse é o efeito esperado da regra de [Arredondamento](../../game-rules/rounding.md).
- É o atacante mais estável contra a [Esquiva](../../game-rules/evasion.md), porque cada tiro sorteia sozinho. Contra 18 de Evasion e 0% de Armor, a Golden Pistols causa 19,7 em média (24 × 0,82), e perder os seis tiros é quase impossível. Por isso ele praticamente nunca perde os 2 de Energy da BS.
- Em troca, é quem mais dá chances de Parry ao alvo: 1% por tiro, ou cerca de 6% por Golden Pistols inteira.
- São necessárias 3 BS para a primeira SS. Sem recarga, o Godslayer pode ser repetido sempre que houver 6 de Energy.

## Implementação

- [jonathan-gold.json](../../../src/features/characters/data/characters/jonathan-gold.json), [jonathan-basic.json](../../../src/features/skills/data/skills/jonathan-basic.json), [jonathan-special.json](../../../src/features/skills/data/skills/jonathan-special.json)
- Executor `damage` com `hits` em [SkillExecutor.ts](../../../src/features/skills/domain/SkillExecutor.ts).

## Validado por

- [characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): "Jonathan: BS são 6 Acertos de 40%; SS são 5 Acertos de 30% em cada inimigo".
- [rounding-and-armor.test.ts](../../../tests/rounding-and-armor.test.ts): "Jonathan contra 6% de Armor".
- [evasion.test.ts](../../../tests/evasion.test.ts): "Jonathan BS na Cass (18): cada bala sorteia" e "com as 6 balas desviadas".
