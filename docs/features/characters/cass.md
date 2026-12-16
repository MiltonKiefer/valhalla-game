# Cass

> A lone and wise Huntress that fights for herself while focusing on a single target. Her ambush skills are incredible and her aim is extremely precise. You'll never know what hit you.

| Classe | Complexidade | HP | Energy máx. | Power | Armor | Evasion | Speed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Damage | Complex | 80 | 15 | 14 | 6% | 18% | 8,0–11,5 |

## BS: Sharpshooting

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Um inimigo | 0 | +2 | 0 |

Causa 100% do Power em um inimigo.

## SS: Hunter's Mark

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Um inimigo | 4 | 0 | 2 |

Não causa dano e, por isso, **não é um Ataque** (veja [Ataques e Acertos](../../game-rules/attacks-and-hits.md)): ela não conta para a Energy por foco do alvo e não pode ser desviada. Aplica o Status **Hunter's Mark** no alvo, com duração 2 contada nos turnos da Cass. Enquanto a marca estiver ativa, **só os ataques da Cass** contra aquele alvo:

- penetram 10 pontos de Armor, sem deixá-la negativa (veja [Dano e Armor](../../game-rules/damage-and-armor.md));
- curam a Cass em 50% do dano causado, arredondado. Um golpe [desviado](../../game-rules/evasion.md) não cura.

A marca dura **dois turnos da Cass**: aplicada na rodada R, vale nos turnos dela nas rodadas R+1 e R+2 e é removida no fim do turno da rodada R+2 (veja [Duração de Status](../../game-rules/status-duration.md)). Remarcar o mesmo alvo renova a marca em vez de acumular.

## Exemplos

| Alvo | Sharpshooting normal | Sharpshooting com marca | Cura com marca |
| --- | --- | --- | --- |
| 0% | 14 | 14 | 7 |
| Kodiak (15%) | 12 (11,90) | 13 (Armor 5%; 13,30) | 7 (6,5) |
| Kodiak + Squire (27%) | 10 (10,22) | 12 (Armor 17%; 11,62) | 6 |
| Alvo com 40% | 8 (8,40) | 10 (Armor 30%; 9,80) | 5 |

- Cada Sharpshooting é um golpe só: se for desviada, a Cass perde o dano, a cura da marca e os 2 de Energy. A marca continua no alvo e o tempo dela continua contando.
- Tem 18% de Evasion, a maior do elenco junto com a do Jay.
- Tem a Speed máxima mais alta do elenco (11,5), mas também a faixa mais larga do trio rápido: a média (9,75) fica praticamente empatada com a do Jay (9,7), e ela pode sair atrás do Jonathan.
- Com recarga 2, a Hunter's Mark volta a ficar disponível na rodada R+3, logo depois de a marca anterior expirar.

## Implementação

- [cass.json](../../../src/features/characters/data/characters/cass.json), [cass-basic.json](../../../src/features/skills/data/skills/cass-basic.json), [cass-special.json](../../../src/features/skills/data/skills/cass-special.json), Status [hunters-mark.json](../../../src/features/statuses/data/statuses/hunters-mark.json)
- Modificador `attacker` em [Status.ts](../../../src/features/statuses/domain/Status.ts), aplicado em [effects.ts](../../../src/features/skills/domain/effects.ts).

## Validado por

- [characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): "Cass: Hunter's Mark subtrai 10 pontos de Armor e rouba 50% do dano, só para quem marcou".
- [status-death-targets.test.ts](../../../tests/status-death-targets.test.ts): "Hunter's Mark (2) vale por dois turnos marcados".
- [rounding-and-armor.test.ts](../../../tests/rounding-and-armor.test.ts): "Cass marcada contra Kodiak reduz a armadura de 15% para 5%" e "penetração maior que a Armor não aumenta o dano".
- [evasion.test.ts](../../../tests/evasion.test.ts): "Hunter's Mark não é Ataque" e "Hunter's Mark + BS da Cass desviada".
