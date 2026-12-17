import { useTranslation } from 'react-i18next';
import type { BattleSnapshot } from '@/features/battle';
import { fmt } from '../format';
import { Portrait } from './Portrait';

/** Ordem de Speed sorteada para a rodada: é uma sequência real, por isso numerada. */
export function TurnOrderStrip({ snapshot, currentActorId }: { snapshot: BattleSnapshot; currentActorId?: string }) {
  const { t } = useTranslation();
  const byId = new Map(snapshot.characters.map((c) => [c.id, c]));
  const activeId = currentActorId ?? snapshot.nextActorId;
  return (
    <ol className="order" aria-label={t('battle.turnOrder')}>
      {snapshot.turnOrder.map((entry, index) => {
        const c = byId.get(entry.characterId);
        if (!c) return null;
        const classes = ['order-chip', `team-${c.teamId}`, c.alive ? '' : 'is-dead', activeId === c.id ? 'is-active' : ''].filter(Boolean).join(' ');
        return (
          <li key={entry.characterId} className={classes} aria-current={activeId === c.id ? 'step' : undefined}>
            <span className="order-pos">{index + 1}</span>
            <Portrait definitionId={c.definitionId} name={c.name} characterClass={c.characterClass} className="order-face" />
            <span className="order-text">
              <span className="order-name">{c.name}</span>
              <span className="order-speed">{t('battle.speedRoll', { value: fmt(entry.speed) })}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
