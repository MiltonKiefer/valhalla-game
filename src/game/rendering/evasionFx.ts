/**
 * Ajustes visuais do desvio e do Parry, reunidos aqui para facilitar testes.
 * Durações em ms na velocidade 1x (em 2x caem pela metade). Cores em `palette.ts`.
 */

/** Desvio: passo rápido para trás ou para a frente, com a figura mais transparente. */
export const DODGE_FX = {
  /** Distância do passo, em px. */
  distance: 28,
  /** Chance de o passo ser para a frente (1 / 3 = um a cada três, em média; 0 = sempre para trás). */
  forwardChance: 1 / 3,
  /** Opacidade durante o desvio (0.7 = 30% a menos). */
  alpha: 0.7,
  /** Tempo de ida; a volta dura o mesmo. Ida + pausa + volta deve caber em `BEAT.hitGap` (170). */
  stepMs: 65,
  /** Pausa no ponto mais distante. */
  holdMs: 20,
  /** Texto de um Ataque de um só Acerto, sobre a cabeça. */
  textSize: 24,
  textHoldMs: 600,
  /** Texto em Ataques de vários Acertos: menor, atrás do personagem. Cada novo sai abaixo do anterior, que está subindo. */
  burst: {
    textSize: 20,
    textHoldMs: 350,
    offsetX: 94,
    offsetY: 44,
    stackGap: 22,
  },
};

/** Parry: câmera lenta, brilho dourado e texto em destaque. */
export const PARRY_FX = {
  /** Quanto tempo a batalha fica em câmera lenta. */
  slowMs: 400,
  /** Velocidade das animações nesse período (0.2 = 20%; 1 = sem câmera lenta). */
  slowScale: 0.2,
  /** Opacidade do brilho junto à figura (0 a 1); ele enfraquece até a borda. */
  glowAlpha: 0.3,
  /** Alcance do brilho, em px. */
  glowRadius: 4,
  /** Depois da câmera lenta, tempo até o brilho sumir. */
  glowFadeMs: 350,
  textSize: 32,
  /** Posição do texto: ao lado da cabeça, do lado do adversário (acima dela ficaria atrás da ordem de turno). */
  textOffsetX: 100,
  textOffsetY: 24,
  textHoldMs: 450,
  /** Leitura de "+5 HP" e "+1 Energy", depois do dano. */
  rewardMs: 400,
};
