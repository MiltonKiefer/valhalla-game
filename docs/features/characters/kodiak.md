# Kodiak

> A Goliath that is strong and tough like a Bear, able to resist a strong amount of pain in battle. His hard skin helps him defend himself and attack his foes.

| Classe | Complexidade | HP | Energy máx. | Power | Armor | Evasion | Speed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tank | Simple | 120 | 5 | 16 | 15% | 4% | 4,0–7,0 |

> **Em transição (Esquiva):** Evasion e Speed já são os valores definidos para a Esquiva. Até a etapa de Model, o JSON ainda usa a Speed 12,0–15,3 e não tem Evasion. Veja [Personagens](characters.md#hp-efetivo).

## BS: Bear Ax

| Alvo | Custo | Ganho | Recarga |
| --- | --- | --- | --- |
| Um inimigo | 0 | +1 | 0 |

Causa 90% do Power em um inimigo.

## SS: Stone Resistance

| Alvo | Custo | Ganho | Recarga | Limite |
| --- | --- | --- | --- | --- |
| Ele mesmo | 3 | +1 | 1 | 5 usos por batalha |

Aplica **Armor Boost +4% permanente** (sem duração) no próprio Kodiak. Cada uso acumula outro +4%. Como devolve 1 de Energy, o custo real é 2. São necessárias 3 BS (+1 cada) para a primeira SS; com a Energy exata, ele termina o uso com 1.

## Exemplos

- Bear Ax: 14 em alvo com 0% (14,4); 13 na Sora, com 12% (12,67).
- Armor após cada uso da Stone Resistance: 19%, 23%, 27%, 31% e 35%. Com Squire of Solamnia ativa, chega a 47%.
- Reckless Attack (Alexandre, 17) no Kodiak: 14 com a Armor base; 11 com 35%.
- É o personagem mais lento. Só passa à frente de alguém quando a Sora ou o Alexandre sorteiam Speed abaixo de 7,0, onde as faixas se sobrepõem (abaixo de 15,3 com a Speed atual do JSON).

## Implementação

- [kodiak.json](../../../src/features/characters/data/characters/kodiak.json), [kodiak-basic.json](../../../src/features/skills/data/skills/kodiak-basic.json), [kodiak-special.json](../../../src/features/skills/data/skills/kodiak-special.json)
- O limite de usos é o campo `useLimit`, verificado em [`Skill.canUse`](../../../src/features/skills/domain/Skill.ts).

## Validado por

- [characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): "Kodiak: Stone Resistance dá +4% de Armor permanente".
- [status-death-targets.test.ts](../../../tests/status-death-targets.test.ts): "status permanente nunca expira e acumula" e "respeita o limite de 5 usos".
