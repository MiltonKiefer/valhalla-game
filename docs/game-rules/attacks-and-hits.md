# Ataques e Acertos

**Regra:** um **Ataque** é o uso de uma habilidade que causa dano a um oponente. Um **Acerto** (*Hit*) é cada golpe individual de um Ataque. A BS do Jonathan Gold é um Ataque de até 6 Acertos. Toda mecânica de combate age em um destes dois níveis, e é essa distinção que permite, por exemplo, desviar de uma bala e levar a seguinte ([Esquiva](evasion.md)).

## Definições

- **Ataque:** vem dos **dados**, não do resultado. Uma habilidade é um Ataque quando tem um efeito `damage` sobre alvos inimigos (`SingleEnemy` ou `AllEnemies`). Um Ataque continua sendo Ataque mesmo que todos os Acertos sejam desviados. Em código: [`Skill.isAttack`](../../src/features/skills/domain/Skill.ts).
- **Acerto:** cada golpe do Ataque contra um alvo. O parâmetro `hits` do efeito `damage` diz quantos há por alvo (1 se omitido).
- **Ser acertado:** sofrer dano de pelo menos um Acerto de um Ataque. Um Acerto desviado ou com Parry não conta. Dano que não vem do uso de uma habilidade (por exemplo, um futuro dano passivo por turno, como queimadura ou sangramento) **não é Ataque e não conta** em nenhuma regra que peça "ser acertado".

### Os três valores de dano

| Nome no código | O que é |
| --- | --- |
| `hitDamage` | Dano bruto de **um Acerto**, antes da Armor. |
| `finalDamage` | Dano de **um Acerto** depois da Armor, já arredondado. |
| `attackDamage` | Dano total do **Ataque** contra um alvo: a soma dos Acertos (desvio e Parry valem 0). É o campo `total` do evento `damage`. |

## Exemplos

| Habilidade | Ataque? | Acertos por alvo |
| --- | --- | --- |
| Sacred Weapon (Sora), Bear Ax (Kodiak), Sharpshooting (Cass) | Sim | 1 |
| Golden Pistols (Jonathan Gold) | Sim | 6 |
| Godslayer (Jonathan Gold) | Sim, em cada inimigo | 5 em cada |
| Thunder Strike (Jay) | Sim, em cada inimigo | 1 em cada |
| Berserker (Alexandre) | Sim (o efeito que gasta a RAGE não muda isso) | 1 |
| Hunter's Mark (Cass) | **Não**: só aplica um Status | 0 |
| Squire of Solamnia (Sora), Stone Resistance (Kodiak) | **Não**: buffs | 0 |

## O que age em cada nível

| Nível | O que acontece nele |
| --- | --- |
| **Acerto** | Sorteio de [Esquiva e Parry](evasion.md), dano bruto, Armor e penetração, arredondamento ([Arredondamento](rounding.md)), aplicação ao HP e morte. |
| **Ataque** (por alvo) | Roubo de vida (sobre o `attackDamage`), [Energy por foco](energy.md#energy-por-foco), dreno de Energy do Shocking Grasp (só se o alvo foi acertado). |
| **Ataque** (inteiro) | Custo e recarga, ganho de Energy da habilidade e efeitos no próprio atacante, como a RAGE (os dois últimos, só se algum alvo foi acertado). |

O evento `damage` registra **um Ataque contra um alvo**: `hits` é a lista dos Acertos, cada um com o resultado (`hit`, `dodge` ou `parry`) e o dano, e `total` é o `attackDamage`. Cada Parry gera ainda um evento `parry`, com o HP e a Energy que o alvo ganhou.

## Reservado para o Crítico

O Crítico ainda não existe. Duas decisões já estão tomadas para quando ele chegar:

- **Um sorteio por Acerto**, pelo `Rng` injetado, como a Esquiva. Cada bala do Jonathan poderá ser crítica.
- **O resultado vai no próprio Acerto**, em `hits` do evento `damage`, a atualizar junto com [`format.ts`](../../src/ui/format.ts) e [`BattleScene.ts`](../../src/game/scenes/BattleScene.ts).

## Decisão

O vocabulário nasceu da necessidade de separar "usar uma habilidade" de "cada golpe dela". Sem isso, "ser atacado duas vezes" ficaria ambíguo para habilidades de vários golpes, como a do Jonathan. Definir o Ataque pelos dados, e não pelo resultado, evita que a regra mude de significado quando um golpe é desviado. O nome `attackDamage` foi liberado para o total do Ataque; o dano de um Acerto passou a se chamar `hitDamage`.

## Pontos em aberto

- **Executores próprios** (`registerSkillExecutor`) não declaram efeitos, então `isAttack` é falso para eles. O primeiro que causar dano precisará declarar isso.

## Implementação

- [`Skill.isAttack`](../../src/features/skills/domain/Skill.ts): quando uma habilidade é um Ataque.
- [`applyDamage`](../../src/features/skills/domain/effects.ts): `hitDamage`, `finalDamage`, Acertos e `attackDamage`.
- [`rollHit`](../../src/features/characters/domain/evasion.ts): resultado de cada Acerto.
- [`Battle.executePlanned` e `grantFocusEnergy`](../../src/features/battle/domain/Battle.ts) e [`FocusTracker`](../../src/features/battle/domain/FocusTracker.ts): quem foi acertado por um Ataque e a Energy por foco.

## Validado por

- [tests/attacks-and-focus.test.ts](../../tests/attacks-and-focus.test.ts): "Ataque (isAttack)" e "Energy por foco".
- [tests/evasion.test.ts](../../tests/evasion.test.ts): "Esquiva: Ataques" (resultado de cada Acerto).
- [tests/characters-bot-simulation.test.ts](../../tests/characters-bot-simulation.test.ts): "Jonathan: BS são 6 Acertos de 50%; SS são 5 Acertos de 30% em cada inimigo".
