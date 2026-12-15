# Sora Yamano

> A simple and balanced Warrior with plenty of combat experience. Sora is able to attack, defend and assist the team with her skills, while keeping herself in combat for longer than others.

| Classe | Complexidade | HP | Energy máx. | Power | Armor | Evasion | Speed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hybrid | Simple | 100 | 10 | 16 | 12% | 10% | 6,0–8,5 |

> **Em transição (Esquiva):** Evasion e Speed já são os valores definidos para a Esquiva. Até a etapa de Model, o JSON ainda usa a Speed 15,0–18,0 e não tem Evasion. Veja [Personagens](characters.md#hp-efetivo).

## BS: Sacred Weapon

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Um inimigo | 0 | +2 | 0 |

Causa 100% do Power em um inimigo.

## SS: Squire of Solamnia

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Todos os aliados, incluindo ela | 6 | 0 | 3 |

Aplica **Armor Boost +12%** em toda a equipe viva, com duração 2 contada nos turnos da Sora. O buff vale desde a aplicação até o fim do turno da Sora duas rodadas depois (veja [Duração de Status](../../game-rules/status-duration.md)). Vários Armor Boost se somam.

## Exemplos

- Sacred Weapon: 16 de dano em alvo com 0%; 14 em Kodiak (16 × 0,85 = 13,6).
- Squire of Solamnia deixa a equipe com: Sora 24%, Kodiak 27%, Jay 12%.
- Reckless Attack (Alexandre, 17) na Sora: 15 sem o buff (14,96), 13 com o buff (12,92).
- São necessárias 3 BS para juntar os 6 de Energy da SS.

## Implementação

- [sora.json](../../../src/features/characters/data/characters/sora.json), [sora-basic.json](../../../src/features/skills/data/skills/sora-basic.json), [sora-special.json](../../../src/features/skills/data/skills/sora-special.json), Status [armor-boost.json](../../../src/features/statuses/data/statuses/armor-boost.json)

## Validado por

- [characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): "Sora: BS causa 100% do Power e reduz pelo Armor".
- [status-death-targets.test.ts](../../../tests/status-death-targets.test.ts): "duração de Status" (usa a Squire of Solamnia).
- [rounding-and-armor.test.ts](../../../tests/rounding-and-armor.test.ts): "buffs de Armor somam".
