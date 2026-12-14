import { useTranslation } from 'react-i18next';
import type { BattleSnapshot, CharacterSnapshot, SkillSnapshot } from '@/features/battle';
import type { TargetType } from '@/features/skills';
import { contentDescription } from '@/i18n/content';
import type { Picking } from '../hooks/useBattleController';
import { unusableLabel } from '../format';

interface Props {
  character?: CharacterSnapshot;
  snapshot: BattleSnapshot;
  picking: Picking | null;
  validTargetIds: string[];
  disabled: boolean;
  onChooseSkill(actorId: string, skill: SkillSnapshot): void;
  onChooseTarget(targetId: string): void;
  onCancelPicking(): void;
  onClear(actorId: string): void;
  /** Texto exibido quando não há personagem para comandar. */
  idleText: string;
}

// Habilidades sem escolha de alvo têm uma frase própria cada uma.
const PLAN_KEY = { AllAllies: 'command.planAllAllies', AllEnemies: 'command.planAllEnemies', Self: 'command.planSelf' } as const satisfies Partial<Record<TargetType, string>>;

/** Menu de comando do personagem escolhido: habilidades, alvo e ação planejada. */
export function CommandPanel(props: Props) {
  const { t } = useTranslation();
  const { character: c, snapshot, picking, validTargetIds, disabled } = props;
  if (!c) {
    return (
      <section className="command is-empty" aria-label={t('command.label')}>
        <p>{props.idleText}</p>
      </section>
    );
  }

  const nameOf = (id: string) => snapshot.characters.find((x) => x.id === id)?.name ?? id;
  const planned = snapshot.plannedActions.find((a) => a.actorId === c.id);
  const plannedSkill = planned ? c.skills.find((s) => s.id === planned.skillId) : undefined;
  const isPicking = picking?.actorId === c.id;

  const planText = () => {
    if (!planned || !plannedSkill) return '';
    const skill = plannedSkill.name;
    if (planned.targetId) return t('command.planTarget', { skill, target: nameOf(planned.targetId) });
    return t(PLAN_KEY[plannedSkill.targetType as keyof typeof PLAN_KEY], { skill });
  };

  return (
    <section className="command" aria-label={t('command.labelFor', { name: c.name })}>
      <h2 className="command-title">{c.name}</h2>

      {c.stunned ? (
        <p className="note warn">{t('command.stunned')}</p>
      ) : (
        <div className="skills">
          {c.skills.map((skill) => {
            const selected = planned?.skillId === skill.id || (isPicking && picking?.skill.id === skill.id);
            const reason = !skill.unusableReason
              ? ''
              : skill.unusableReason === 'onCooldown'
                ? t('unusable.onCooldownTurns', { turns: skill.cooldownRemaining })
                : unusableLabel(skill.unusableReason);
            return (
              <button
                key={skill.id}
                type="button"
                className={`skill-btn cat-${skill.category} ${selected ? 'is-selected' : ''}`}
                aria-pressed={selected}
                // Sem alvo a escolher, o clique já dá a ordem e quem toca é o controlador.
                data-sfx={skill.requiresTarget ? undefined : 'none'}
                disabled={disabled || !skill.usable}
                onClick={() => props.onChooseSkill(c.id, skill)}
              >
                <span className="skill-cat">{skill.category}</span>
                <span className="skill-main">
                  <span className="skill-name">{skill.name}</span>
                  <span className="skill-desc">{contentDescription('skills', skill.id, skill.description)}</span>
                  <span className="skill-meta">
                    {skill.energyCost > 0 && <span>{t('command.cost', { cost: skill.energyCost })}</span>}
                    {skill.energyGain > 0 && <span>{t('command.energyGain', { amount: skill.energyGain })}</span>}
                    {skill.cooldown > 0 && <span>{t('command.cooldown', { turns: skill.cooldown })}</span>}
                    {skill.usesLeft !== undefined && <span>{t('command.usesLeft', { count: skill.usesLeft })}</span>}
                    {reason && <span className="skill-reason">{reason}</span>}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {isPicking && picking && (
        <div className="targets" role="group" aria-label={t('command.targetOf', { skill: picking.skill.name })}>
          <span className="targets-title">{t('command.chooseTarget', { skill: picking.skill.name })}</span>
          <div className="targets-list">
            {validTargetIds.map((id) => (
              <button key={id} type="button" className="btn small target-btn" data-sfx="none" onClick={() => props.onChooseTarget(id)}>{nameOf(id)}</button>
            ))}
            <button type="button" className="btn small ghost" data-sfx="ui-back" onClick={props.onCancelPicking}>{t('command.cancel')}</button>
          </div>
        </div>
      )}

      {!c.stunned && !isPicking && planned && plannedSkill && (
        <p className="plan">
          <span>{planText()}</span>
          {!disabled && <button type="button" className="link-btn" data-sfx="ui-back" onClick={() => props.onClear(c.id)}>{t('command.undo')}</button>}
        </p>
      )}
    </section>
  );
}
