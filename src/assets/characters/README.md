# Arte dos personagens

Crie uma pasta com o **id** do personagem (o mesmo do JSON) e coloque até duas imagens:

```
src/assets/characters/
├── sora/
│   ├── portrait.png   ← tela de seleção (retrato 3:4, ex. 600×800)
│   └── battle.png     ← campo de batalha (PNG transparente, olhando para a DIREITA, ex. 256×320)
├── kodiak/
├── alexandre/
├── jay/
├── jonathan-gold/
└── cass/
```

- Formatos aceitos: `.png`, `.webp`, `.jpg` (prefira PNG/WebP transparente para `battle`).
- Os inimigos usam a mesma imagem espelhada automaticamente.
- Sem imagem, o jogo mostra o placeholder com a inicial do personagem.
- Basta salvar o arquivo: o Vite recarrega a página sozinho, sem mudar JSON ou código.
