# Valhalla --- Plano de Arquitetura e Desenvolvimento da POC

> **Situação:** a POC foi concluída e o projeto está na fase 2 ("de POC
> para jogo"). Este documento registra a intenção original e as decisões
> tomadas desde então (seção 14). As regras como estão implementadas
> ficam em [docs/game-rules/](../game-rules/) e
> [docs/features/](../features/); em caso de dúvida, elas valem sobre o
> texto original abaixo.

## 1. Objetivo

Construir uma prova de conceito jogável de **Valhalla**, um RPG tático
2D por turnos, com combate de equipes 3 contra 3.

A POC deve validar o ciclo central de combate e estabelecer uma
arquitetura simples de expandir ou modificar. O foco inicial é a
jogabilidade e a consistência das regras, não a quantidade de conteúdo
ou o acabamento visual.

## 2. Princípios arquiteturais

- **Feature-first:** organizar o código por funcionalidades do
  domínio.
- **Lógica em TypeScript, dados em JSON:** regras e comportamentos
  ficam no código; atributos-base e configurações de personagens e
  habilidades ficam em arquivos de dados.
- **Composição antes de herança:** personagens combinam atributos,
  habilidades e status sem exigir subclasses para cada variação.
- **Reutilização com responsabilidade:** comportamentos genéricos são
  implementados uma vez; abstrações só são criadas quando há um caso
  real de reutilização.
- **Game Core independente:** as regras de combate não dependem de
  React, Phaser ou da interface.
- **Testabilidade:** regras importantes devem poder ser testadas sem
  iniciar o jogo visual.
- **Idioma do código:** nomes de variáveis, propriedades, funções,
  classes, arquivos e identificadores serão escritos em inglês. A
  documentação explicativa pode permanecer em português.
- **Escopo incremental:** implementar primeiro o ciclo básico e
  adicionar complexidade apenas quando a etapa anterior estiver
  estável.

## 3. Tecnologias

| Tecnologia | Responsabilidade                                           |
| ---------- | ---------------------------------------------------------- |
| TypeScript | Linguagem principal e lógica do jogo                       |
| React      | Menus, seleção de equipe, HUD e interface                  |
| Phaser     | Campo de batalha, personagens, animações e efeitos visuais |
| Vite       | Ambiente de desenvolvimento e build                        |
| Vitest     | Testes unitários e de integração do Game Core              |
| JSON       | Dados configuráveis de personagens e habilidades           |

O projeto será desenvolvido no VS Code. A POC será single-player, sem
backend ou multiplayer.

## 4. Arquitetura em alto nível

O projeto terá três partes principais:

1.  **Game Core:** domínio e regras do jogo. Não conhece React nem
    Phaser.
2.  **Interface React:** telas, menus, informações e comandos do
    jogador.
3.  **Camada Phaser:** representação visual da batalha e reprodução de
    eventos visuais.

A interface e o Phaser consomem informações e enviam comandos ao Game
Core. Nenhuma regra essencial de combate deve existir exclusivamente na
camada visual.

```text
React (menus, HUD e comandos)
          |
          v
       Game Core <------> Dados JSON
          |
          v
Phaser (campo, sprites e animações)
```

## 5. Organização de pastas

A estrutura abaixo é a implementada. Ela pode ser ajustada conforme as
funcionalidades evoluírem.

```text
src/
├── app/App.tsx                 navegação e erro de dados
├── features/                   Game Core
│   ├── characters/             domain/, data/characters/*.json, index.ts
│   ├── skills/                 domain/ (Skill, SkillExecutor, effects, targeting), data/skills/*.json
│   ├── statuses/               domain/ (Status, StatusManager), data/statuses/*.json
│   ├── battle/                 domain/ (Battle, BattleManager, TurnManager, ActionQueue, BattleSnapshot)
│   ├── teams/                  domain/Team.ts
│   ├── bot/                    domain/BotPlayer.ts
│   └── gameData/               carregamento e validação dos JSONs
├── game/                       Phaser: bridge, scenes, objects, rendering
├── ui/                         React: screens, components, hooks, styles.css
├── assets/                     characterArt.ts e characters/<id>/ (imagens)
├── shared/                     types (eventos), constants, utils (Rng, arredondamento)
└── main.tsx

tests/                          Vitest (Game Core)
docs/                           documentação de regras e arquitetura
```

**Observação:** `features/` contém as regras e os dados de cada domínio;
os JSONs ficam dentro de cada feature (`src/features/.../data`) e são
carregados por repositórios tipados. `game/` contém a integração visual
com Phaser e `ui/` a interface React. `shared/` guarda apenas elementos
realmente compartilhados. Detalhes em
[overview.md](overview.md).

## 6. Modelo híbrido: TypeScript + JSON

### 6.1 O que fica em TypeScript

- Classes e contratos genéricos.
- Regras de combate.
- Cálculos de dano, cura, custo e velocidade.
- Execução das habilidades.
- Aplicação, duração e remoção de status.
- Gerenciamento de turnos e condições de vitória.
- Comportamentos especiais que não possam ser descritos apenas por
  configuração.

### 6.2 O que fica em JSON

- Identidade do personagem.
- Nome, descrição, classe e atributos-base.
- Identificadores das habilidades disponíveis.
- Nome, descrição, categoria, custo, ganho de energia e cooldown das
  habilidades.
- Parâmetros numéricos e referências aos comportamentos que serão
  executados.

Exemplo ilustrativo de personagem:

```json
{
  "id": "sora",
  "name": "Sora",
  "class": "TODO",
  "stats": {
    "hp": 100,
    "energy": 10,
    "power": 20,
    "armor": 0.05,
    "speed": {
      "min": 10,
      "max": 15
    }
  },
  "skills": ["sora-basic", "sora-special"]
}
```

Os números acima são apenas ilustrativos, não valores oficiais do
personagem. Neste exemplo, `armor` usa uma fração: `0.05` representa 5%
de armadura.

Exemplo ilustrativo de habilidade:

```json
{
  "id": "sora-basic",
  "name": "Basic Skill",
  "category": "BS",
  "energyCost": 0,
  "energyGain": 1,
  "cooldown": 0,
  "executor": "damage",
  "parameters": {
    "powerMultiplier": 0.9
  }
}
```

Os JSONs devem ser convertidos para tipos TypeScript ao serem
carregados. Também será necessário validar os dados na inicialização
para detectar campos ausentes, IDs duplicados ou referências a
habilidades inexistentes. A validação pode começar simples e ganhar uma
biblioteca específica se a necessidade aparecer.

### 6.3 Por que esse modelo

Os valores-base ficam centralizados em um único lugar. Ajustar HP,
Power, Armor, Speed, custo ou multiplicadores não exige modificar a
implementação da classe `Character` ou da habilidade. A lógica só muda
quando surge um comportamento novo.

## 7. Entidades e responsabilidades

### Character

Representa uma instância de personagem durante uma batalha.

Responsabilidades: - Manter atributos-base e valores atuais, como HP e
Energy. - Referenciar habilidades disponíveis. - Manter os status
ativos. - Receber dano, cura e alterações de atributos. - Indicar se
está vivo e apto a agir.

Os dados de configuração do personagem não devem ser confundidos com seu
estado durante uma batalha. O JSON define a configuração-base; a
instância `Character` mantém o estado mutável daquela partida.

### Skill

Representa uma habilidade utilizável por um personagem.

Responsabilidades: - Definir custo, ganho de energia, cooldown e
categoria (BS ou SS). - Verificar se pode ser utilizada. - Definir o
tipo de alvo: um aliado, um inimigo, todos os aliados ou todos os
inimigos (e, desde a implementação, o próprio usuário: `Self`). -
Receber um contexto de execução com usuário, alvo(s) e
estado da batalha. - Solicitar a aplicação dos efeitos correspondentes.

Ao selecionar uma habilidade que exige um alvo individual, a interface
apresenta apenas os alvos válidos para aquela habilidade. Habilidades
que atingem todos os aliados ou todos os inimigos não exigem seleção
manual de alvo.

Habilidades comuns devem utilizar executores genéricos configuráveis.
Classes ou executores especializados serão criados quando uma habilidade
tiver uma regra realmente exclusiva. Assim, não será necessário criar
uma classe quase idêntica para cada habilidade.

### Status

Representa uma condição aplicada a um personagem, como Stun, Shield,
Curse ou alteração de atributo.

Responsabilidades: - Definir duração e intensidade. - Identificar se é
positivo ou negativo. - Ativar seus efeitos imediatamente quando a
habilidade que o aplica for executada. - Controlar expiração e remoção
de acordo com o turno do personagem que aplicou o Status.

**Regra de duração:** o contador de duração não diminui no momento da
aplicação. Ele só diminui quando o personagem que aplicou aquele Status
termina cada um de seus turnos nas rodadas subsequentes (a contagem
acontece no final do turno). Assim, a duração é contada a partir dos
próximos turnos do aplicador, e não a partir do instante em que o Status
foi aplicado.

### Effect

Representa uma operação que altera o estado do jogo, como: - Causar
dano. - Recuperar HP. - Conceder Shield. - Alterar atributos. - Aplicar
ou remover Status. - Modificar Energy.

É importante distinguir **Status** de **Effect**: um Effect pode
acontecer imediatamente; um Status representa uma condição que permanece
ativa por determinado período ou até uma condição de remoção.

### Battle / TurnManager

Responsáveis por: - Manter as equipes e o estado da batalha. - Preparar
a ordem de ações. - Controlar o ciclo dos turnos. - Solicitar a execução
das ações. - Verificar vitória e derrota.

A lógica de batalha não deve ficar dentro de `Character`, `Skill` ou de
uma cena Phaser.

## 8. Regras iniciais da POC

### Combate

- Equipes de 3 contra 3.
- Seleção de equipe antes da batalha.
- Cada personagem possui sua própria Energy, que começa a batalha em
  0; o atributo `energy` é o máximo.
- Dano, cura, HP e Energy são sempre inteiros (seção 13).
- Cada personagem possui BS e SS.
- BS gera Energy; SS consome Energy.
- O Speed é sorteado dentro do intervalo do personagem a cada rodada.
- A ordem sorteada é exibida antes da resolução das ações, permitindo
  que o jogador adapte suas escolhas.
- Em caso de empate de Speed, a ordem é sorteada aleatoriamente entre
  os personagens empatados.
- As ações são resolvidas seguindo a ordem definida.
- A fórmula de dano é
  `finalDamage = hitDamage - (hitDamage * armor)`. O valor de
  `armor` é uma fração entre `0` e `1` (por exemplo, `0.25` representa
  25% de redução). O dano final não pode ser inferior a zero.
- Modificadores de Armor são somados em pontos percentuais; a
  penetração de Armor nunca deixa a Armor negativa (seção 13).
- Cooldowns não diminuem no turno em que a habilidade é ativada. A
  redução começa no turno seguinte do personagem que utilizou a
  habilidade e ocorre ao final desse turno.
- Um Status é aplicado imediatamente quando a habilidade é executada.
  Seu contador não diminui na aplicação; a duração só é reduzida
  no final de cada turno do personagem que aplicou o Status, em
  rodadas subsequentes.
- Quando um personagem morre, todos os seus Status ativos são
  removidos e somente o Status `Death` permanece. Todas as ações ainda
  planejadas por esse personagem são canceladas.
- Cada habilidade define seu tipo de alvo: `SingleAlly`,
  `SingleEnemy`, `AllAllies`, `AllEnemies` ou `Self`.
- Para habilidades com alvo individual, a interface apresenta as
  opções válidas para seleção. Habilidades que afetam uma equipe
  inteira não exigem escolha manual.
- A batalha termina quando uma das equipes não possui personagens
  aptos a continuar.

### Ações do jogador

O jogador escolhe as ações dos personagens antes da resolução da rodada.
A implementação deve separar a etapa de planejamento da etapa de
execução, para que as escolhas possam ser revistas conforme as regras da
rodada.

### Bot inimigo

A IA inicial será deliberadamente simples: - Escolhe BS por padrão. -
Escolhe SS quando estiver disponível e puder ser utilizada. - Seleciona
aleatoriamente um alvo válido quando necessário.

A seleção de alvos acontece durante o planejamento da ação. A lista
apresentada respeita o tipo de alvo da habilidade e inclui somente
personagens válidos naquele momento. A validade do alvo individual
também é verificada no momento da execução. Se o alvo morrer antes da
resolução, a ação é cancelada, sem redirecionamento automático nesta
POC.

Se o personagem que planejou uma ação morrer antes de executá-la, sua
ação é cancelada. Ela não é transferida para outro personagem nem
executada após a morte do usuário.

## 9. Escopo funcional

### Incluído na POC

- Batalha 3v3 single-player.
- Seleção de equipe com seis personagens:
  - Sora
  - Kodiak
  - Alexandre
  - Jay
  - Jonathan Gold
  - Cass
- Atributos HP, Energy, Power, Armor e Speed.
- Speed aleatório dentro do intervalo configurado; em caso de empate,
  a ordem entre os personagens empatados é sorteada aleatoriamente.
- Fórmula de dano: `damage = hitDamage - (hitDamage * armor)`. O
  valor de `armor` será representado como fração entre `0` e `1` (por
  exemplo, `0.25` equivale a 25%).
- Cooldowns são reduzidos no final do turno posterior à ativação da
  habilidade. O turno em que a habilidade foi ativada não reduz seu
  próprio cooldown.
- Status é aplicado imediatamente quando a habilidade é executada. Sua
  duração só é reduzida no final de cada turno do personagem que
  aplicou o Status, em rodadas posteriores.
- Ao morrer, o personagem perde todos os Status ativos e passa a ter
  somente o Status `Death`. Todas as ações ainda planejadas por esse
  personagem são canceladas.
- Habilidades podem ter como alvo um aliado individual, um inimigo
  individual, todos os aliados ou todos os inimigos. A interface
  solicita escolha somente para alvos individuais.
- Habilidades BS e SS.
- Energia individual por personagem.
- Cooldowns quando definidos para as habilidades.
- Sistema reutilizável de Effects e Status.
- Bot inimigo básico.
- Condições de vitória e derrota.
- Interface de batalha funcional e representação visual em Phaser.
- Fase 2: valores inteiros, Armor aditiva, identidade visual própria,
  resolução em ritmo legível (1x/2x) e arte estática por personagem
  (seção 14).

### Fora do escopo inicial

- Passive Skills (PS).
- Tactical Skills (TS).
- Multiplayer ou backend.
- Campanha, inventário, equipamentos ou progressão.
- Sistema completo de precisão, esquiva e crítico.
- IA avançada.
- Animações e arte final para todo o conteúdo (a fase 2 aceita duas
  imagens estáticas por personagem; sem elas, há placeholders).

PS e TS ficam como evolução posterior, sem impedir que a arquitetura
permita adicioná-los.

## 10. Etapas de desenvolvimento

### Etapa 1 --- Fundação do projeto

- Criar projeto React + TypeScript + Vite.
- Instalar e configurar Phaser.
- Configurar Vitest.
- Definir convenções de código, imports e organização por feature.
- Criar a primeira cena de teste do Phaser.
- Garantir que React e Phaser possam coexistir sem acoplar as regras
  do jogo à interface.

**Critério de conclusão:** aplicação executa, React renderiza a
interface e Phaser renderiza uma cena independente.

### Etapa 2 --- Domínio e dados

- Criar os tipos e contratos de Character, Skill, Status, Effect e
  Battle.
- Implementar carregamento dos JSONs.
- Implementar validação das configurações.
- Cadastrar os seis personagens e suas habilidades BS/SS com base nos
  dados aprovados do projeto.
- Criar instâncias de personagens a partir das configurações.

**Critério de conclusão:** carregar os dados e instanciar os seis
personagens sem depender do Phaser ou React.

### Etapa 3 --- Núcleo do combate

- Implementar gerenciamento de equipes.
- Implementar HP, Energy, Power e Armor.
- Implementar custos, ganhos de energia e cooldowns.
- Implementar execução de habilidades.
- Implementar cálculo e aplicação de dano e cura.
- Implementar sorteio de Speed e ordenação das ações.
- Implementar condições de vitória e derrota.

**Critério de conclusão:** executar uma batalha simulada por testes, sem
interface gráfica.

### Etapa 4 --- Effects e Status

- Implementar estrutura genérica de Effects.
- Implementar aplicação e gerenciamento de Status.
- Implementar duração, intensidade, momento de ativação e expiração.
- Adicionar os efeitos necessários às habilidades dos seis
  personagens.

**Critério de conclusão:** habilidades conseguem aplicar efeitos
imediatos e condições temporárias sem lógica duplicada entre
personagens.

### Etapa 5 --- Fluxo de batalha e bot

- Implementar planejamento das ações do jogador.
- Implementar seleção de alvos.
- Implementar bot com a política simples definida.
- Tratar personagens derrotados e alvos inválidos.
- Exibir a ordem de Speed antes da resolução.

**Critério de conclusão:** uma batalha completa pode ser jogada contra o
bot.

### Etapa 6 --- Interface e integração visual

- Criar tela de seleção de equipe.
- Criar layout de batalha e HUD.
- Exibir HP, Energy, habilidades, cooldowns e status.
- Integrar comandos da interface ao Game Core.
- Integrar estado e eventos do combate à representação Phaser.
- Adicionar feedback visual básico para ações e efeitos.

**Critério de conclusão:** o jogador consegue iniciar, acompanhar e
concluir uma batalha pela interface.

### Etapa 7 --- Testes, balanceamento e estabilização

- Testar cálculos e regras de combate.
- Testar casos-limite: personagem derrotado, energia insuficiente,
  cooldown ativo, stun, alvo inválido e empate de Speed.
- Revisar dados e balanceamento dos personagens.
- Corrigir inconsistências de interface e execução.
- Documentar como adicionar personagens, habilidades e status.

**Critério de conclusão:** POC estável, jogável do início ao fim e com
fluxo documentado para adicionar conteúdo.

## 11. Estratégia de testes

Priorizar testes unitários no Game Core:

- Fórmula de dano e redução por Armor, incluindo o limite mínimo de zero.
- Consumo e geração individual de Energy.
- Regras de disponibilidade de Skill.
- Cooldowns, garantindo que não diminuam no turno de ativação.
- Sorteio e ordenação de Speed, incluindo desempate aleatório.
- Aplicação imediata de Status e redução de duração apenas nos turnos subsequentes do aplicador.
- Remoção de todos os Status na morte, mantendo somente `Death`.
- Cancelamento das ações planejadas de um personagem que morreu.
- Filtros de alvos individuais e alvos de equipe.
- Cancelamento de ação quando o alvo individual morre antes da execução.
- Condições de vitória e derrota.
- Comportamento do bot.

Testes de interface e Phaser podem ser adicionados conforme a integração
avançar. A regra central é: **uma mudança visual não deve exigir
alterações nos testes das regras de combate**.

## 12. Critérios gerais de sucesso

A POC será considerada concluída quando:

1.  O jogador selecionar três personagens entre os seis disponíveis.
2.  O bot formar uma equipe adversária.
3.  Cada rodada sortear e apresentar a ordem de Speed.
4.  O jogador planejar ações para seus personagens.
5.  O bot selecionar ações automaticamente.
6.  As ações forem executadas corretamente, respeitando custos, cooldowns, alvos e status.
7.  A batalha terminar com vitória ou derrota.
8.  Os valores-base puderem ser ajustados nos JSONs sem modificar a lógica das classes.
9.  Novos personagens e habilidades puderem ser adicionados sem reescrever o sistema de combate.

## 13. Regras definidas e convenções do projeto

As decisões abaixo estão fechadas para a POC e devem orientar a
implementação:

### Dano e Armor

O dano final será calculado pela fórmula:

```ts
const finalDamage = hitDamage - hitDamage * armor;
```

`armor` será armazenado como uma fração entre `0` e `1`. Por exemplo, `0.25` representa 25% de redução. O resultado não deve ser negativo; a implementação deve limitar o dano mínimo a zero.

### Valores inteiros e arredondamento

Dano, cura, HP e Energy são sempre inteiros. Um valor quebrado é
arredondado para cima quando a primeira casa decimal é 5 ou mais, e para
baixo nos demais casos (14,3 → 14; 14,5 → 15). Um valor maior que zero
nunca é arredondado para zero (0,3 → 1). Ataques de vários Acertos
arredondam cada Acerto separadamente. Detalhes em
[rounding.md](../game-rules/rounding.md).

### Armor aditiva e penetração

Todas as alterações de Armor são somadas em pontos percentuais, nunca
multiplicadas:

> Kodiak (15%) com Squire of Solamnia (+12%) fica com 27%.

A penetração subtrai pontos:

> Hunter's Mark (10) contra Kodiak (15%) resulta em 15 − 10 = 5%, e contra Armor de 10% ou menos a Cass ignora toda a armadura.

A penetração nunca deixa a Armor negativa: o objetivo é ignorar defesa, não reduzi-la abaixo de zero. Detalhes em [damage-and-armor.md](../game-rules/damage-and-armor.md).

### Esquiva (`EVASION`) --- em implementação

Decisões fechadas no planejamento da Esquiva (dez. 2026). O código ainda
não as implementa; o andamento está em "Próximas implementações
planejadas" (seção 14).

- **Valor:** inteiro em pontos percentuais, de 0 a 99 (`"evasion": 18`
  = 18%), diferente da Armor, que é fração. A Evasion efetiva é a base
  somada aos modificadores (nunca multiplicados), arredondada com
  `roundGameValue` e limitada entre 0 e 99.
- **Sorteio por Acerto:** cada Acerto de um Ataque sorteia um inteiro de
  1 a 100 pelo `Rng` injetado. Com `rolagem > Evasion`, o golpe acerta e
  causa dano normalmente (Armor e arredondamento). Com
  `rolagem < Evasion`, o golpe é desviado. Com `rolagem == Evasion`, o
  resultado é um **Parry**. A chance total de desviar é exatamente igual
  à Evasion, e o Parry tem sempre 1% de chance.
- **Evasion 0:** o Acerto não sorteia nada e sempre acerta. Golpes
  marcados como não desviáveis também não sorteiam.
- **Parry:** é uma esquiva perfeita. O alvo desvia o golpe e ganha
  +1 de Energy e +5 de HP, respeitando os máximos. Vale por Acerto, sem
  limite: várias balas do Jonathan podem gerar vários Parry. Os números
  são de teste e ficam em constantes do Core, fáceis de ajustar. O Parry
  não é "ser acertado" e não conta para a Energy por foco.
- **Efeitos dependem do acerto:** por padrão, os efeitos de um Ataque
  só acontecem no alvo que sofreu pelo menos um Acerto. Atordoamento,
  dreno de Energy, roubo de vida e ganho de RAGE entram nessa regra. Uma
  habilidade pode declarar explicitamente uma exceção.
- **Custos são pagos na ativação:** custo de Energy e recursos
  consumidos (a RAGE gasta pelo Berserker) são pagos ao usar a
  habilidade, acerte ou não.
- **Ganho de Energy exige acerto:** em um Ataque (BS ou SS), o
  `energyGain` só é recebido se pelo menos um Acerto acertar algum alvo.
  Habilidades que não são Ataques (como a Stone Resistance) não sorteiam
  Esquiva e recebem o ganho normalmente.
- **Nome:** "Parry" nos dois idiomas, até nova definição. O atributo é
  "Evasion" em inglês e "Esquiva" em português.
- **Sem sorteio fora de Ataques:** buffs e habilidades que não são
  Ataques (Squire of Solamnia, Stone Resistance, Hunter's Mark) ignoram
  a Evasion.
- **Golpes não desviáveis:** a estrutura fica pronta para uma habilidade
  declarar Acertos que não podem ser desviados, mas nenhuma habilidade
  atual usa isso.

### Empate de Speed

Como Speed é um valor flutuante sorteado dentro do intervalo do
personagem, empates devem ser raros. Se ocorrerem, a ordem será sorteada
aleatoriamente apenas entre os personagens empatados.

### Cooldown

O cooldown não é reduzido no mesmo turno em que a habilidade é ativada.
A contagem começa a avançar no turno seguinte do personagem que utilizou
a habilidade.

Exemplo: se uma habilidade com cooldown 1 for usada no turno atual, ela
permanece em cooldown durante o restante desse turno. O contador é
reduzido ao final do próximo turno desse personagem.

### Duração de Status

O Status produz efeito imediatamente quando a habilidade é executada na
ordem de combate. Entretanto, seu contador de duração não diminui na
aplicação. A duração só é reduzida no **final** de cada turno do
personagem que aplicou o Status, em rodadas subsequentes. Uma duração N
cobre N turnos completos do aplicador: a Hunter's Mark (2) garante dois
turnos marcados da Cass.

### Status de aplicador morto

Como a duração é contada nos turnos do aplicador, um Status cujo
aplicador morreu nunca expiraria. Nesse caso, ele passa a perder 1 de
duração no início de cada rodada.

### Morte e ações planejadas

Quando um personagem morre: - Todas as ações ainda planejadas por ele
são canceladas. - Todos os Status ativos são removidos. - O único Status
que permanece associado a ele é `Death`. - O personagem não pode
executar novas ações.

### Seleção de alvos

Cada habilidade define seu tipo de alvo: - `SingleAlly`: um aliado. -
`SingleEnemy`: um inimigo. - `AllAllies`: todos os aliados. -
`AllEnemies`: todos os inimigos. - `Self`: o próprio usuário (adicionado
na implementação para a Stone Resistance do Kodiak; não exige seleção).

Para habilidades individuais, a interface apresenta as opções válidas
para seleção. Habilidades de alvo em equipe são executadas sem seleção
manual.

A validade do alvo também é verificada no momento da execução. Se o alvo
individual selecionado tiver morrido antes da ação ser resolvida, a ação
é cancelada, sem redirecionamento automático nesta POC.

### Convenções de idioma

Todo o código será escrito em inglês: nomes de classes, variáveis,
propriedades, métodos, funções, arquivos, identificadores de Status e
tipos de alvo. Por exemplo: `Character`, `Skill`, `Status`, `Death`,
`SingleAlly`, `SingleEnemy`, `AllAllies`, `AllEnemies`, `hitDamage` e
`finalDamage`.

A documentação do projeto pode continuar em português. Esses padrões
devem ser aplicados desde a fundação do repositório para evitar
inconsistências.

## 14. Fase 2: de POC para jogo

Depois de validar a POC, o projeto passou a priorizar a experiência de
jogo. Decisões tomadas:

| Tema                       | Decisão                                                                                                                                                                                                                                                                                                                                                  | Documento                                                                                        |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Números                    | Dano, cura, HP e Energy inteiros; arredondamento meio para cima; positivo nunca vira zero; arredondamento por Acerto.                                                                                                                                                                                                                                    | [rounding.md](../game-rules/rounding.md)                                                         |
| Armor                      | Modificadores somados; penetração subtrai pontos e não deixa a Armor negativa (Hunter's Mark: 10 pontos; já foi 15% do valor e depois 15 pontos).                                                                                                                                                                                                        | [damage-and-armor.md](../game-rules/damage-and-armor.md)                                         |
| Energy                     | Todos começam com 0. O custo é pago antes dos efeitos e o ganho vem depois; Thunder Strike conta a Energy restante após o custo.                                                                                                                                                                                                                         | [energy.md](../game-rules/energy.md)                                                             |
| Balanceamento (dez. 2026)  | Após testes de jogo, as SS de Sora e Kodiak chegavam tarde demais. Sora SS: custo 7 → 6. Kodiak SS: custo 4 → 3 (custo real 2, pois devolve 1). Cass: BS 90% → 100% do Power e Hunter's Mark 15 → 10 pontos de penetração.                                                                                                                               | [characters.md](../features/characters/characters.md), [energy.md](../game-rules/energy.md)      |
| Ataques e Acertos          | **Ataque** é o uso de uma habilidade que causa dano a um oponente; **Acerto** é cada golpe dele (a BS do Jonathan é um Ataque de até 6 Acertos). `hitDamage` é o dano de um Acerto e `attackDamage` o total do Ataque. Prepara a Esquiva e o Crítico, sorteados por Acerto.                                                                              | [attacks-and-hits.md](../game-rules/attacks-and-hits.md)                                         |
| Esquiva (em implementação) | `EVASION` inteira de 0 a 99, somada como a Armor. Cada Acerto sorteia 1–100: acima da Evasion acerta, abaixo desvia, igual é Parry (+1 Energy, +5 HP, sem limite). Efeitos e ganho de Energy do Ataque exigem acerto; custos são pagos na ativação. Valores: Kodiak 4, Alexandre 6, Sora 10, Jonathan 12, Cass 18, Jay 18.                                              | Seção 13 (Esquiva); [characters.md](../features/characters/characters.md#hp-efetivo)             |
| Speed (em implementação)   | A escala de Speed cai de 12,0–23,0 para 4,0–11,5, com novas faixas por personagem: Kodiak 4,0–7,0; Sora 6,0–8,5; Alexandre 6,3–9,5; Jonathan 8,2–10,2; Jay 8,5–10,9; Cass 8,0–11,5. Continua decimal e sorteada por rodada.                                                                                                                              | [characters.md](../features/characters/characters.md)                                            |
| Tipos de dano (planejados) | Separar dano em `PHYSICAL` e `MAGICAL`; `ARMOR` defenderá contra dano físico e `MAGIC RESISTANCE` contra dano mágico. Será implementado depois da Esquiva.                                                                                                                                                                                               | Próximas implementações planejadas, abaixo.                                                      |
| Crítico (futuro)           | `CRIT CHANCE` não faz parte das próximas etapas; será considerado futuramente.                                                                                                                                                                                                                                                                           | Evolução futura.                                                                                 |
| Energy por foco            | A partir do segundo Ataque de oponentes que o acerta na mesma rodada, o personagem ganha 1 de Energy por Ataque, até +2 por rodada, para que ser focado não o deixe sem chegar à SS. Antes o bônus era único; o teto vale para futuros modos com equipes maiores ou PVE. Exige sofrer dano de um Acerto: habilidades sem dano e dano passivo não contam. | [energy.md](../game-rules/energy.md#energy-por-foco), [targeting.md](../game-rules/targeting.md) |
| Alvos                      | Tipo `Self` adicionado.                                                                                                                                                                                                                                                                                                                                  | [targeting.md](../game-rules/targeting.md)                                                       |
| Status                     | A duração cai no **final** do turno do aplicador (antes caía no início, e a Hunter's Mark rendia um só turno marcado). Status de aplicador morto expira uma vez por rodada.                                                                                                                                                                              | [status-duration.md](../game-rules/status-duration.md)                                           |
| Interface                  | Identidade visual inspirada em menus de RPG japoneses (Persona), com paleta nórdica: noite, ouro e sangue. Seleção com painel de destaque; batalha com placas da equipe e menu de comando.                                                                                                                                                               | [presentation.md](presentation.md)                                                               |
| Ritmo                      | Resolução mais lenta, em etapas (foco, cut-in, ação, resultado, pausa), com velocidade 1x/2x salva no navegador e suporte a "reduzir movimento".                                                                                                                                                                                                         | [presentation.md](presentation.md#ritmo-da-resolução)                                            |
| Arte                       | Duas imagens estáticas por personagem (`portrait` e `battle`), encontradas pelo nome do arquivo, sem alterar JSON ou código.                                                                                                                                                                                                                             | [presentation.md](presentation.md#arte-dos-personagens)                                          |
| Som                        | Música de fundo na seleção e na batalha e efeitos para menus e combate, sintetizados por script e substituíveis por arquivos de mesmo nome; botões separados de música e efeitos, salvos no navegador.                                                                                                                                                   | [presentation.md](presentation.md#som)                                                           |
| Layout da batalha          | Campo em tela cheia (`Scale.RESIZE`) com o HUD por cima, nos cantos; os personagens ficam na "área segura" que a interface mede e informa ao Phaser. Prepara o terreno para um futuro porte mobile, que ainda não existe.                                                                                                                                | [presentation.md](presentation.md#layout-do-campo-e-área-segura)                                 |
| Documentação               | Regras e mecânicas documentadas em `docs/`, refletindo o código, com exemplos e testes que as validam.                                                                                                                                                                                                                                                   | [docs/README.md](../README.md)                                                                   |

### Próximas implementações planejadas

As próximas mudanças de combate serão desenvolvidas em etapas, nesta
ordem. Os valores numéricos e o balanceamento ainda deverão ser definidos
com testes; esta seção registra as regras e o escopo acordados, não valores
finais.

#### Etapa 1 --- Esquiva (`EVASION`)

As regras fechadas estão na seção 13 (Esquiva). A implementação é feita
em camadas, uma de cada vez, junto com o ajuste de Speed:

1. **Planejamento (concluída):** decisões registradas na seção 13;
   Evasion, Speed e HP efetivo de cada personagem em
   [characters.md](../features/characters/characters.md) e nos
   documentos de cada um.
2. **Model:** `evasion` em `CharacterStats`, nos JSONs e na validação;
   novas faixas de Speed nos JSONs; `Character.evasion` com
   modificadores somados e limite 0--99.
3. **Core:** sorteio por Acerto em `applyDamage`, Parry, efeitos que
   exigem acerto (dreno do Shocking Grasp, RAGE, roubo de vida),
   estrutura para golpes não desviáveis e resultado de cada Acerto no
   evento `damage`.
4. **UI:** animação, texto e som para desvio e Parry; Evasion no menu
   dos personagens; textos em inglês e português.
5. **Documentação:** regras de combate (`attacks-and-hits.md`,
   `damage-and-armor.md`, `speed-and-turn-order.md`, `energy.md`) e
   exemplos numéricos afetados.

Escopo original:

- Adicionar `EVASION` aos atributos dos personagens, representado como
  uma porcentagem. A chance configurada será a probabilidade de um
  Acerto ser desviado.
- Realizar uma rolagem independente para cada **Acerto** de um Ataque.
  Portanto, um Ataque com vários Acertos pode ter resultados parciais:
  alguns golpes podem acertar e outros podem ser desviados.
- Não realizar uma única rolagem para o Ataque inteiro. Essa distinção
  é importante para habilidades multi-hit, como a BS de até seis
  Acertos do Jonathan Gold.
- Permitir que uma habilidade configure seus Acertos como não
  desviáveis. Essa exceção será definida na configuração/comportamento
  da habilidade, para contemplar casos como uma habilidade da Cass que
  sempre acerta.
- Exibir feedback adequado quando um Acerto for desviado e garantir
  que o resultado seja refletido corretamente no dano total do Ataque.
- Manter a rolagem e a regra no Game Core, sem depender de React ou
  Phaser; a camada visual apenas apresenta o resultado.

**Testes e critérios de conclusão:**

- Testar que cada Acerto gera sua própria rolagem de Esquiva.
- Testar que um Ataque multi-hit pode combinar Acertos normais e
  desviados.
- Testar que uma habilidade configurada como não desviável ignora a
  rolagem de `EVASION`.
- Testar os limites da porcentagem (0% nunca desvia nem sorteia; 99%,
  o teto, só deixa acertar com a rolagem 100), usando RNG controlável
  nos testes.
- Testar o Parry (rolagem igual à Evasion): +1 Energy, +5 HP, mais de
  um no mesmo Ataque, e que não conta para a Energy por foco.
- Testar que efeitos do Ataque só valem com acerto e que custos e
  recursos consumidos são pagos mesmo quando todos os Acertos são
  desviados.
- Confirmar que Acertos desviados não causam dano e que o cálculo do
  restante do Ataque permanece correto.
- Revisar o balanceamento, especialmente de personagens e habilidades
  com vários Acertos, antes de considerar a etapa concluída.

#### Etapa 2 --- Tipos de dano e resistência mágica

Esta etapa começa somente depois que a Esquiva estiver implementada e
estável.

- Introduzir os tipos de dano `PHYSICAL` e `MAGICAL`.
- Manter `ARMOR` como atributo defensivo contra dano `PHYSICAL`.
- Introduzir `MAGIC RESISTANCE` como atributo defensivo contra dano
  `MAGICAL`.
- Associar um tipo de dano às habilidades que causam dano.
- Adaptar a resolução de dano para selecionar a defesa correspondente
  ao tipo de dano, mantendo um fluxo genérico de cálculo em vez de
  criar sistemas de dano independentes.
- Atualizar os dados dos personagens e habilidades e revisar o
  balanceamento das defesas após a classificação dos danos.

**Testes e critérios de conclusão:**

- Testar que dano `PHYSICAL` considera `ARMOR` e não `MAGIC RESISTANCE`.
- Testar que dano `MAGICAL` considera `MAGIC RESISTANCE` e não `ARMOR`.
- Testar modificadores e limites das duas defesas, preservando as
  regras de arredondamento e penetração aplicáveis.
- Confirmar que habilidades e efeitos existentes continuam causando
  o tipo de dano esperado e que o balanceamento foi revisado.

#### Fora destas etapas --- Crítico

`CRIT CHANCE` fica explicitamente fora das duas etapas acima. A mecânica
de Crítico poderá ser discutida e planejada futuramente, sem ser requisito
para concluir a Esquiva ou a diferenciação dos tipos de dano.

**Já previstos, ainda sem uso:** o Status `stun`, o tipo de alvo
`SingleAlly` e a classe `SUPPORT` estão implementados e documentados, e
serão usados por conteúdo futuro.

---

## Diretriz final

Construir primeiro um núcleo de combate pequeno, independente e
testável. React e Phaser serão camadas de apresentação e interação sobre
esse núcleo. Personagens e habilidades serão configurados em JSON,
enquanto TypeScript concentrará as regras reutilizáveis e os
comportamentos especiais.

A prioridade da POC é validar o combate de Valhalla e permitir evolução
sem precisar reconstruir a arquitetura a cada nova ideia.
