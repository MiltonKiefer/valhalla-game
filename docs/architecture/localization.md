# Idiomas e tradução

O jogo é em **inglês** por padrão e tem tradução para **português (PT-BR)**. A biblioteca é a [i18next](https://www.i18next.com/), com [react-i18next](https://react.i18next.com/) nas telas. Os arquivos de tradução são empacotados junto com o jogo: não há servidor nem carregamento em separado.

## Troca de idioma

- O seletor **EN | PT** fica na tela de seleção, ao lado dos botões de som. **Não há troca durante o combate.**
- A escolha fica salva no navegador (`valhalla.language`). Sem escolha salva, o jogo abre em inglês: o idioma do navegador não é consultado.
- A troca também atualiza o `lang` da página, usado por leitores de tela.

Como a troca só acontece na seleção, a cena Phaser e o registro são criados a cada batalha já no idioma certo. Só as telas em React se redesenham na hora.

## Onde fica cada texto

```
src/i18n/
├── index.ts          inicia o i18next, guarda o idioma, exporta t e setLanguage
├── content.ts        descrição de personagem, habilidade e Status; nome de recurso
├── i18next.d.ts      chaves tipadas a partir do en.json
└── locales/
    ├── en.json       textos da interface e do combate em inglês
    └── pt-BR.json    os mesmos textos + descrições do conteúdo
```

| Texto | Inglês | Português |
| --- | --- | --- |
| Botões, avisos, registro, textos do campo, atributos, classes, recursos | `en.json` | `pt-BR.json` |
| Descrições de personagens, habilidades e Status | nos JSONs do jogo (`src/features/*/data/`) | `pt-BR.json`, em `content.<tipo>.<id>.description` |
| Nomes de personagens, habilidades e Status | nos JSONs do jogo | não são traduzidos |

O `en.json` não repete as descrições: o texto do JSON do jogo é o inglês, e serve de reserva quando falta uma tradução. O Game Core não importa `src/i18n/`; ele entrega ids e códigos (`notEnoughEnergy`, `stunned`, `actorDied`) e a apresentação monta a frase.

## Como usar no código

Em um componente React, o `useTranslation` faz a tela se redesenhar quando o idioma muda:

```tsx
const { t } = useTranslation();
<button>{t('battle.resolve')}</button>
<p>{contentDescription('characters', character.id, character.description)}</p>
```

Fora do React (cena Phaser, `format.ts`, hooks), use o `t` de `@/i18n`:

```ts
import { t } from '@/i18n';
t('log.damage', { name, total });
```

Não guarde o resultado de `t()` em constante de módulo: ela é avaliada uma vez, e o texto ficaria preso no idioma inicial. Use uma função ou chame `t()` na hora de desenhar.

Uma chave que não existe no `en.json` não passa no `npm run typecheck`.

## Regras de escrita

- **Frases inteiras**, com `{{variável}}`. Não monte frases juntando pedaços: a ordem das palavras muda entre idiomas.
- **Nome no lugar do pronome:** "Cass's action was cancelled: Cass was defeated."
- **Sem concordância de gênero em frases variáveis** no português. Repetir o nome não basta, porque particípios também concordam. Prefira "Cass caiu" a "Cass foi derrotado", "Fora de combate" a "Derrotado" e "perde o turno por atordoamento" a "está atordoado". Descrições de um personagem específico podem concordar normalmente.
- **Plural** com os sufixos `_one` e `_other` e a variável `{{count}}`.
- **Números** passam por `fmt` (`src/ui/format.ts`), que usa o separador decimal do idioma.
- **Números de balanceamento aparecem nas descrições dos dois idiomas.** Ao mudar um valor, atualize o JSON do jogo e o `pt-BR.json`; o teste compara os dois.

## Glossário

| Inglês | Português |
| --- | --- |
| Energy | Energia |
| Power | Poder |
| Armor | Armadura |
| Evasion | Esquiva |
| Speed | Velocidade |
| Rage | Fúria |
| Tank, Damage, Support, Hybrid | Tanque, Dano, Suporte, Híbrido |
| Simple, Regular, Complex | Simples, Regular, Complexo |

HP, BS, SS e Parry são iguais nos dois idiomas. O vocabulário de Ataque e Acerto está em [Ataques e Acertos](../game-rules/attacks-and-hits.md).

## Adicionar um idioma

1. Copie `en.json` para `locales/<código>.json`, traduza e acrescente o bloco `content` (veja o `pt-BR.json`).
2. Em `src/i18n/index.ts`, inclua o código em `LANGUAGES` e o arquivo em `resources`.
3. Em [LanguageToggle.tsx](../../src/ui/components/LanguageToggle.tsx), inclua a sigla e o nome do idioma.
4. Estenda [i18n.test.ts](../../tests/i18n.test.ts) para conferir o arquivo novo.
5. Jogue nesse idioma e veja se os textos cabem nos botões, placas e barras.

## Implementação

- [src/i18n/](../../src/i18n/): inicialização, chaves e traduções.
- [LanguageToggle.tsx](../../src/ui/components/LanguageToggle.tsx): o seletor.
- [format.ts](../../src/ui/format.ts): frases do registro e formatação de números.

## Validado por

- [tests/i18n.test.ts](../../tests/i18n.test.ts): mesmas chaves e variáveis nos dois idiomas, toda descrição traduzida com os mesmos números do JSON, nome no lugar do pronome, reserva em inglês e separador decimal.
