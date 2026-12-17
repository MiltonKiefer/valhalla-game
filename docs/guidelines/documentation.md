# Como manter a documentação

A documentação descreve o que o código faz hoje. Ela serve para validar regras, não para planejar ideias futuras (para isso existe o [plano de arquitetura](../architecture/poc-plan.md)).

## Onde documentar

| Mudança | Documento |
| --- | --- |
| Regra que vale para todo o combate (dano, Energy, turnos...) | `docs/game-rules/` |
| Comportamento de uma feature | `docs/features/<pasta da feature>/` (mesmo nome de `src/features/`) |
| Personagem novo ou rebalanceado | `docs/features/characters/<id>.md` e as tabelas de `characters.md` |
| Interface, animação, arte | `docs/architecture/presentation.md` |
| Idioma, tradução, regra de escrita ou glossário | `docs/architecture/localization.md` |
| Música ou efeito novo, ou outro momento que toca | `docs/architecture/presentation.md` (seção Som) |
| Convenção de nomes ou geração dos sons | `docs/guidelines/adding-content.md` (seção Som) |
| Decisão de arquitetura ou de escopo | `docs/architecture/poc-plan.md` |

Uma regra é escrita em **um** lugar. Os outros documentos apontam para ela com um link.

## Formato de um documento de regra

```markdown
# Nome da regra

**Regra:** o que o jogo faz, em uma ou duas frases.

## Exemplos
Casos com os números atuais do jogo.

## Decisão
Por que é assim.

## Pontos em aberto   (só se existir)

## Implementação
Links para o código.

## Validado por
Links para os testes.
```

## Checklist ao mudar uma regra

1. Atualize o código e o teste.
2. Atualize o documento da regra e os exemplos numéricos que mudaram (inclusive nos personagens).
3. Rode `npm test`.
4. Se a mudança for uma decisão nova, registre-a também no plano de arquitetura.
