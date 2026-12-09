import { getSoundUrl, listSoundNames } from '@/assets/soundFiles';

/**
 * Player de efeitos e música (Web Audio), usado pelo React e pelo Phaser para que
 * os dois obedeçam aos mesmos botões. O Game Core não conhece este módulo.
 */
export type Channel = 'effects' | 'music';

const CHANNELS: Record<Channel, { volume: number; key: string }> = {
  effects: { volume: 0.7, key: 'valhalla.muted' },
  music: { volume: 0.4, key: 'valhalla.musicMuted' }, // baixa, para não encobrir os golpes
};
/** Duração da entrada e da saída de uma música, em segundos. */
const FADE = 0.6;

let context: AudioContext | undefined;
const gains: Partial<Record<Channel, GainNode>> = {};
const muted: Record<Channel, boolean> = { effects: loadMuted('effects'), music: loadMuted('music') };
const buffers = new Map<string, Promise<AudioBuffer | undefined>>();
const listeners = new Set<() => void>();

/** Música que a tela atual pede; só toca depois que o áudio é liberado. */
let track: string | undefined;
let playing: { name: string; stop(): void } | undefined;

function loadMuted(channel: Channel): boolean {
  try { return localStorage.getItem(CHANNELS[channel].key) === '1'; } catch { return false; }
}

function load(ctx: AudioContext, name: string): Promise<AudioBuffer | undefined> {
  let buffer = buffers.get(name);
  if (!buffer) {
    buffer = fetch(getSoundUrl(name)!)
      .then((response) => response.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .catch(() => undefined); // arquivo inválido: o jogo segue sem esse som
    buffers.set(name, buffer);
  }
  return buffer;
}

/**
 * Navegadores só liberam áudio depois de um gesto do usuário; chame a partir de um
 * clique ou tecla. Na primeira vez também carrega todos os sons, para não atrasar.
 */
export function unlockAudio(): void {
  if (typeof AudioContext === 'undefined') return;
  if (!context) {
    context = new AudioContext();
    for (const channel of Object.keys(CHANNELS) as Channel[]) {
      const gain = context.createGain();
      gain.gain.value = muted[channel] ? 0 : CHANNELS[channel].volume;
      gain.connect(context.destination);
      gains[channel] = gain;
    }
    for (const name of listSoundNames()) void load(context, name);
    syncMusic();
  }
  if (context.state === 'suspended') void context.resume();
}

/**
 * Toca o primeiro som da lista que existir, o que permite cair de um som específico
 * para um genérico: `['hit-sora-basic', 'hit']`. `detune` é em centésimos de semitom.
 */
export function playSound(names: string | string[], { detune = 0 }: { detune?: number } = {}): void {
  const name = [names].flat().find((candidate) => getSoundUrl(candidate));
  if (!name || !context || muted.effects) return;
  const ctx = context;
  void load(ctx, name).then((buffer) => {
    if (!buffer || muted.effects) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.detune.value = detune;
    source.connect(gains.effects!);
    source.start();
  });
}

/** Passa a tocar `name` em loop. Pedir a música que já está tocando não a reinicia. */
export function playMusic(name: string): void {
  track = name;
  syncMusic();
}

export function stopMusic(): void {
  track = undefined;
  syncMusic();
}

/** Faz o que está tocando corresponder ao pedido (`track`) e ao botão de música. */
function syncMusic(): void {
  if (!context) return;
  const wanted = track && !muted.music && getSoundUrl(track) ? track : undefined;
  if (playing?.name === wanted) return;
  playing?.stop();
  playing = wanted ? startLoop(context, wanted) : undefined;
}

function startLoop(ctx: AudioContext, name: string) {
  const fade = ctx.createGain();
  fade.connect(gains.music!);
  let source: AudioBufferSourceNode | undefined;
  let stopped = false;
  void load(ctx, name).then((buffer) => {
    if (!buffer || stopped) return; // a tela pode ter mudado enquanto carregava
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(fade);
    fade.gain.setValueAtTime(0, ctx.currentTime);
    fade.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE);
    source.start();
  });
  return {
    name,
    stop() {
      stopped = true;
      if (!source) return;
      fade.gain.cancelScheduledValues(ctx.currentTime);
      fade.gain.setValueAtTime(fade.gain.value, ctx.currentTime);
      fade.gain.linearRampToValueAtTime(0, ctx.currentTime + FADE);
      source.stop(ctx.currentTime + FADE);
    },
  };
}

export function isMuted(channel: Channel): boolean {
  return muted[channel];
}

export function setMuted(channel: Channel, value: boolean): void {
  muted[channel] = value;
  const gain = gains[channel];
  if (gain) gain.gain.value = value ? 0 : CHANNELS[channel].volume;
  try { localStorage.setItem(CHANNELS[channel].key, value ? '1' : '0'); } catch { /* sem armazenamento: só a sessão */ }
  if (channel === 'music') syncMusic();
  for (const listener of listeners) listener();
}

export function subscribeMuted(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
