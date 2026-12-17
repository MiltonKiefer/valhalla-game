# Apresentação: interface, ritmo, arte e som

Esta camada não tem regras de jogo. Ela mostra o estado e os eventos do núcleo e coleta os comandos do jogador.

## Identidade visual

Inspirada em menus de RPG japoneses como Persona: painéis inclinados, cortes diagonais e alto contraste, com identidade nórdica própria.

| Token | Cor | Uso |
| --- | --- | --- |
| Noite | `#0F1733` | Fundo |
| Runa | `#1E2C5E` | Painéis |
| Ouro forjado | `#E8B53A` | Equipe do jogador, seleção, ações principais |
| Sangue | `#C8252C` | Equipe inimiga, alvos, alertas |
| Osso | `#F2EBDD` | Texto e barra de HP |
| Cinza | `#7D879F` | Texto secundário |

- **Fontes:** Big Shoulders Display (títulos, nomes, números) e Barlow Semi Condensed (texto).
- **Cores de classe:** Tank `#1F9D61`, Damage `#C8252C`, Hybrid `#A9A9B3`, Support `#3E7BD6`.
- Os tokens existem em dois lugares, que devem ficar iguais: [styles.css](../../src/ui/styles.css) (React) e [palette.ts](../../src/game/rendering/palette.ts) (Phaser).

## Telas

**Seleção:** grade de retratos à esquerda; à direita, o personagem em foco (ao passar o mouse ou focar pelo teclado) com retrato grande, barras de atributos (o maior valor do elenco enche a barra) e as duas habilidades. Embaixo, as três posições da equipe e "Iniciar batalha". No topo, à direita, o seletor de idioma **EN | PT** e os botões de música e efeitos.

Os textos citados neste documento aparecem aqui em português; no jogo eles seguem o idioma escolhido (veja [Idiomas e tradução](localization.md)).

**Batalha:** o campo (Phaser) ocupa a tela inteira e o HUD (React) fica por cima, nos cantos.
- **Topo, à esquerda:** rodada e situação. **No centro:** ordem de turno, com fichas numeradas e o Speed sorteado; a ficha de quem está agindo fica destacada. **À direita:** velocidade 1x/2x, música, efeitos, "Registro" e "Sair da batalha".
- **Embaixo:** placas da equipe (HP, Energy, recursos, Status e ação planejada) à esquerda, menu de comando do personagem selecionado no centro e botões da rodada à direita. Depois de cada ordem, o menu passa sozinho para o próximo personagem sem ação.
- **Escolha de alvo:** uma faixa sobre o campo, logo abaixo do topo do HUD, pede o alvo da habilidade ([TargetPrompt.tsx](../../src/ui/components/TargetPrompt.tsx)), e o jogador clica em um dos personagens destacados. Para cancelar: o botão da faixa, `Esc` ou um segundo clique na habilidade. Trocar de personagem e "Planejar o restante" também encerram a escolha. A faixa fica fora da área segura e não muda o tamanho dos personagens. O alvo só pode ser escolhido com mouse ou toque.
- **Registro:** painel flutuante à direita, abaixo do topo, que pode ser fechado. O estado aberto/fechado fica salvo no navegador. Enquanto aberto, ele conta como área coberta e os personagens se acomodam no espaço que sobra.

### Layout do campo e área segura

- A camada do HUD (`.hud-layer`, em [styles.css](../../src/ui/styles.css)) não captura o mouse; só os painéis capturam. Por isso o clique chega ao canvas e os personagens continuam clicáveis para escolher alvo. A área de clique de cada um cobre a moldura de alvo e a placa de nome inteiras (`CLICK_*`, em [CharacterView.ts](../../src/game/objects/CharacterView.ts)). Se dois personagens se sobrepõem, em telas muito baixas, vale o que está desenhado na frente.
- O canvas usa `Scale.RESIZE` ([createGame.ts](../../src/game/createGame.ts)): ele tem sempre o tamanho da tela, sem faixas e sem corte. Fundo, círculo rúnico e cut-in são desenhados para o tamanho atual e redesenhados quando a janela muda.
- **Área segura:** o hook [useSafeArea.ts](../../src/ui/hooks/useSafeArea.ts) mede o que o HUD cobre (faixa superior, faixa inferior e Registro aberto) e envia a `bridge.setSafeArea`. Os personagens ficam só no espaço livre, com 12 px de folga.
- [layout.ts](../../src/game/rendering/layout.ts) calcula as posições dos slots e a escala dos personagens (de 0,55 a 1,15) a partir do tamanho da tela e da área segura. É uma função pura, coberta por [battle-layout.test.ts](../../tests/battle-layout.test.ts). A formação é a mesma de antes: equipes espelhadas, com o slot 1 na ponta e os slots 0 e 2 acima e abaixo. Em telas muito baixas a escala mínima prevalece e o HUD pode cobrir parte do campo.
- Quando a área segura muda por causa do Registro, os personagens deslizam para a nova posição (`RELAYOUT_MS`); com "reduzir movimento", mudam de lugar sem animação.
- Topo responsivo: com 2020 px ou mais, a ordem de turno fica centralizada na mesma linha; entre 1760 e 2019 px ela ocupa o espaço entre o título e os controles; abaixo disso desce para uma segunda linha. Com altura de 880 px ou menos, as placas e o menu de comando ficam mais compactos.
- O layout foi pensado para desktop. Um porte para dispositivos móveis (toque, orientação, HUD próprio) ainda não existe; a área segura e o layout calculado são a base para ele.

