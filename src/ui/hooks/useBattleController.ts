import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playSound } from '@/audio/sound';
import { BattleManager, type BattleSnapshot, type PlanFailureReason, type SkillSnapshot } from '@/features/battle';
import type { GameContent } from '@/features/gameData';
import type { UnusableReason } from '@/features/skills';
import type { GameBridge, PlaybackSpeed } from '@/game/bridge';
import { t } from '@/i18n';
import type { BattleEvent } from '@/shared/types';
import { formatEvent, unusableLabel } from '../format';

export interface LogEntry { id: number; text: string; round: number }

const SPEED_KEY = 'valhalla.playbackSpeed';
function loadSpeed(): PlaybackSpeed {
  try { return localStorage.getItem(SPEED_KEY) === '2' ? 2 : 1; } catch { return 1; }
}
export interface Picking { actorId: string; skill: SkillSnapshot }

function planErrorText(reason: PlanFailureReason, detail?: UnusableReason): string {
  const message = t(`planError.${reason}`);
  return detail ? t('planError.withDetail', { message, detail: unusableLabel(detail) }) : message;
}

/**
 * Liga o Game Core à interface: planejamento, resolução turno a turno e sincronização
 * com a cena Phaser. Nenhuma regra de combate vive aqui.
 */
export function useBattleController(content: GameContent, playerIds: string[], enemyIds: string[], bridge: GameBridge) {
  const [manager] = useState(() => new BattleManager(content, playerIds, enemyIds));
  const [snapshot, setSnapshot] = useState<BattleSnapshot>(() => manager.getSnapshot());
  const [log, setLog] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [picking, setPicking] = useState<Picking | null>(null);
  const [currentActorId, setCurrentActorId] = useState<string | undefined>();
  /** Frase que anuncia o turno em andamento (sem antecipar o resultado). */
  const [currentLine, setCurrentLine] = useState<string | undefined>();
  const [playbackSpeed, setPlaybackSpeedState] = useState<PlaybackSpeed>(loadSpeed);
  const logId = useRef(0);
  const started = useRef(false);
  const alive = useRef(true);

  const names = useMemo(
    () => ({
      character: (id: string) => manager.battle.getCharacter(id)?.name ?? id,
      skill: (id: string) => content.skills.get(id).name,
      status: (id: string) => content.statuses.get(id).name,
    }),
    [manager, content],
  );

  const appendLog = useCallback(
    (events: BattleEvent[]) => {
      const round = manager.battle.round;
      const entries = events.flatMap((event) => {
        const text = formatEvent(event, names);
        return text ? [{ id: logId.current++, text, round }] : [];
      });
      if (entries.length > 0) setLog((prev) => [...prev, ...entries]);
    },
    [manager, names],
  );

  const refresh = useCallback(() => {
    const next = manager.getSnapshot();
    setSnapshot(next);
    bridge.sync(next);
  }, [manager, bridge]);

  // Primeira rodada: sorteia Speed e o bot planeja. Protegido contra montagem dupla (StrictMode).
  useEffect(() => {
    alive.current = true;
    if (!started.current) {
      started.current = true;
      appendLog(manager.startRound());
    }
    refresh();
    return () => { alive.current = false; };
  }, [manager, appendLog, refresh]);

  useEffect(() => { bridge.setPlaybackSpeed(playbackSpeed); }, [bridge, playbackSpeed]);
  const setPlaybackSpeed = useCallback((speed: PlaybackSpeed) => {
    setPlaybackSpeedState(speed);
    try { localStorage.setItem(SPEED_KEY, String(speed)); } catch { /* sem armazenamento: só a sessão */ }
  }, []);

  const validTargetIds = useMemo(
    () => (picking ? manager.battle.getValidTargets(picking.actorId, picking.skill.id).map((c) => c.instanceId) : []),
    [picking, manager],
  );
  useEffect(() => { bridge.highlight(validTargetIds); }, [bridge, validTargetIds]);

  const plan = useCallback(
    (actorId: string, skillId: string, targetId?: string) => {
      const result = manager.planAction(actorId, skillId, targetId);
      playSound(result.ok ? 'ui-order' : 'ui-error'); // também cobre o clique no alvo em campo
      setNotice(result.ok ? null : planErrorText(result.reason, result.detail));
      refresh();
    },
    [manager, refresh],
  );

  const cancelPicking = useCallback(() => setPicking(null), []);

  const chooseSkill = useCallback(
    (actorId: string, skill: SkillSnapshot) => {
      if (busy) return;
      if (picking?.actorId === actorId && picking.skill.id === skill.id) {
        cancelPicking(); // segundo clique na mesma habilidade
      } else if (skill.requiresTarget) {
        setPicking({ actorId, skill });
        setNotice(null);
      } else {
        setPicking(null);
        plan(actorId, skill.id);
      }
    },
    [busy, picking, plan, cancelPicking],
  );

  const chooseTarget = useCallback(
    (targetId: string) => {
      if (!picking || !validTargetIds.includes(targetId)) return;
      plan(picking.actorId, picking.skill.id, targetId);
      setPicking(null);
    },
    [picking, validTargetIds, plan],
  );

  // O alvo é escolhido clicando no personagem em campo.
  useEffect(() => {
    bridge.onCharacterClick(chooseTarget);
    return () => bridge.onCharacterClick(undefined);
  }, [bridge, chooseTarget]);

  // Esc desiste da escolha de alvo.
  useEffect(() => {
    if (!picking) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      playSound('ui-back');
      cancelPicking();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [picking, cancelPicking]);

  const clearAction = useCallback(
    (actorId: string) => {
      manager.clearAction(actorId);
      setPicking((p) => (p?.actorId === actorId ? null : p));
      refresh();
    },
    [manager, refresh],
  );

  const autoPlan = useCallback(() => {
    manager.autoPlanPlayer();
    setPicking(null);
    setNotice(null);
    refresh();
  }, [manager, refresh]);

  const resolve = useCallback(async () => {
    if (busy || !manager.canResolve) return;
    setBusy(true);
    setPicking(null);
    setNotice(null);
    try {
      let turn = manager.resolveNextTurn();
      while (turn && alive.current) {
        const after = manager.getSnapshot();
        const turnStart = turn.events.find((e) => e.type === 'turnStarted');
        setCurrentActorId(turnStart?.type === 'turnStarted' ? turnStart.actorId : undefined);
        const opening = turn.events.find((e) => e.type === 'skillUsed' || e.type === 'turnSkipped' || e.type === 'actionCancelled');
        setCurrentLine(opening ? formatEvent(opening, names) ?? undefined : undefined);
        await bridge.playEvents(turn.events, after);
        // O registro recebe o turno depois da animação, para não revelar o resultado antes da hora.
        appendLog(turn.events);
        if (!alive.current) return;
        setSnapshot(after);
        if (turn.roundComplete) break;
        turn = manager.resolveNextTurn();
      }
      if (manager.phase === 'idle') appendLog(manager.startRound());
      refresh();
    } finally {
      setCurrentActorId(undefined);
      setCurrentLine(undefined);
      setBusy(false);
    }
  }, [busy, manager, bridge, appendLog, refresh, names]);

  return {
    snapshot, log, busy, notice, picking, currentActorId, currentLine,
    playbackSpeed, setPlaybackSpeed,
    canResolve: !busy && snapshot.phase === 'planning' && manager.canResolve,
    chooseSkill, cancelPicking, clearAction, autoPlan, resolve,
  };
}
