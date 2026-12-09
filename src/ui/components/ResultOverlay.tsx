import type { TeamId } from '@/shared/types';

interface Props { winner: TeamId; onRematch(): void; onChangeTeam(): void }

export function ResultOverlay({ winner, onRematch, onChangeTeam }: Props) {
  const won = winner === 'player';
  return (
    <div className={`overlay ${won ? 'won' : 'lost'}`} role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className="overlay-band" aria-hidden="true" />
      <div className="overlay-box">
        <h2 id="result-title" className="result-word">{won ? 'Vitória' : 'Derrota'}</h2>
        <p>{won ? 'A equipe inimiga caiu. Valhalla espera por vocês.' : 'Todos os seus personagens caíram.'}</p>
        <div className="row">
          <button type="button" className="btn primary" autoFocus data-sfx="battle-start" onClick={onRematch}>Jogar de novo</button>
          <button type="button" className="btn" data-sfx="ui-back" onClick={onChangeTeam}>Trocar equipe</button>
        </div>
      </div>
    </div>
  );
}
