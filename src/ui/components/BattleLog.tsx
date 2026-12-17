import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { LogEntry } from '../hooks/useBattleController';

export function BattleLog({ entries, onClose }: { entries: LogEntry[]; onClose(): void }) {
  const { t } = useTranslation();
  const endRef = useRef<HTMLLIElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [entries.length]);
  return (
    <section className="log" aria-label={t('log.label')}>
      <header className="log-head">
        <h2>{t('log.title')}</h2>
        <button type="button" className="btn ghost small" data-sfx="ui-back" onClick={onClose}>{t('log.close')}</button>
      </header>
      <ol className="log-list" aria-live="polite">
        {entries.map((e, i) => (
          <li key={e.id} className={i > 0 && entries[i - 1].round !== e.round ? 'new-round' : ''}>{e.text}</li>
        ))}
        <li ref={endRef} aria-hidden="true" />
      </ol>
    </section>
  );
}
