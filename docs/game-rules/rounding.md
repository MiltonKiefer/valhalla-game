# Arredondamento

**Regra:** dano, cura, HP e Energy são sempre números inteiros. Um valor quebrado é arredondado para cima quando a primeira casa decimal é 5 ou mais, e para baixo nos demais casos. Um valor maior que zero nunca é arredondado para zero: vira 1.

## Exemplos

| Valor calculado | Resultado |
| --- | --- |
| 14,3 | 14 |
| 14,49 | 14 |
| 14,5 | 15 |
| 0,3 | 1 |
| 0 ou negativo | 0 |

- **Ataques de vários Acertos são arredondados Acerto a Acerto.** Jonathan (Power 10) contra Jonathan (Armor 6%): cada tiro vale 10 × 0,4 × 0,94 = 3,76, que vira 4. Seis tiros: 4 + 4 + 4 + 4 + 4 + 4 = 24.
- **Cura também é inteira.** O roubo de vida de Hunter's Mark sobre 13 de dano: 13 × 0,5 = 6,5, que vira 7.

## Decisão

Na POC os valores eram fracionários (ex.: 14,08 de dano) e a interface precisava esconder casas decimais. A fase 2 definiu inteiros para que cada número na tela seja exato e bata com o registro de batalha. Arredondar por Acerto mantém cada número exibido igual ao que foi aplicado. A regra "positivo nunca vira zero" garante que um Acerto que acerta sempre causa ao menos 1 de dano.

O cálculo soma `0,5` e uma tolerância de `1e-9` antes de truncar, para que erros de ponto flutuante (como 2,4999999 no lugar de 2,5) não mudem o resultado.

## Implementação

- [`roundGameValue`](../../src/shared/utils/rounding.ts): a regra. `roundSignedGameValue` aplica a mesma regra preservando o sinal (variações de Energy).
- [`calculateFinalDamage`](../../src/features/characters/domain/damage.ts): arredonda o dano de cada Acerto.
- [`effects.ts`](../../src/features/skills/domain/effects.ts): arredonda cura (`heal`) e roubo de vida.
- [`Character`](../../src/features/characters/domain/Character.ts): `takeDamage`, `heal` e `changeEnergy` arredondam a entrada como proteção extra.
- [`validateGameData`](../../src/features/gameData/validateGameData.ts): HP e Energy dos personagens, e custo, ganho e cooldown das habilidades, precisam ser inteiros no JSON.

## Validado por

- [tests/rounding-and-armor.test.ts](../../tests/rounding-and-armor.test.ts): `roundGameValue`, "dano inteiro" e "cura inteira".
