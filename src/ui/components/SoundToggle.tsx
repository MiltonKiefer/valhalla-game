import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { isMuted, setMuted, subscribeMuted, type Channel } from '@/audio/sound';

const LABEL_KEYS = {
  music: { on: 'sound.musicOn', off: 'sound.musicOff' },
  effects: { on: 'sound.effectsOn', off: 'sound.effectsOff' },
} as const;

function ChannelToggle({ channel }: { channel: Channel }) {
  const { t } = useTranslation();
  const muted = useSyncExternalStore(subscribeMuted, () => isMuted(channel));
  return (
    <button type="button" className="btn ghost small" aria-pressed={!muted} onClick={() => setMuted(channel, !muted)}>
      {t(muted ? LABEL_KEYS[channel].off : LABEL_KEYS[channel].on)}
    </button>
  );
}

/** Liga e desliga a música e os efeitos, em separado; a escolha fica salva no navegador. */
export function SoundToggle() {
  const { t } = useTranslation();
  return (
    <div className="sound-toggle" role="group" aria-label={t('sound.group')}>
      <ChannelToggle channel="music" />
      <ChannelToggle channel="effects" />
    </div>
  );
}
