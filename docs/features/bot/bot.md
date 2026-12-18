# Bot

**Regra:** o bot é deliberadamente simples. Para cada personagem apto da equipe:

1. Usa a SS se ela estiver disponível agora.
2. Senão, usa a BS.
3. Se a habilidade exige alvo, sorteia um entre os válidos.

O bot planeja no início de cada rodada, logo depois do sorteio de Speed. Ele não conhece as escolhas do jogador.

## Usos

- **Equipe inimiga:** sempre controlada pelo bot.
- **"Planejar o restante":** aplica a mesma política aos personagens do jogador que ainda não têm ação.
- **Equipe do bot:** 3 personagens distintos sorteados entre os 6 (veja [teams](../teams/teams.md)).

## Exemplos

- Kodiak com 3 de Energy e a Stone Resistance fora de recarga: usa a Stone Resistance.
- Sora com 5 de Energy: usa Sacred Weapon em um inimigo sorteado. Com 6, usa a Squire of Solamnia.
- Personagem atordoado: o bot não planeja nada para ele.

## Pontos em aberto

- Sem avaliação tática: não considera a Evasion do alvo e usa a SS mesmo quando ela é pouco útil (ex.: Hunter's Mark em um alvo que outro inimigo vai derrubar).

## Implementação

- Para estudar o balanceamento com bots, veja [simulation.md](../../guidelines/simulation.md).

- [BotPlayer.ts](../../../src/features/bot/domain/BotPlayer.ts)
- [`BattleManager.startRound` e `autoPlanPlayer`](../../../src/features/battle/domain/BattleManager.ts)

## Validado por

- [tests/characters-bot-simulation.test.ts](../../../tests/characters-bot-simulation.test.ts): "bot inimigo" e "batalha completa".
