# Energy

**Regra:** cada personagem tem sua própria Energy. Todos começam a batalha com 0, e o máximo é o atributo `energy` do personagem. Energy nunca fica abaixo de 0 nem acima do máximo, e é sempre inteira.

## Como a Energy muda

Ao usar uma habilidade, a ordem é sempre esta:

1. O custo (`energyCost`) é pago.
2. Os efeitos da habilidade acontecem.
3. O ganho (`energyGain`) é recebido, já limitado ao máximo. Em um Ataque, ele só vem se pelo menos um golpe acertou algum alvo ([Esquiva](evasion.md)). Habilidades que não são Ataques sempre ganham.

Outras fontes de variação:
- O efeito `modifyEnergy` altera a Energy de um alvo. Hoje só Shocking Grasp (Jay) o usa: o alvo perde 1, sem ficar abaixo de 0, e só se for acertado.
- **Parry:** quem faz um [Parry](evasion.md#parry) ganha 1 de Energy por Acerto aparado, sem limite por rodada.
- Thunder Strike (Jay) soma ao ataque 1 de dano por ponto de Energy que sobrou **depois de pagar o custo**.
- **Energy por foco:** a partir do segundo Ataque que o acerta na mesma rodada, o personagem ganha 1 por Ataque, até +2 (veja abaixo).

Para usar uma habilidade, o personagem precisa ter Energy maior ou igual ao custo, tanto no planejamento quanto na execução.

## Exemplos

| Personagem | Máx. | Ganho da BS | Custo da SS | BS necessárias até a 1ª SS |
| --- | --- | --- | --- | --- |
| Sora | 10 | 2 | 6 | 3 |
| Kodiak | 5 | 1 | 3 | 3 |
| Alexandre | 6 | 1 | 3 | 3 |
| Jay | 12 | 3 | 4 | 2 |
| Jonathan Gold | 8 | 2 | 6 | 3 |
| Cass | 15 | 2 | 4 | 2 |

A última coluna supõe que todas as BS acertaram e que ninguém drenou Energy do personagem. Cada BS totalmente desviada pede mais uma. A Stone Resistance (Kodiak) custa 3 e devolve 1, então custa 2 na prática.

## Energy por foco

**Regra:** a partir do segundo **Ataque** de oponentes que **acerta** o mesmo personagem na mesma rodada, ele ganha 1 de Energy por Ataque, **até o teto de +2 por rodada**. O ganho acontece logo depois do dano de cada um desses Ataques. Vale para os dois lados.

Os termos têm sentido preciso (veja [Ataques e Acertos](attacks-and-hits.md)):

- **Ataque** é o uso de uma habilidade que causa dano. Os vários Acertos de um único Ataque contam como **um** Ataque só: o Jonathan acertando 6 balas no mesmo alvo não dá Energy a ele.
- **Ser acertado** é sofrer dano de pelo menos um Acerto do Ataque. Um Ataque totalmente desviado, mesmo com Parry, não conta. Habilidades sem dano, como a Hunter's Mark, não são Ataques. Dano que não vem de uma habilidade (um futuro dano passivo por turno) não conta.
- Quem **morre** em um Ataque não recebe a Energy dele. A Energy continua limitada ao máximo (sem variação, não há ganho nem evento).
- O contador de cada personagem zera no início de cada rodada. O segundo e o terceiro Ataques dão +1 cada; do quarto em diante não há mais bônus.

Os números ficam em [`FocusTracker.ts`](../../src/features/battle/domain/FocusTracker.ts): `FOCUS_ATTACKS_REQUIRED` (2), `FOCUS_ENERGY_GAIN` (1) e `FOCUS_MAX_GAIN_PER_ROUND` (2).

| Situação na rodada | Energy do alvo |
| --- | --- |
| Sora ataca o Kodiak | +0 (um Ataque) |
| Sora e Alexandre atacam o Kodiak | **+1** |
| Sora, Alexandre e Cass atacam o Kodiak | **+2** (+1 no segundo Ataque, +1 no terceiro) |
| Cinco Ataques no mesmo alvo (equipes maiores, que ainda não existem) | **+2** (teto) |
| Jonathan acerta as 6 balas da BS em um alvo, sozinho | +0 (um Ataque, seis Acertos) |
| Jonathan (BS) e Sora atacam o mesmo alvo | **+1** |
| Godslayer (Jonathan) em todos e Sora ataca um deles | **+1** só no alvo da Sora; os outros +0 |
| Sora e Alexandre atacam o mesmo alvo, e ele desvia de um dos dois | +0 (só um Ataque o acertou) |
| Cass usa a Hunter's Mark e Sora ataca o mesmo alvo | +0 (a marca não é um Ataque) |
| Sora e Alexandre atacam um alvo que morre no segundo Ataque | +0 |

### Quando a primeira SS fica disponível

Rodada em que a SS pode ser planejada pela primeira vez, para quem usa a BS desde a rodada 1, continua vivo e sofre o mesmo número de Ataques em toda rodada, sem drenos de Energy e **sem nenhum golpe desviado**:

| Personagem | Sem foco | Focado por 2 | Focado por 3 |
| --- | --- | --- | --- |
| Sora | 4 | 3 | 3 |
| Kodiak | 4 | 3 | **2** |
| Alexandre | 4 | 3 | **2** |
| Jay | 3 | **2** | **2** |
| Jonathan Gold | 4 | 3 | 3 |
| Cass | 3 | 3 | **2** |

Com a Esquiva, a primeira SS atrasa em média 0,2 a 0,3 rodada para quem ataca com um golpe só; para o Jonathan, quase nada ([simulação](evasion.md#efeito-no-balanceamento)).

A tabela serve para analisar o balanceamento e precisa ser recalculada quando mudarem custos, ganhos ou os números do foco. O teste "rodada da 1ª SS" a valida.

O evento é o `energyChanged` com `reason: 'focus'` (a Energy do Parry vem no evento `parry`). A interface mostra "+1 Energy" no personagem, toca `energy-gain` e escreve no registro que ele ganhou Energy por ser focado.

## Decisão

Energy individual, BS que gera e SS que consome vêm do plano original. Começar em 0 faz as primeiras rodadas usarem BS e cria um ritmo de carga. Pagar o custo antes dos efeitos é o que permite ao Thunder Strike contar a Energy "restante".

A Energy por foco veio dos testes de jogo: focar um único personagem é fácil, e o focado morria sem chegar à SS (metade do kit indisponível na partida inteira). Ela compensa quem é focado sem premiar um único Ataque de vários Acertos. Na primeira versão o bônus era único (+1 no segundo Ataque); passou a valer a cada Ataque seguinte para compensar mais quem é focado por toda a equipe, que no 3 contra 3 é o caso mais punitivo. O teto impede que, em equipes maiores (modos ainda inexistentes), o foco vire uma fonte fixa de Energy. Em chefes, a mecânica provavelmente não valerá ou funcionará de outro jeito, porque eles devem seguir padrões de ataque próprios; isso fica para o futuro. Exigir ser **acertado** (e não apenas ser alvo) é de propósito: é uma compensação por sofrer dano, e quem desvia já foi protegido pela Esquiva.

## Implementação

- [`Character.changeEnergy`](../../src/features/characters/domain/Character.ts): limites e arredondamento. A Energy inicial 0 fica no construtor.
- [`executeSkill`](../../src/features/skills/domain/SkillExecutor.ts): custo → efeitos → ganho (condicionado ao acerto em Ataques).
- [`Skill.canUse`](../../src/features/skills/domain/Skill.ts): verifica Energy suficiente.
- [`Battle.executePlanned` e `grantFocusEnergy`](../../src/features/battle/domain/Battle.ts) e [`FocusTracker`](../../src/features/battle/domain/FocusTracker.ts): Energy por foco. O contador zera em `startRound`.

## Validado por

- [tests/combat-core.test.ts](../../tests/combat-core.test.ts): "energia" e "recusa SS sem energia suficiente".
- [tests/characters-bot-simulation.test.ts](../../tests/characters-bot-simulation.test.ts): dreno do Jay e bônus por Energy restante.
- [tests/attacks-and-focus.test.ts](../../tests/attacks-and-focus.test.ts): "Energy por foco" e "rodada da 1ª SS usando a BS".
- [tests/evasion.test.ts](../../tests/evasion.test.ts): ganho que exige acerto, Energy do Parry e "Esquiva: Energy por foco".
