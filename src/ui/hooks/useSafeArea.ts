import { useEffect, type RefObject } from 'react';
import type { GameBridge } from '@/game/bridge';

/** Folga entre o HUD e os personagens, em px. */
const GAP = 12;

interface Regions {
  /** Faixa superior do HUD (cabeçalho e ordem de turno). */
  top: RefObject<HTMLElement>;
  /** Faixa inferior do HUD (equipe, comando e botões da rodada). */
  bottom: RefObject<HTMLElement>;
  /** Painel lateral (Registro), quando aberto. */
  side: RefObject<HTMLElement>;
}

/**
 * Mede o que o HUD cobre do campo e informa ao Phaser (`bridge.setSafeArea`),
 * para que os personagens fiquem sempre no espaço livre, qualquer que seja o tamanho da tela.
 * `deps` deve mudar quando um painel medido aparece ou some.
 */
export function useSafeArea(bridge: GameBridge, regions: Regions, deps: unknown[]): void {
  useEffect(() => {
    const measure = () => {
      const edge = (el: HTMLElement | null, pick: (r: DOMRect) => number) => (el ? pick(el.getBoundingClientRect()) + GAP : 0);
      bridge.setSafeArea({
        top: edge(regions.top.current, (r) => r.bottom),
        bottom: edge(regions.bottom.current, (r) => window.innerHeight - r.top),
        left: 0,
        right: edge(regions.side.current, (r) => window.innerWidth - r.left),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const ref of [regions.top, regions.bottom, regions.side]) if (ref.current) observer.observe(ref.current);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bridge, ...deps]);
}
