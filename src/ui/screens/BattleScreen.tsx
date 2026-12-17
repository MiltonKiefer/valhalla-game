import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GameContent } from '@/features/gameData';
import { GameBridge } from '@/game/bridge';
import { BattleLog } from '../components/BattleLog';
import { CommandPanel } from '../components/CommandPanel';
import { PartyPlate } from '../components/PartyPlate';
import { PhaserCanvas } from '../components/PhaserCanvas';
import { ResultOverlay } from '../components/ResultOverlay';
import { SoundToggle } from '../components/SoundToggle';
import { TargetPrompt } from '../components/TargetPrompt';
import { TurnOrderStrip } from '../components/TurnOrderStrip';
import { useBattleController } from '../hooks/useBattleController';
import { useSafeArea } from '../hooks/useSafeArea';

interface Props {
  content: GameContent;
  playerIds: string[];
  enemyIds: string[];
  onRematch(): void;
  onChangeTeam(): void;
}

const LOG_KEY = 'valhalla.logOpen';

export function BattleScreen({ content, playerIds, enemyIds, onRematch, onChangeTeam }: Props) {
  const { t } = useTranslation();
  const [bridge] = useState(() => new GameBridge());
  const battle = useBattleController(content, playerIds, enemyIds, bridge);
  const { snapshot } = battle;
  const [logOpen, setLogOpen] = useState(() => {
    try { return localStorage.getItem(LOG_KEY) !== '0'; } catch { return true; }
  });
  const toggleLog = (open: boolean) => {
    setLogOpen(open);
    try { localStorage.setItem(LOG_KEY, open ? '1' : '0'); } catch { /* ignora */ }
  };

  const players = snapshot.characters.filter((c) => c.teamId === 'player');
  const canAct = (id: string) => players.some((c) => c.id === id && c.alive && !c.stunned);
  const hasPlan = (id: string) => snapshot.plannedActions.some((a) => a.actorId === id);
  const pending = players.filter((c) => c.alive && !c.stunned && !hasPlan(c.id));
  const finished = snapshot.phase === 'finished';
  const planning = snapshot.phase === 'planning' && !battle.busy;

  // Personagem cujo menu de comando está aberto; avança sozinho ao dar uma ordem.
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const commandId = selectedId && canAct(selectedId) ? selectedId : pending[0]?.id;
  const commandChar = players.find((c) => c.id === commandId);
  const selectCharacter = (id: string) => {
    setSelectedId(id);
    if (battle.picking?.actorId !== id) battle.cancelPicking(); // a escolha de alvo era de outro personagem
  };
  const plannedCount = snapshot.plannedActions.length;
  const lastCount = useRef(plannedCount);
  useEffect(() => {
    if (plannedCount > lastCount.current && commandId && hasPlan(commandId)) setSelectedId(pending[0]?.id);
    lastCount.current = plannedCount;
  }, [plannedCount]);

  const status = finished ? t('battle.finished') : battle.busy ? t('battle.resolving') : pending.length > 0 ? t('battle.giveOrders', { names: pending.map((c) => c.name).join(', ') }) : t('battle.ready');

  // Medição do HUD: o Phaser mantém os personagens fora do que o HUD cobre.
  const topRef = useRef<HTMLElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLElement>(null);
  useSafeArea(bridge, { top: topRef, bottom: bottomRef, side: sideRef }, [logOpen]);

  return (
    <main className="app battle">
      <div className="stage-layer">
        <PhaserCanvas bridge={bridge} />
      </div>

      <div className="hud-layer">
        <header className="hud-top" ref={topRef}>
          <p className="round">
            <strong>{t('battle.round', { round: snapshot.round })}</strong>
            <span>{status}</span>
          </p>
          <TurnOrderStrip snapshot={snapshot} currentActorId={battle.currentActorId} />
          <div className="hud-controls">
            <div className="speed" role="group" aria-label={t('battle.speed')}>
              {([1, 2] as const).map((s) => (
                <button key={s} type="button" className="speed-btn" aria-pressed={battle.playbackSpeed === s} onClick={() => battle.setPlaybackSpeed(s)}>
                  {s}x
                </button>
              ))}
            </div>
            <SoundToggle />
            <button type="button" className="btn ghost small" aria-pressed={logOpen} onClick={() => toggleLog(!logOpen)}>{t('battle.log')}</button>
            <button type="button" className="btn ghost small" data-sfx="ui-back" onClick={onChangeTeam} disabled={battle.busy}>{t('battle.leave')}</button>
          </div>
        </header>

        <div className="hud-middle">
          {battle.busy && battle.currentLine && <p className="ticker" aria-hidden="true">{battle.currentLine}</p>}
          {planning && battle.picking && <TargetPrompt skillName={battle.picking.skill.name} onCancel={battle.cancelPicking} />}
          {logOpen && <aside className="battle-side" ref={sideRef}><BattleLog entries={battle.log} onClose={() => toggleLog(false)} /></aside>}
        </div>

        <div className="hud-bottom" ref={bottomRef}>
          <ol className="party" aria-label={t('common.yourTeam')}>
            {players.map((c) => (
              <PartyPlate
                key={c.id}
                character={c}
                snapshot={snapshot}
                selected={planning && c.id === commandId}
                acting={battle.currentActorId === c.id}
                canSelect={planning && canAct(c.id)}
                onSelect={selectCharacter}
              />
            ))}
          </ol>

          <CommandPanel
            character={planning ? commandChar : undefined}
            snapshot={snapshot}
            picking={battle.picking}
            disabled={!planning}
            onChooseSkill={battle.chooseSkill}
            onClear={battle.clearAction}
            idleText={finished ? t('battle.idleFinished') : battle.busy ? t('battle.idleBusy') : t('battle.idlePlanned')}
          />

          <div className="round-actions">
            <p className={`notice ${battle.notice ? 'show' : ''}`} role="status">{battle.notice ?? ''}</p>
            <button type="button" className="btn" data-sfx="ui-order" onClick={battle.autoPlan} disabled={!planning || pending.length === 0}>
              {t('battle.autoPlan')}
            </button>
            <button type="button" className="btn primary big" data-sfx="ui-resolve" onClick={battle.resolve} disabled={!battle.canResolve}>
              {t('battle.resolve')}
            </button>
          </div>
        </div>
      </div>

      {finished && !battle.busy && snapshot.winner && (
        <ResultOverlay winner={snapshot.winner} onRematch={onRematch} onChangeTeam={onChangeTeam} />
      )}
    </main>
  );
}
