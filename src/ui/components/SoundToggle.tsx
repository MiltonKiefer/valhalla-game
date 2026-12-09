import { useSyncExternalStore } from 'react';
import { isMuted, setMuted, subscribeMuted, type Channel } from '@/audio/sound';

const LABELS: Record<Channel, { on: string; off: string }> = {
  music: { on: 'Música ligada', off: 'Música desligada' },
  effects: { on: 'Efeitos ligados', off: 'Efeitos desligados' },
};

function ChannelToggle({ channel }: { channel: Channel }) {
  const muted = useSyncExternalStore(subscribeMuted, () => isMuted(channel));
  return (
    <button type="button" className="btn ghost small" aria-pressed={!muted} onClick={() => setMuted(channel, !muted)}>
      {muted ? LABELS[channel].off : LABELS[channel].on}
    </button>
  );
}

/** Liga e desliga a música e os efeitos, em separado; a escolha fica salva no navegador. */
export function SoundToggle() {
  return (
    <div className="sound-toggle" role="group" aria-label="Som">
      <ChannelToggle channel="music" />
      <ChannelToggle channel="effects" />
    </div>
  );
}
