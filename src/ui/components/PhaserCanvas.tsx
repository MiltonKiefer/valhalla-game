import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { GameBridge } from '@/game/bridge';

/** Garante que o Phaser desenhe textos já com as fontes do jogo. */
async function loadFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all([
    document.fonts.load('900 40px "Big Shoulders Display"'),
    document.fonts.load('800 17px "Big Shoulders Display"'),
    document.fonts.load('600 12px "Barlow Semi Condensed"'),
    document.fonts.load('700 18px "Barlow Semi Condensed"'),
  ]).catch(() => undefined);
}

/** Monta o Phaser dentro de um div. O código do Phaser é carregado sob demanda. */
export function PhaserCanvas({ bridge }: { bridge: GameBridge }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let game: { destroy(removeCanvas: boolean): void } | undefined;
    Promise.all([import('@/game/createGame'), loadFonts()]).then(([{ createGame }]) => {
      if (cancelled || !ref.current) return;
      game = createGame(ref.current, bridge);
    });
    return () => {
      cancelled = true;
      game?.destroy(true);
    };
  }, [bridge]);

  return <div className="stage" ref={ref} role="img" aria-label={t('battle.field')} />;
}
