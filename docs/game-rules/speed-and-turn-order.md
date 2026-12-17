# Speed e ordem de turno

**Regra:** no início de cada rodada, cada personagem vivo sorteia um Speed dentro da sua faixa (`min` a `max`, valor decimal). A ordem de ação vai do maior Speed para o menor. Em caso de empate, a ordem é sorteada apenas entre os empatados. A ordem é mostrada ao jogador antes do planejamento.

## Exemplos

- Kodiak (4,0–7,0) contra Cass (8,0–11,5): a Cass sempre age antes, porque as faixas não se sobrepõem.
- Sora (6,0–8,5) contra Alexandre (6,3–9,5): qualquer um dos dois pode agir primeiro, mas o Alexandre consegue em cerca de 70% das rodadas.
- Kodiak contra Sora: as faixas se cruzam só entre 6,0 e 7,0, e ele passa à frente em cerca de 7% das rodadas.
- Cass, Jay (8,5–10,9) e Jonathan (8,2–10,2) disputam o começo da rodada. Com os seis personagens em jogo, a Cass é a primeira em cerca de 46% das rodadas, o Jay em 39% e o Jonathan em 14%.
- A interface mostra o Speed sorteado com até uma casa decimal, no formato do idioma (9.7 em inglês, 9,7 em português).

## Decisão

O sorteio por rodada vem do plano original. Mostrar a ordem antes de planejar permite ao jogador adaptar as escolhas (ex.: curar ou proteger quem vai apanhar primeiro). Em dezembro de 2026, a escala caiu de 12,0–23,0 para 4,0–11,5. Com as faixas novas, a Cass abre a rodada menos vezes, e o Kodiak tem mais chance de passar à frente da Sora. Empates são raros, porque o valor é decimal. O desempate funciona embaralhando a lista antes de uma ordenação estável, então só a posição relativa dos empatados é afetada.

Personagens mortos não entram na ordem. Quem morre durante a rodada perde o turno que ainda teria.

## Implementação

- [`TurnManager.rollRound`](../../src/features/battle/domain/TurnManager.ts)
- [`Character.speedRange`](../../src/features/characters/domain/Character.ts): faixa base somada a modificadores de Speed vindos de Status (nenhum Status atual altera Speed).
- [`Rng`](../../src/shared/utils/random.ts): a aleatoriedade é injetável, para que os testes sejam reproduzíveis.

## Validado por

- [tests/combat-core.test.ts](../../tests/combat-core.test.ts): "speed e ordem de ação".
