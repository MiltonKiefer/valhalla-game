# Dano e Armor

**Regra:** o dano de cada Acerto que não é [desviado](evasion.md) é `hitDamage − hitDamage × armor`, arredondado conforme [Arredondamento](rounding.md). Ataque e Acerto têm sentido preciso: veja [Ataques e Acertos](attacks-and-hits.md). Armor é uma fração entre 0 e 1. Todos os modificadores de Armor são **somados em pontos percentuais**, nunca multiplicados. A penetração de Armor nunca deixa a Armor do alvo negativa.

## Cálculo passo a passo

Antes de tudo, cada Acerto sorteia a [Esquiva](evasion.md). Desvio e Parry causam 0 de dano e pulam os passos 3 e 4. Os exemplos desta página supõem que o golpe acertou.

1. **Dano bruto do Acerto (`hitDamage`):** `Power × (multiplicador + bônus por recurso) + Energy atual × dano fixo por Energy`.
   - O bônus por recurso existe no Berserker do Alexandre (+0,1 por RAGE).
   - O dano fixo por Energy existe no Thunder Strike do Jay (+1 por Energy).
2. **Armor efetiva:** `max(0, Armor do alvo − penetração do atacante)`.
   - A Armor do alvo já inclui os buffs ativos (ex.: base 15% + Squire of Solamnia 12% = 27%) e fica limitada ao intervalo de 0 a 1.
3. **Dano final do Acerto (`finalDamage`):** `hitDamage − hitDamage × Armor efetiva`, arredondado. Ataques de vários Acertos repetem este passo para cada Acerto.
4. **Aplicação:** cada Acerto tira no máximo o HP restante do alvo. Se o alvo morre, os Acertos seguintes não acontecem. Um Parry no meio do Ataque cura o alvo na hora, antes do próximo Acerto. A soma dos Acertos é o dano total do Ataque (`attackDamage`).
5. **Roubo de vida:** se o alvo tem uma marca do atacante com roubo de vida, o atacante cura `attackDamage × fração`, arredondado. Sem dano, não há cura.

## Exemplos

| Situação | Conta | Dano |
| --- | --- | --- |
| Sora (Power 16) BS em alvo com 0% | 16 × 1,0 | 16 |
| Sora BS em Kodiak (15%) | 16 − 16 × 0,15 = 13,6 | 14 |
| Kodiak com Squire of Solamnia (15% + 12% = 27%) recebendo 16 | 16 − 16 × 0,27 = 11,68 | 12 |
| Cass (Power 14) BS em Kodiak sem marca | 14 − 14 × 0,15 = 11,9 | 12 |
| Cass BS em Kodiak marcado por ela | Armor 15% − 10% = 5% → 14 − 14 × 0,05 = 13,3 | 13 |
| Cass BS em alvo marcado com 6% | Armor 6% − 10% → 0, nunca −4% → 14 | 14 |
| Cass BS em alvo marcado com 40% | Armor 40% − 10% = 30% → 14 × 0,70 = 9,8 | 10, e Cass cura 5 |

## Decisão

- **Fórmula:** veio do plano original e não mudou.
- **Armor aditiva (fase 2):** na POC, Hunter's Mark reduzia 15% *do valor* da Armor (40% virava 34%). Depois passou a subtrair 15 *pontos* e, no rebalanceamento de dezembro de 2026, 10 *pontos* (40% vira 30%; 15% vira 5%; 10% ou menos vira 0). Assim, todos os modificadores de Armor se comportam do mesmo jeito e o resultado é fácil de prever.
- **Sem Armor negativa:** a penetração existe para ignorar defesa, não para fazer o alvo receber mais dano que o dano bruto do Acerto.

## Implementação

- [`calculateFinalDamage` e `effectiveArmor`](../../src/features/characters/domain/damage.ts)
- [`applyDamage`](../../src/features/skills/domain/effects.ts): `hitDamage`, sorteio de Esquiva, Acertos, `attackDamage`, morte e roubo de vida.
- [`Character.armor`](../../src/features/characters/domain/Character.ts): base + soma dos modificadores de Status, limitada entre 0 e 1.
- [`getAttackerModifiers`](../../src/features/statuses/domain/Status.ts): soma penetração e roubo de vida das marcas aplicadas pelo próprio atacante.

## Validado por

- [tests/rounding-and-armor.test.ts](../../tests/rounding-and-armor.test.ts): "Armor aditiva".
- [tests/damage-and-data.test.ts](../../tests/damage-and-data.test.ts): "fórmula de dano".
- [tests/combat-core.test.ts](../../tests/combat-core.test.ts): "dano com armor" (HP nunca fica negativo).
- [tests/evasion.test.ts](../../tests/evasion.test.ts): desvio e Parry sem dano, e roubo de vida sem dano.
- [tests/characters-bot-simulation.test.ts](../../tests/characters-bot-simulation.test.ts): exemplos por personagem.
