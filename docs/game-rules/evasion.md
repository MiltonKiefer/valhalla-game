# Esquiva e Parry

**Regra:** cada Acerto de um [Ataque](attacks-and-hits.md) sorteia um número inteiro de 1 a 100 contra a Evasion do alvo. Acima dela, o golpe acerta. Abaixo, é desviado e não causa dano. Igual, é um **Parry**: o alvo desvia e ainda ganha 1 de Energy e 5 de HP.

| Rolagem | Resultado | Dano | Alvo ganha |
| --- | --- | --- | --- |
| maior que a Evasion | Acerta | Normal (veja [Dano e Armor](damage-and-armor.md)) | — |
| menor que a Evasion | Desvio | 0 | — |
| igual à Evasion | **Parry** | 0 | +1 Energy e +5 HP |

## Evasion

- É um número inteiro de 0 a 99, em pontos: `18` significa 18% de chance de não ser atingido. Essa chance já inclui o Parry, que é sempre 1%.
- O valor atual é a base do personagem somada aos modificadores de Status (nunca multiplicados), [arredondada](rounding.md) e limitada entre 0 e 99. Com 18 de base e +10, fica 28. Nenhum Status atual altera a Evasion.
- O teto de 99 garante que sempre exista uma rolagem que acerta: a 100.
- Com Evasion 0, não há sorteio e o golpe sempre acerta.

| Personagem | Evasion | Desvio comum | Parry | Acerta |
| --- | --- | --- | --- | --- |
| Kodiak | 4 | 3% | 1% | 96% |
| Alexandre | 6 | 5% | 1% | 94% |
| Sora | 10 | 9% | 1% | 90% |
| Jonathan Gold | 12 | 11% | 1% | 88% |
| Cass | 18 | 17% | 1% | 82% |
| Jay | 18 | 17% | 1% | 82% |

## Parry

