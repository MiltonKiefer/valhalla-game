# Speed e ordem de turno

**Regra:** no início de cada rodada, cada personagem vivo sorteia um Speed dentro da sua faixa (`min` a `max`, valor decimal). A ordem de ação vai do maior Speed para o menor. Em caso de empate, a ordem é sorteada apenas entre os empatados. A ordem é mostrada ao jogador antes do planejamento.

## Exemplos

- Kodiak (12,0–15,3) contra Cass (18,0–23,0): Cass sempre age antes, porque as faixas não se sobrepõem.
- Sora (15,0–18,0) contra Alexandre (15,1–19,5): qualquer um dos dois pode agir primeiro em cada rodada.
- A interface mostra o Speed sorteado com até uma casa decimal, no formato do idioma (17.8 em inglês, 17,8 em português).

## Decisão

O sorteio por rodada vem do plano original. Mostrar a ordem antes de planejar permite ao jogador adaptar as escolhas (ex.: curar ou proteger quem vai apanhar primeiro). Empates são raros, porque o valor é decimal. O desempate funciona embaralhando a lista antes de uma ordenação estável, então só a posição relativa dos empatados é afetada.

Personagens mortos não entram na ordem. Quem morre durante a rodada perde o turno que ainda teria.

## Implementação

- [`TurnManager.rollRound`](../../src/features/battle/domain/TurnManager.ts)
- [`Character.speedRange`](../../src/features/characters/domain/Character.ts): faixa base somada a modificadores de Speed vindos de Status (nenhum Status atual altera Speed).
- [`Rng`](../../src/shared/utils/random.ts): a aleatoriedade é injetável, para que os testes sejam reproduzíveis.

## Validado por

- [tests/combat-core.test.ts](../../tests/combat-core.test.ts): "speed e ordem de ação".
