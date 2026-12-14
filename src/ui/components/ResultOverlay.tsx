import { useTranslation } from 'react-i18next';
import type { TeamId } from '@/shared/types';

interface Props { winner: TeamId; onRematch(): void; onChangeTeam(): void }

export function ResultOverlay({ winner, onRematch, onChangeTeam }: Props) {
  const { t } = useTranslation();
  const won = winner === 'player';
  return (
    <div className={`overlay ${won ? 'won' : 'lost'}`} role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className="overlay-band" aria-hidden="true" />
      <div className="overlay-box">
        <h2 id="result-title" className="result-word">{t(won ? 'result.victory' : 'result.defeat')}</h2>
        <p>{t(won ? 'result.victoryText' : 'result.defeatText')}</p>
        <div className="row">
          <button type="button" className="btn primary" autoFocus data-sfx="battle-start" onClick={onRematch}>{t('result.rematch')}</button>
          <button type="button" className="btn" data-sfx="ui-back" onClick={onChangeTeam}>{t('result.changeTeam')}</button>
        </div>
      </div>
    </div>
  );
}
