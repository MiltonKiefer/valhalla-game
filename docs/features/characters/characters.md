# Personagens

Um personagem tem duas partes:

- **Configuração** (`CharacterConfig`): os dados fixos do JSON, como nome, classe, atributos-base e habilidades. É a mesma em toda partida.
- **Estado da partida** (`Character`): uma instância criada no início de cada batalha. Guarda HP e Energy atuais, Status ativos, cooldowns, usos de habilidade e recursos próprios.

Ajustar o balanceamento é editar o JSON. A classe `Character` só muda quando surge um comportamento novo.

## Atributos

| Atributo | Unidade | Comportamento na partida |
| --- | --- | --- |
| HP | inteiro | Começa cheio. Só muda por dano e cura, sempre inteiros. Em 0, o personagem morre. |
| Energy | inteiro | Começa em **0**. O valor do JSON é o **máximo**. Veja [Energy](../../game-rules/energy.md). |
| Power | inteiro | Base dos cálculos de dano. Pode receber modificadores de Status (nenhum atual altera Power). |
| Armor | fração de 0 a 1 | `0.15` = 15%. Base somada aos buffs ativos, limitada entre 0 e 1. Veja [Dano e Armor](../../game-rules/damage-and-armor.md). |
| Speed | faixa `min`–`max` | Sorteada a cada rodada. Veja [Speed e ordem de turno](../../game-rules/speed-and-turn-order.md). |
| Evasion | inteiro de 0 a 99 (pontos) | `18` = 18% de chance de desviar de cada Acerto. Base somada aos modificadores (Status com `"stat": "evasion"`), arredondada e limitada entre 0 e 99. **O sorteio por Acerto ainda está em implementação**: hoje todo Acerto acerta. Veja [poc-plan.md, Etapa 1 --- Esquiva](../../architecture/poc-plan.md#etapa-1-----esquiva-evasion). |

**Recursos próprios** (`resources`): contadores extras declarados no JSON, como a RAGE do Alexandre (`{ "rage": { "max": 6 } }`). Começam em 0, ficam entre 0 e o máximo e só mudam por efeitos de habilidade.

**Classe** (`TANK`, `DAMAGE`, `SUPPORT`, `HYBRID`) e **complexidade** (`Simple`, `Regular`, `Complex`) são informativas: aparecem na interface e não alteram regras.

**Posição (slot):** a ordem de escolha na seleção define a posição em campo (1, 2, 3). Veja [teams](../teams/teams.md).

## Elenco

| Personagem | Classe | Complexidade | HP | Energy máx. | Power | Armor | Evasion | Speed | BS | SS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Sora Yamano](sora.md) | Hybrid | Simple | 100 | 10 | 16 | 12% | 10% | 6,0–8,5 | Sacred Weapon | Squire of Solamnia |
| [Kodiak](kodiak.md) | Tank | Simple | 120 | 5 | 16 | 15% | 4% | 4,0–7,0 | Bear Ax | Stone Resistance |
| [Alexandre](alexandre.md) | Damage | Simple | 100 | 6 | 17 | 12% | 6% | 6,3–9,5 | Reckless Attack | Berserker |
| [Jay Thorden](jay.md) | Damage | Regular | 65 | 12 | 16 | 0% | 18% | 8,5–10,9 | Shocking Grasp | Thunder Strike |
| [Jonathan Gold](jonathan-gold.md) | Damage | Regular | 85 | 8 | 10 | 9% | 12% | 8,2–10,2 | Golden Pistols | Godslayer |
| [Cass](cass.md) | Damage | Complex | 80 | 15 | 14 | 6% | 18% | 8,0–11,5 | Sharpshooting | Hunter's Mark |

### Habilidades lado a lado

