# Energy

**Regra:** cada personagem tem sua própria Energy. Todos começam a batalha com 0, e o máximo é o atributo `energy` do personagem. Energy nunca fica abaixo de 0 nem acima do máximo, e é sempre inteira.

## Como a Energy muda

Ao usar uma habilidade, a ordem é sempre esta:

1. O custo (`energyCost`) é pago.
2. Os efeitos da habilidade acontecem.
3. O ganho (`energyGain`) é recebido, já limitado ao máximo.

Outras fontes de variação:
- O efeito `modifyEnergy` altera a Energy de um alvo. Hoje só Shocking Grasp (Jay) o usa: o alvo perde 1, sem ficar abaixo de 0.
- Thunder Strike (Jay) soma ao ataque 1 de dano por ponto de Energy que sobrou **depois de pagar o custo**.

Para usar uma habilidade, o personagem precisa ter Energy maior ou igual ao custo, tanto no planejamento quanto na execução.

## Exemplos

| Personagem | Máx. | Ganho da BS | Custo da SS | BS necessárias até a 1ª SS |
| --- | --- | --- | --- | --- |
| Sora | 10 | 2 | 7 | 4 |
| Kodiak | 5 | 1 | 4 | 4 |
| Alexandre | 6 | 1 | 3 | 3 |
| Jay | 12 | 3 | 4 | 2 |
| Jonathan Gold | 8 | 2 | 6 | 3 |
| Cass | 15 | 2 | 4 | 2 |

A última coluna supõe que ninguém drenou Energy do personagem. A Stone Resistance (Kodiak) custa 4 e devolve 1, então custa 3 na prática.

## Decisão

Energy individual, BS que gera e SS que consome vêm do plano original. Começar em 0 faz as primeiras rodadas usarem BS e cria um ritmo de carga. Pagar o custo antes dos efeitos é o que permite ao Thunder Strike contar a Energy "restante".

## Implementação

- [`Character.changeEnergy`](../../src/features/characters/domain/Character.ts): limites e arredondamento. A Energy inicial 0 fica no construtor.
- [`executeSkill`](../../src/features/skills/domain/SkillExecutor.ts): custo → efeitos → ganho.
- [`Skill.canUse`](../../src/features/skills/domain/Skill.ts): verifica Energy suficiente.

## Validado por

- [tests/combat-core.test.ts](../../tests/combat-core.test.ts): "energia" e "recusa SS sem energia suficiente".
- [tests/characters-bot-simulation.test.ts](../../tests/characters-bot-simulation.test.ts): dreno do Jay e bônus por Energy restante.
