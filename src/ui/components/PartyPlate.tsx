import { useTranslation } from 'react-i18next';
import type { BattleSnapshot, CharacterSnapshot } from '@/features/battle';
import { contentDescription, resourceName } from '@/i18n/content';
import { percent } from '../format';
import { Meter } from './Meter';
import { Portrait } from './Portrait';

interface Props {
  character: CharacterSnapshot;
  snapshot: BattleSnapshot;
  selected: boolean;
  acting: boolean;
  canSelect: boolean;
  onSelect(id: string): void;
}

/** Placa de status de um personagem do jogador; clicar abre o menu de comando dele. */
export function PartyPlate({ character: c, snapshot, selected, acting, canSelect, onSelect }: Props) {
  const { t } = useTranslation();
  const planned = snapshot.plannedActions.find((a) => a.actorId === c.id);
  const plannedSkill = planned ? c.skills.find((s) => s.id === planned.skillId) : undefined;
  const state = !c.alive ? t('plate.defeated') : c.stunned ? t('plate.stunned') : plannedSkill ? plannedSkill.name : t('plate.waiting');
  const classes = ['plate', `class-edge-${c.characterClass}`, selected ? 'is-selected' : '', acting ? 'is-acting' : '', c.alive ? '' : 'is-dead', plannedSkill ? 'is-ready' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <li className={classes}>
      <button type="button" className="plate-hit" disabled={!canSelect} aria-pressed={selected} onClick={() => onSelect(c.id)}>
        <Portrait definitionId={c.definitionId} name={c.name} characterClass={c.characterClass} className="plate-face" />
        <span className="plate-body">
          <span className="plate-head">
            <span className="plate-name">{c.name}</span>
            <span className="plate-state">{state}</span>
          </span>
          <Meter label="HP" value={c.hp} max={c.maxHp} tone="hp" />
          <Meter label="EN" value={c.energy} max={c.maxEnergy} tone="energy" />
          {c.resources.map((r) => <Meter key={r.name} label={resourceName(r.name).slice(0, 2).toUpperCase()} value={r.value} max={r.max} tone="rage" />)}
          <span className="plate-stats">
            <span>{t('stat.power')} {c.power}</span>
            <span>{t('stat.armor')} {percent(c.armor)}</span>
            <span>{t('stat.evasion')} {c.evasion}%</span>
          </span>
          {c.statuses.length > 0 && (
            <span className="chips">
              {c.statuses.map((s, i) => (
                <span key={`${s.id}-${i}`} className={`chip ${s.polarity}`} title={t('plate.statusTooltip', { description: contentDescription('statuses', s.id, s.description), source: s.sourceName })}>
                  {s.name}
                  {s.id === 'armor-boost' && ` +${percent(s.intensity)}`}
                  {s.remaining !== null && <b>{s.remaining}</b>}
                </span>
              ))}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}
