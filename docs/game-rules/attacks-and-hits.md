# Ataques e Acertos

**Regra:** um **Ataque** é o uso de uma habilidade que causa dano a um oponente. Um **Acerto** (*Hit*) é cada golpe individual de um Ataque. A BS do Jonathan Gold é um Ataque de até 6 Acertos. Toda mecânica de combate age em um destes dois níveis, e é essa distinção que mantém o código pronto para Esquiva e Crítico, que ainda não existem.

## Definições

- **Ataque:** vem dos **dados**, não do resultado. Uma habilidade é um Ataque quando tem um efeito `damage` sobre alvos inimigos (`SingleEnemy` ou `AllEnemies`). Um Ataque continua sendo Ataque mesmo que nenhum Acerto cause dano. Em código: [`Skill.isAttack`](../../src/features/skills/domain/Skill.ts).
- **Acerto:** cada golpe do Ataque contra um alvo. O parâmetro `hits` do efeito `damage` diz quantos há por alvo (1 se omitido).
- **Ser acertado:** sofrer dano de pelo menos um Acerto de um Ataque. Dano que não vem do uso de uma habilidade (por exemplo, um futuro dano passivo por turno, como queimadura ou sangramento) **não é Ataque e não conta** em nenhuma regra que peça "ser acertado".

### Os três valores de dano

| Nome no código | O que é |
| --- | --- |
| `hitDamage` | Dano bruto de **um Acerto**, antes da Armor. |
| `finalDamage` | Dano de **um Acerto** depois da Armor, já arredondado. |
| `attackDamage` | Dano total do **Ataque** contra um alvo: a soma dos Acertos que causaram dano. É o campo `total` do evento `damage`. |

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
| **Acerto** | Dano bruto, Armor e penetração, arredondamento ([Arredondamento](rounding.md)), aplicação ao HP e morte. No futuro: sorteio de Esquiva e de Crítico, um por Acerto. |
| **Ataque** (por alvo) | Roubo de vida (sobre o `attackDamage`), [Energy por foco](energy.md#energy-por-foco), dreno de Energy do Shocking Grasp. |

O evento `damage` registra **um Ataque contra um alvo**: `hits` é a lista dos Acertos que causaram dano e `total` é o `attackDamage`.

## Reservado para Esquiva e Crítico

Decisões de projeto já tomadas. **Nada disto existe no código ainda**; o código atual só precisa não impedir.

- **Cada Acerto resolve sozinho**, com sorteio pelo `Rng` injetado. Uma bala do Jonathan pode ser desviada e outra não, e cada uma pode ser crítica. O dano de um Ataque passa a variar.
- **Esquivar um Acerto evita o golpe e os efeitos dele.** O Jay só drena Energy se acertar um golpe no alvo. A cura da Cass com a Hunter's Mark só vem de dano causado por Acertos que acertaram (hoje já é assim, porque o roubo de vida usa o `attackDamage`).
- **Um Ataque com todos os Acertos esquivados continua sendo um Ataque** (`isAttack` não muda), mas ninguém foi acertado. Por isso ele **não** conta para a Energy por foco.
- **Contrato de eventos:** `hits: number[]` hoje carrega só o dano. Com Esquiva e Crítico, cada Acerto precisará carregar o seu resultado (acertou, esquivado, crítico). Será uma mudança planejada de `BattleEvent`, a atualizar junto com [`format.ts`](../../src/ui/format.ts) e [`BattleScene.ts`](../../src/game/scenes/BattleScene.ts) (regra 8 do CLAUDE.md).
- **Executores customizados** (`registerSkillExecutor`) não declaram efeitos, então `isAttack` é falso para eles. Um executor customizado que cause dano precisará declarar isso quando surgir o primeiro.

## Decisão

O vocabulário nasceu da necessidade de separar "usar uma habilidade" de "cada golpe dela". Sem isso, "ser atacado duas vezes" ficaria ambíguo para habilidades de vários golpes, como a do Jonathan. Definir o Ataque pelos dados, e não pelo resultado, evita que a regra mude de significado quando a Esquiva chegar. O nome `attackDamage` foi liberado para o total do Ataque; o dano de um Acerto passou a se chamar `hitDamage`.

## Pontos em aberto

- **Limitação conhecida, a resolver junto com a Esquiva:** o dreno do Shocking Grasp (efeito `modifyEnergy`, separado do `damage`) acontece sempre que a habilidade é usada, porque hoje todo Acerto acerta. Quando a Esquiva chegar, ele só deve acontecer se o Jay acertar um golpe no alvo, e o formato disso nos dados ainda não foi definido. A limitação não bloqueia nada: o resto da estrutura (Ataque por habilidade, Acerto por golpe, `hitDamage` e `attackDamage`) já comporta a Esquiva sem mudanças.
- Idem para Status aplicados por uma habilidade que também causa dano: ainda não há nenhuma, e a decisão fica para a fase da Esquiva.

## Implementação

- [`Skill.isAttack`](../../src/features/skills/domain/Skill.ts): quando uma habilidade é um Ataque.
- [`applyDamage`](../../src/features/skills/domain/effects.ts): `hitDamage`, `finalDamage`, Acertos e `attackDamage`.
- [`Battle.executePlanned` e `grantFocusEnergy`](../../src/features/battle/domain/Battle.ts) e [`FocusTracker`](../../src/features/battle/domain/FocusTracker.ts): quem foi acertado por um Ataque e a Energy por foco.

## Validado por

- [tests/attacks-and-focus.test.ts](../../tests/attacks-and-focus.test.ts): "Ataque (isAttack)" e "Energy por foco".
- [tests/characters-bot-simulation.test.ts](../../tests/characters-bot-simulation.test.ts): "Jonathan: BS são 6 Acertos de 50%; SS são 5 Acertos de 30% em cada inimigo".