| Personagem | BS: dano | BS: ganho | SS | SS: custo | SS: recarga |
| --- | --- | --- | --- | --- | --- |
| Sora | 100% Power | +2 | +12% Armor para a equipe, 2 turnos | 6 | 3 |
| Kodiak | 90% Power | +1 | +4% Armor permanente em si (5 usos, devolve +1 Energy) | 3 | 1 |
| Alexandre | 100% Power, +1 RAGE | +1 | 120% Power + 10% por RAGE, gasta toda a RAGE | 3 | 1 |
| Jay | 85% Power, alvo perde 1 Energy | +3 | 80% Power + 1 por Energy restante, em todos os inimigos | 4 | 2 |
| Jonathan Gold | 6 × 50% Power | +2 | 5 × 30% Power em cada inimigo | 6 | 0 |
| Cass | 100% Power | +2 | Marca: −10 pontos de Armor e 50% de roubo de vida para ela | 4 | 2 |

### HP efetivo

Quanto dano médio o personagem aguenta antes de morrer, sem buffs: `HP ÷ ((1 − Armor) × (1 − Evasion))`, arredondado. A Evasion protege na média, mas com variância: um Acerto é desviado inteiro ou não é. A coluna "Sem Evasion" é o valor de antes da Esquiva, e "Com Evasion" vale quando o sorteio estiver implementado.

| Personagem | HP | Armor | Evasion | Sem Evasion | Com Evasion | Ganho |
| --- | --- | --- | --- | --- | --- | --- |
| Kodiak | 120 | 15% | 4% | 141 (120 ÷ 0,85) | 147 (120 ÷ 0,816) | +6 |
| Sora | 100 | 12% | 10% | 114 (100 ÷ 0,88) | 126 (100 ÷ 0,792) | +12 |
| Alexandre | 100 | 12% | 6% | 114 (100 ÷ 0,88) | 121 (100 ÷ 0,8272) | +7 |
| Jonathan Gold | 85 | 9% | 12% | 93 (85 ÷ 0,91) | 106 (85 ÷ 0,8008) | +13 |
| Cass | 80 | 6% | 18% | 85 (80 ÷ 0,94) | 104 (80 ÷ 0,7708) | +19 |
| Jay | 65 | 0% | 18% | 65 (65 ÷ 1) | 79 (65 ÷ 0,82) | +14 |

Recalcule esta tabela quando mudarem HP, Armor ou Evasion.

### Dano da BS (por alvo)

Calculado com as regras atuais. "Kodiak" é um alvo com 15% de Armor sem buffs.

| Personagem | vs 0% | vs Kodiak (15%) |
| --- | --- | --- |
| Sora | 16 | 14 |
| Kodiak | 14 | 12 |
| Alexandre | 17 | 14 |
| Jay | 14 | 12 |
| Jonathan Gold | 30 (6 × 5) | 24 (6 × 4) |
| Cass | 14 | 12 (13 se marcado por ela) |

## Pontos em aberto

- A classe `SUPPORT` existe, mas nenhum personagem a usa ainda. Ela será usada por personagens futuros.

## Implementação

Nomes e descrições são escritos em inglês nos JSONs; a tradução das descrições está em [Idiomas e tradução](../../architecture/localization.md).

- [`Character`](../../../src/features/characters/domain/Character.ts) e [`CharacterStats.ts`](../../../src/features/characters/domain/CharacterStats.ts)
- [`evasion.ts`](../../../src/features/characters/domain/evasion.ts): limites da Evasion (`EVASION_MIN`, `EVASION_MAX`).
- Dados: [`src/features/characters/data/characters/`](../../../src/features/characters/data/characters/)
- [`CharacterRepository`](../../../src/features/characters/data/characterRepository.ts): lista os personagens pela ordem de `sortOrder`.

## Validado por

- [tests/damage-and-data.test.ts](../../../tests/damage-and-data.test.ts): "dados JSON".
- [tests/characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): "habilidades dos seis personagens".
- [tests/evasion.test.ts](../../../tests/evasion.test.ts): "Evasion: atributo" e "Evasion: validação dos dados".