- A recompensa respeita o HP e a Energy máximos. Com os dois cheios, o Parry só evita o golpe.
- Vale por Acerto, sem limite: duas balas da mesma rajada podem render dois Parry.
- É aplicado na hora. O HP recuperado no meio de uma rajada já conta para as balas seguintes.
- Não é "ser acertado", então não conta para a [Energy por foco](energy.md#energy-por-foco).

## O que depende do acerto

| Parte do Ataque | Se o golpe for desviado |
| --- | --- |
| Custo de Energy, recarga e uso | São pagos e contados do mesmo jeito. |
| Recurso gasto (RAGE do Berserker) | É gasto do mesmo jeito. |
| Efeitos no alvo (dreno do Shocking Grasp) | Só valem nos alvos acertados por pelo menos um golpe. |
| Efeitos no atacante (RAGE da Reckless Attack) | Só valem se algum alvo foi acertado. |
| Ganho de Energy da habilidade | Só vem se algum alvo foi acertado. |
| Roubo de vida (Hunter's Mark) | Vem do dano causado: sem dano, não há cura. |

Habilidades que não são Ataques (Squire of Solamnia, Stone Resistance, Hunter's Mark) ignoram a Esquiva: não sorteiam, e o efeito e o ganho de Energy sempre valem.

Uma habilidade pode abrir exceções no JSON, com `undodgeable` (golpe que não pode ser desviado) e `requiresHit` (se um efeito exige acerto). Nenhuma habilidade atual usa esses campos. Veja [Efeitos](../features/skills/skills.md#efeitos).

## Exemplos

| Situação | Resultado |
| --- | --- |
| Sora usa a BS no Jay (18) e rola 19 | Acerta: 16 de dano; Sora ganha 2 de Energy |
| A mesma BS, com rolagem 17 | Desvio: sem dano e sem os 2 de Energy |
| A mesma BS, com rolagem 18, no Jay com 50 de HP e 3 de Energy | Parry: Jay fica com 55 de HP e 4 de Energy; Sora não ganha Energy |
| Jonathan usa a BS na Cass (18) e rola 50, 5, 18, 18, 90 e 1 | Duas balas acertam (4 + 4 = 8), duas são desviadas e duas viram Parry; Jonathan ganha 2 de Energy |
| Jay usa a Thunder Strike e um dos três inimigos desvia | Os outros dois sofrem o dano; cada um sorteou sozinho |
| Shocking Grasp desviado | Sem dano, o alvo não perde Energy e o Jay não ganha os 3 |
| Berserker desviado | Sem dano, e o Alexandre perde os 3 de Energy do custo e toda a RAGE |

## Decisão

- **Sorteio por Acerto, e não por Ataque:** um Ataque de vários golpes tem resultados parciais. O Jonathan quase nunca erra tudo, mas também raramente acerta tudo.
- **Parry na rolagem exata:** é um momento raro e com a mesma chance para todos, sem precisar de um segundo sorteio. A recompensa (`PARRY_ENERGY_GAIN` e `PARRY_HEAL`) ainda está em teste.
- **Efeitos e ganho exigem acerto, custos não:** errar precisa ter peso. O custo é o preço de tentar; o resto é o resultado do golpe.
- **Evasion em pontos inteiros:** a Armor é uma fração, mas o sorteio compara números de 1 a 100. Guardar a Evasion na mesma unidade evita conversões e torna a igualdade do Parry exata.

### Efeito no balanceamento

Simulação de 20 mil batalhas entre bots (dezembro de 2026, antes do `npm run simulate`; veja [simulation.md](../guidelines/simulation.md)), com as mesmas regras e atributos, com e sem a Evasion. O bot joga de forma simples, então os números mostram tendências, não o equilíbrio entre jogadores.

| Personagem | Vitórias sem Evasion | Vitórias com Evasion | 1ª SS sem Evasion (rodada média) | 1ª SS com Evasion (rodada média) |
| --- | --- | --- | --- | --- |
| Sora | 47,0% | 46,7% | 4,0 | 4,3 |
| Kodiak | 45,1% | 44,1% | 3,7 | 3,9 |
| Alexandre | 52,8% | 51,7% | 3,7 | 3,9 |
| Jay | 45,4% | 46,6% | 2,8 | 3,0 |
| Jonathan Gold | 72,4% | 71,9% | 4,0 | 4,0 |
| Cass | 37,4% | 39,2% | 3,1 | 3,3 |

- A Esquiva muda pouco as vitórias: no máximo 2 pontos, a favor de quem mais desvia (Cass e Jay).
- As batalhas ficam um pouco mais longas: 8,2 rodadas em média, contra 7,5.
- Quem ataca com um golpe só erra cerca de 11% das BS, e a primeira SS atrasa 0,2 a 0,3 rodada. O Jonathan não sente esse atraso.
- Cerca de metade das batalhas tem pelo menos um Parry.

## Pontos em aberto

- O valor da recompensa do Parry e a Evasion de cada personagem ainda serão avaliados em partidas reais.
- O Jonathan vence muito mais que os outros na simulação, com ou sem Evasion. Não é efeito da Esquiva, mas merece atenção em um próximo balanceamento.

## Implementação

- [`rollHit`, `PARRY_ENERGY_GAIN` e `PARRY_HEAL`](../../src/features/characters/domain/evasion.ts): sorteio, recompensa e limites da Evasion.
- [`Character.evasion`](../../src/features/characters/domain/Character.ts): base + modificadores.
- [`applyDamage`](../../src/features/skills/domain/effects.ts): sorteio de cada Acerto e Parry. `needsHit` define quais efeitos exigem acerto.
- [`executeSkill`](../../src/features/skills/domain/SkillExecutor.ts): ganho de Energy condicionado ao acerto.
- Eventos `damage` (com o resultado de cada Acerto) e `parry` em [BattleEvent.ts](../../src/shared/types/BattleEvent.ts).
- Animações, textos e sons: [Apresentação](../architecture/presentation.md#desvio-e-parry).

## Validado por

- [tests/evasion.test.ts](../../tests/evasion.test.ts): atributo, validação dos dados, sorteio, Ataques, efeitos e custos, e Energy por foco.
- [tests/i18n.test.ts](../../tests/i18n.test.ts): textos de desvio e Parry no registro.