## Ritmo da resolução

Cada turno é reproduzido em etapas, para que o jogador consiga acompanhar:

1. **Foco:** o personagem que age recebe um losango dourado e os demais escurecem.
2. **Cut-in:** uma faixa diagonal atravessa o campo com o nome do personagem e da habilidade (ouro para o jogador, sangue para o inimigo).
3. **Ação:** avanço até o alvo individual, ou um pequeno salto em habilidades de área e em si mesmo.
4. **Resultado:** números de dano Acerto a Acerto (e o total, em Ataques de vários Acertos), [desvios e Parry](#desvio-e-parry), cura, Status, perda de Energy causada por outro personagem e ganho de Energy por foco.
5. **Pausa** antes do próximo turno.

Durante a resolução, um letreiro logo abaixo do topo do HUD (o mesmo lugar do pedido de alvo) diz quem está agindo, sem antecipar o resultado. O registro recebe o turno só depois da animação.

As durações-base ficam em `BEAT`, em [BattleScene.ts](../../src/game/scenes/BattleScene.ts):

| Etapa | Duração em 1x (ms) |
| --- | --- |
| Foco no turno | 450 |
| Cut-in | 1050 |
| Pausa após a habilidade | 150 |
| Intervalo entre Acertos | 170 |
| Leitura do dano | 450 |
| Cura | 600 |
| Status aplicado | 650 |
| Status expirado | 450 |
| Perda de Energy causada por outro | 450 |
| Ganho de Energy por foco | 450 |
| Morte (após a animação) | 400 |
| Turno pulado ou cancelado | 800 |
| Fim do turno | 500 |

Em **2x** todas as durações caem pela metade. A escolha fica salva no navegador. Com a preferência do sistema "reduzir movimento", o cut-in vira um fade e investidas, tremores e escalas são desligados.

### Desvio e Parry

Cada Acerto desviado ou com Parry aparece no lugar dele na sequência. Os ajustes ficam todos em [evasionFx.ts](../../src/game/rendering/evasionFx.ts):

| Momento | O que aparece | Ajuste |
| --- | --- | --- |
| Desvio | A figura dá um passo de 34 px e volta, com 30% menos opacidade, em 150 ms. Em média, um a cada três passos é para a frente e os outros são para trás (`forwardChance`). Cabe no intervalo entre Acertos (170 ms), para não atrasar rajadas. | `DODGE_FX` |
| Texto do desvio | "ESQUIVOU" / "DODGE". Com um só Acerto, sobre a cabeça; em vários, menor e atrás do personagem, para não cobrir os números. | `DODGE_FX` e `DODGE_FX.burst` |
| Parry | Por 500 ms as animações correm a 20% da velocidade e o próximo Acerto espera. A figura brilha em dourado e "Parry!" aparece ao lado dela. | `PARRY_FX` |
| Recompensa do Parry | Depois do dano, "+5 HP" e "+1 de Energia" (só o que foi de fato ganho), por 600 ms. | `PARRY_FX.rewardMs` |

- As cores são `dodgeText`, `parryText` e `parryGlow`, em [palette.ts](../../src/game/rendering/palette.ts).
- Com "reduzir movimento", o desvio só muda a opacidade.
- O brilho são cópias douradas da arte atrás da figura. O glow por shader do Phaser processa a tela inteira e derrubava os quadros em vídeo integrado.
- A barra de HP vai direto ao valor final do Ataque, que já inclui a cura dos Parry.

## Arte dos personagens

Duas imagens estáticas por personagem, encontradas pelo nome do arquivo:

```
src/assets/characters/<id>/portrait.png   seleção, HUD e ordem de turno
src/assets/characters/<id>/battle.png     campo de batalha
```

- `portrait`: proporção 3:4 (ex.: 600×800). É recortada a partir do topo.
- `battle`: PNG transparente, personagem olhando para a **direita**, ex.: 256×320. É escalada para cerca de 132 px de altura. Os inimigos usam a imagem espelhada.
- Formatos aceitos: `.png`, `.webp`, `.jpg`.
- Sem imagem, aparece um placeholder com a inicial sobre a cor da classe.

Implementação: [characterArt.ts](../../src/assets/characterArt.ts), [Portrait.tsx](../../src/ui/components/Portrait.tsx) e [CharacterView.ts](../../src/game/objects/CharacterView.ts).

## Som

O jogo tem música de fundo e efeitos sonoros. Tudo passa por um único player (Web Audio) em [sound.ts](../../src/audio/sound.ts), usado pelo React e pelo Phaser. O Game Core não sabe que existe som: a cena reage aos mesmos `BattleEvent` das animações.

**Música** ([App.tsx](../../src/app/App.tsx) escolhe pela tela; toca em loop, com 0,6 s de transição):

| Momento | Música |
| --- | --- |
| Seleção de equipe | `music-select` |
| Batalha, inclusive depois de "Jogar de novo" | `music-battle` |
| Fim da batalha | a música para e toca `victory` ou `defeat` |

**Interface** ([uiSounds.ts](../../src/audio/uiSounds.ts) cobre todos os botões; `data-sfx` troca ou silencia o som de um botão):

| Momento | Som |
| --- | --- |
| Passar o mouse ou focar pelo teclado | `ui-hover` |
| Clique comum | `ui-click` |
| Voltar, cancelar, desfazer, fechar | `ui-back` |
| Ordem aceita (menu, campo ou "Planejar o restante") | `ui-order` |
| Ordem recusada ou equipe já completa | `ui-error` |
| "Resolver rodada" | `ui-resolve` |
| "Iniciar batalha" e "Jogar de novo" | `battle-start` |
| Escolher um personagem | `select-<personagem>` (ou `select-add`) |
| Remover um personagem | `select-remove` |

**Batalha** ([BattleScene.ts](../../src/game/scenes/BattleScene.ts)):

| Momento | Som |
| --- | --- |
| Cut-in | `cutin` |
| Execução da habilidade | `skill-<habilidade>` (ou `skill-bs` / `skill-ss`) |
| Cada Acerto que causa dano | `hit-<habilidade>` (ou `hit`), com leve variação de tom |
| Acerto desviado | `dodge`, com leve variação de tom |
| Parry / recompensa do Parry | `parry` / `heal` (ou `energy-gain`, se só ganhou Energy) |
| Cura | `heal` |
| Status aplicado / expirado | `status-<status>` (ou `status`) / `status-expired` |
| Perda de Energy causada por outro | `energy-drain` |
| Ganho de Energy por foco (+1 Energy no personagem focado) | `energy-gain` |
| Turno pulado ou cancelado | `skip` |
| Morte | `death` |
| Fim da batalha | `victory` ou `defeat` |

- Há dois botões, na seleção e na batalha: música e efeitos. Cada escolha fica salva no navegador.
- A música toca mais baixa que os efeitos (0,4 contra 0,7), para não encobrir os golpes.
- O navegador só libera áudio depois do primeiro clique ou tecla; antes disso o jogo é mudo.
- A velocidade 2x aproxima os efeitos, mas não muda o tom nem a duração deles, nem a música.

**Arquivos:** cada som é um arquivo encontrado pelo nome. Convenção de nomes, geração por script e uso de áudio externo: [Como adicionar conteúdo](../guidelines/adding-content.md#som).

Implementação: [sound.ts](../../src/audio/sound.ts), [uiSounds.ts](../../src/audio/uiSounds.ts), [soundFiles.ts](../../src/assets/soundFiles.ts) e [SoundToggle.tsx](../../src/ui/components/SoundToggle.tsx).

## Validação

Só as traduções e os textos do registro têm teste automatizado ([i18n.test.ts](../../tests/i18n.test.ts)). O resto se valida jogando: `npm run dev`, monte uma equipe e resolva algumas rodadas em 1x e 2x, com música e efeitos ligados, nos dois idiomas.
