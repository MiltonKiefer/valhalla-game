# Habilidades

Cada personagem tem exatamente uma **BS** (Basic Skill) e uma **SS** (Special Skill). Na prática, as BS geram Energy e as SS gastam Energy, mas isso vem dos números de cada habilidade no JSON, não da categoria.

## Definição (JSON)

| Campo | Significado |
| --- | --- |
| `category` | `BS` ou `SS`. |
| `targetType` | Tipo de alvo. Veja [Alvos](../../game-rules/targeting.md). |
| `energyCost` / `energyGain` | Inteiros ≥ 0. Veja [Energy](../../game-rules/energy.md). |
| `cooldown` | Inteiro ≥ 0. Veja [Cooldowns](../../game-rules/cooldowns.md). |
| `useLimit` | Opcional: máximo de usos por batalha. |
| `executor` + `parameters` | O que a habilidade faz (abaixo). |

## Disponibilidade

A habilidade pode ser usada se todas as condições abaixo forem atendidas. Quando não pode, a interface mostra o **primeiro** motivo desta lista:

| Ordem | Motivo | Texto em inglês | Texto em português |
| --- | --- | --- | --- |
| 1 | Personagem morto | Defeated | Fora de combate |
| 2 | Personagem atordoado | Stunned | Atordoamento |
| 3 | Limite de usos atingido | Use limit reached | Limite de usos atingido |
| 4 | Cooldown ativo | On cooldown (turnos restantes) | Em recarga (turnos restantes) |
| 5 | Energy menor que o custo | Not enough Energy | Energia insuficiente |

A disponibilidade é verificada no planejamento e **de novo na execução**. Se algo mudou no meio (ex.: o Jay drenou Energy antes da vez do personagem), a ação é cancelada com "habilidade indisponível".

## Execução

Sempre nesta ordem:

1. Anuncia a habilidade (evento `skillUsed`).
2. Paga o custo de Energy.
3. Registra o uso: conta para o `useLimit` e inicia o cooldown.
4. Executa os efeitos, em ordem.
5. Recebe o ganho de Energy.

## Executores

- **`damage`**: só dano. `parameters: { powerMultiplier, hits? }`. `hits` é o número de Acertos por alvo (1 se omitido); uma habilidade com efeito `damage` sobre inimigos é um Ataque (veja [Ataques e Acertos](../../game-rules/attacks-and-hits.md)).
- **`effects`**: lista ordenada de efeitos em `parameters.effects`.
- Comportamentos únicos podem registrar um executor próprio com `registerSkillExecutor`. Nenhuma habilidade atual precisa disso.

## Efeitos

Cada efeito atua nos alvos da habilidade, ou no próprio usuário com `"on": "self"`. Destinatários mortos são ignorados.

| Efeito | Parâmetros | O que faz | Usado em |
| --- | --- | --- | --- |
| `damage` | `powerMultiplier`, `hits`, `flatPerEnergy`, `multiplierPerResource` | Dano conforme [Dano e Armor](../../game-rules/damage-and-armor.md) | Todas as BS, Berserker, Thunder Strike, Godslayer |
| `heal` | `powerMultiplier` | Cura `Power × multiplicador`, arredondado, até o HP máximo | Nenhuma habilidade atual |
| `applyStatus` | `statusId`, `duration` (`null` = permanente), `intensity` | Aplica um Status. Veja [statuses](../statuses/statuses.md) | Squire of Solamnia, Stone Resistance, Hunter's Mark |
| `modifyEnergy` | `amount` | Soma (ou subtrai) Energy | Shocking Grasp (−1) |
| `gainResource` | `resource`, `amount` | Soma ao recurso, até o máximo | Reckless Attack (+1 RAGE) |
| `consumeResource` | `resource`, `amount` ou `"all"` | Subtrai do recurso | Berserker (toda a RAGE) |

## Implementação

- [Skill.ts](../../../src/features/skills/domain/Skill.ts): definição e `canUse`.
- [SkillExecutor.ts](../../../src/features/skills/domain/SkillExecutor.ts): `executeSkill` e os executores.
- [effects.ts](../../../src/features/skills/domain/effects.ts): os efeitos.
- [targeting.ts](../../../src/features/skills/domain/targeting.ts): alvos.
- Dados: [src/features/skills/data/skills/](../../../src/features/skills/data/skills/)

## Validado por

- [tests/combat-core.test.ts](../../../tests/combat-core.test.ts): "disponibilidade de habilidades" e "cooldown".
- [tests/characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): as doze habilidades.
- [tests/status-death-targets.test.ts](../../../tests/status-death-targets.test.ts): limite de usos.
