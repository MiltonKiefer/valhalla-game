# Simulação de balanceamento

`npm run simulate` joga milhares de batalhas 3x3 entre bots e mostra a taxa de vitória de cada personagem. Serve para ver tendências ao mexer em números do JSON. Os bots são simples, então o resultado não substitui o teste com pessoas.

```bash
npm run simulate                                  # 5000 batalhas, com e sem Evasion
npm run simulate -- --games 20000 --matrix        # mais batalhas e o confronto de cada par
npm run simulate -- --bot focus                   # todos atacam o mesmo alvo
npm run simulate -- --help                        # todas as opções
```

## Opções

| Opção | Efeito |
| --- | --- |
| `--games N` | Batalhas por modo (padrão 5000). Mais batalhas, menos ruído. |
| `--seed N` | Mesma semente, mesmos times e sorteios. Use a mesma antes e depois de uma mudança. |
| `--bot random\|focus` | `random` é o bot do jogo ([bot.md](../features/bot/bot.md)). `focus` faz a equipe atacar o alvo marcado pela Cass ou, sem marca, o inimigo com menos HP. |
| `--bot-b` | Política só do lado B, para comparar `random` contra `focus`. |
| `--ss asap\|never` | Usar a SS assim que possível ou só a BS. |
| `--evasion on\|off\|both` | Com Evasion, sem ela ou os dois (padrão). |
| `--pool a,b,c` | Personagens sorteados. Útil para estudar só alguns. |
| `--teams overlap\|disjoint` | `overlap`: cada lado sorteia sozinho. `disjoint`: nenhum personagem aparece nos dois lados. |
| `--max-rounds N` | Passou disso, a batalha é empate (padrão 50). |
| `--set id.caminho=valor` | Altera um dado só na simulação, sem editar o JSON. Repetível. |
| `--matrix` | Taxa de vitória de cada personagem contra cada outro. |
| `--json` | Saída em JSON. |

Exemplo de teste de balanceamento, sem tocar nos arquivos:

```bash
npm run simulate -- --evasion on --set jonathan-gold.armor=0.06 --set jonathan-basic.parameters.powerMultiplier=0.4
```

Para personagens, `armor` vale `stats.armor`. O caminho precisa existir, e o resultado passa pela mesma validação dos JSONs.

## Receitas

No PowerShell, lembre do `--` depois do nome do script: sem ele o npm não repassa as opções.

```bash
# Linha de base: o jogo como está, com a margem de erro baixa
npm run simulate -- --games 20000 --evasion on --matrix

# Cass tem o foco que precisa? Compare as duas políticas
npm run simulate -- --games 10000 --evasion on --bot random
npm run simulate -- --games 10000 --evasion on --bot focus

# Quem joga focando vence quem joga aleatório? (lado A random, lado B focus)
npm run simulate -- --evasion on --bot-b focus

# A SS pesa no balanceamento? Compare com a linha de base
npm run simulate -- --evasion on --bot focus --ss never

# Efeito da Evasion: a saída mostra os dois modos lado a lado
npm run simulate -- --bot focus --evasion both

# Testar um nerf ou buff sem editar o JSON (mesma semente da linha de base)
npm run simulate -- --evasion on --bot focus --set jonathan-gold.armor=0.06
npm run simulate -- --evasion on --bot focus --set jonathan-basic.parameters.powerMultiplier=0.35
npm run simulate -- --evasion on --bot focus --set jonathan-gold.hp=75 --set jonathan-gold.armor=0.06

# Elenco sem um personagem, ou só um subgrupo
npm run simulate -- --evasion on --pool sora,kodiak,alexandre,jay,cass
npm run simulate -- --evasion on --pool jonathan-gold,cass,jay --teams overlap

# Todos os personagens, nenhum repetido entre os lados (mais limpo para comparar)
npm run simulate -- --evasion on --bot focus --teams disjoint

# O resultado é estável? Repita com sementes diferentes
npm run simulate -- --evasion on --bot focus --seed 1
npm run simulate -- --evasion on --bot focus --seed 2
npm run simulate -- --evasion on --bot focus --seed 3

# Guardar o resultado para comparar depois
npm run simulate -- --evasion on --bot focus --json > antes.json
```

Para medir o efeito de uma mudança, rode a linha de base e a variação com a **mesma semente** e as mesmas opções, alterando só uma coisa.

## Semente (`--seed`)

A semente inicia o gerador de números aleatórios da simulação. Ela decide quais times se enfrentam e todos os sorteios de cada batalha (Speed, Esquiva, alvo do bot). Não é o resultado: é o ponto de partida do sorteio.

- **Mesma semente e mesmas opções, mesmo resultado.** Dá para repetir uma simulação exata.
- **Sementes diferentes dão times e sorteios diferentes.** Servem para conferir se uma diferença é real ou sorte. Se uma tendência aparece em várias sementes, ela é confiável.
- **Valores aceitos:** inteiros de 0 em diante (`0`, `1`, `42`, `123456`). Decimais, negativos e texto dão erro. Acima de 4294967295 (2³²−1) o número "dá a volta" e repete uma semente menor, então não ganha nada.
- **Padrão:** `1`.
- **Mesma semente com `--games` diferente:** as primeiras batalhas são as mesmas. Com 20 mil, as 5 mil primeiras são as de 5 mil.
- **Com e sem Evasion** (`--evasion both`) os mesmos times se enfrentam; só muda o efeito da Evasion.
- **Mudar `--pool` ou `--teams`** muda quais times saem a cada batalha. Ao comparar variações de `--set`, `--bot`, `--ss` ou `--evasion`, mantenha todas as outras opções iguais.

Uma mudança só vale se for maior que a margem (±) e se repetir em outras sementes.

## Como ler

- **Vitórias** ficam perto de 50% quando o elenco está equilibrado. O `±` é o intervalo de confiança de 95%: diferença menor que ele é ruído.
- **1ª SS** é a rodada média em que o personagem usa a primeira SS. Mostra o ritmo de Energy.
- **Lado A e B** devem ficar perto de 50%. Se não, há um viés de lado.
- **Matriz** mostra quem ganha de quem. Um personagem com 50% geral pode perder feio de um só.

## Limites

Os bots não decidem como pessoas. No bot `random`, quem depende de foco (Cass) é prejudicado: ela marca um alvo que o resto da equipe ignora. O `focus` reduz esse efeito, mas também não é jogo humano. Compare sempre antes e depois com a mesma semente.

## Implementação

- [simulate.ts](../../scripts/simulate.ts): usa o Game Core e o `BotPlayer` sem alterá-los.
