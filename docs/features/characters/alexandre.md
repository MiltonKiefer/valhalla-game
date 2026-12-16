# Alexandre

> A Fighter based on pure Physical Strength and Rage. Alexandre wields a Greatsword that can store his Rage to increase his Damage, making him an unstoppable force.

| Classe | Complexidade | HP | Energy máx. | Power | Armor | Evasion | Speed | Recurso |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Damage | Simple | 100 | 6 | 17 | 12% | 6% | 6,3–9,5 | RAGE (máx. 6) |

## Mecânica própria: RAGE

RAGE começa em 0 e vai até 6. Só a Reckless Attack gera RAGE, e só a Berserker a consome. A RAGE aparece na placa do Alexandre na interface e acima dele em campo.

## BS: Reckless Attack

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Um inimigo | 0 | +1 | 0 |

Causa 100% do Power em um inimigo e depois ganha 1 RAGE. A RAGE é ganha mesmo que o Ataque derrube o alvo, mas não se ele for [desviado](../../game-rules/evasion.md).

## SS: Berserker

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Um inimigo | 3 | 0 | 1 |

Causa (120% + 10% por RAGE) do Power em um inimigo e depois gasta toda a RAGE. Se o golpe for desviado, o custo e a RAGE são perdidos do mesmo jeito.

## Exemplos

| RAGE | Multiplicador | vs 0% | vs Kodiak (15%) |
| --- | --- | --- | --- |
| 0 | 1,2 | 20 | 17 |
| 3 | 1,5 | 26 | 22 |
| 6 | 1,8 | 31 | 26 |

- Reckless Attack: 17 em alvo com 0%; 14 em Kodiak.
- O caminho mais curto até a SS são 3 BS acertadas, que geram 3 de Energy e 3 de RAGE: a primeira Berserker costuma sair com multiplicador 1,5.
- Guardar RAGE aumenta o dano e também o risco: uma Berserker com 6 de RAGE tem 18% de chance de se perder inteira contra o Jay ou a Cass, e 4% contra o Kodiak.

## Implementação

- [alexandre.json](../../../src/features/characters/data/characters/alexandre.json), [alexandre-basic.json](../../../src/features/skills/data/skills/alexandre-basic.json), [alexandre-special.json](../../../src/features/skills/data/skills/alexandre-special.json)
- Efeitos `gainResource`, `consumeResource` e `multiplierPerResource` em [effects.ts](../../../src/features/skills/domain/effects.ts).

## Validado por

- [characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): "Alexandre: BS gera RAGE (máx. 6); Berserker soma 10% por RAGE e gasta tudo".
- [evasion.test.ts](../../../tests/evasion.test.ts): "Reckless Attack desviada" e "Berserker desviado".
