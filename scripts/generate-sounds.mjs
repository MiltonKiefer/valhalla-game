/**
 * Sintetiza os efeitos sonoros e as músicas do jogo em `src/assets/sounds/generated/`.
 *
 *   npm run sounds
 *
 * Não depende de bibliotecas nem de arquivos externos: cada som é uma mistura de
 * osciladores e ruído filtrado. A saída é determinística (mesmo script, mesmos bytes).
 * Para trocar um som por um arquivo seu, não edite a pasta `generated/`: salve o
 * arquivo com o mesmo nome em `src/assets/sounds/` (veja o README de lá).
 * Convenção de nomes e como criar um som novo: docs/guidelines/adding-content.md#som.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const OUT = fileURLToPath(new URL('../src/assets/sounds/generated/', import.meta.url));

// ------------------------------------------------------------------ síntese

let seed = 1;
/** Gera um som sem avançar o ruído dos seguintes: um efeito novo não muda os bytes das músicas. */
const isolated = (build) => {
  const before = seed;
  const layers = build();
  seed = before;
  return layers;
};
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;

const WAVES = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  square: (p) => (p % 1 < 0.5 ? 1 : -1),
  saw: (p) => 2 * (p % 1) - 1,
  triangle: (p) => 1 - 4 * Math.abs((p % 1) - 0.5),
};

/** Sobe em `attack` s, cai exponencialmente e zera nos últimos `release` s (5 ms evitam estalo). */
const envelope = (t, dur, attack, curve, release = 0.005) =>
  Math.min(1, t / attack) * Math.exp((-curve * t) / dur) * Math.min(1, (dur - t) / release);

const sweep = (from, to, x) => from * (to / from) ** x;

/** Oscilador com glissando de `freq` até `to`. */
function tone({ freq, to = freq, dur, at = 0, wave = 'sine', vol = 1, attack = 0.005, release, curve = 4, vibrato = 0 }) {
  const data = new Float32Array(Math.round(dur * RATE));
  let phase = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / RATE;
    phase += (sweep(freq, to, t / dur) * (1 + vibrato * Math.sin(2 * Math.PI * 7 * t))) / RATE;
    data[i] = WAVES[wave](phase) * vol * envelope(t, dur, attack, curve, release);
  }
  return { at, data };
}

/** Ruído branco por um filtro de estado variável (`low`, `band` ou `high`). */
function noise({ dur, at = 0, filter = 'low', freq = 4000, to = freq, q = 1, vol = 1, attack = 0.002, curve = 5, crackle = 0 }) {
  const data = new Float32Array(Math.round(dur * RATE));
  let low = 0;
  let band = 0;
  let gate = 1;
  for (let i = 0; i < data.length; i++) {
    const t = i / RATE;
    const f = 2 * Math.sin((Math.PI * Math.min(sweep(freq, to, t / dur), RATE / 6)) / RATE);
    const input = random();
    low += f * band;
    const high = input - low - band / q;
    band += f * high;
    // Estalos elétricos: a cada 6 ms o ruído liga ou desliga.
    if (crackle && i % 132 === 0) gate = random() > crackle - 1 ? 1 : 0.08;
    const out = filter === 'low' ? low : filter === 'band' ? band : high;
    data[i] = out * gate * vol * envelope(t, dur, attack, curve);
  }
  return { at, data };
}

/** Sequência de notas (arpejos e fanfarras). */
const notes = (freqs, { step, dur = step * 2, at = 0, ...rest }) =>
  freqs.map((freq, i) => tone({ freq, dur, at: at + i * step, ...rest }));

/** Mistura as camadas e normaliza para o pico pedido. */
function mix(layers, peak, loop) {
  // Em loop, o que passa do fim volta para o começo: a emenda não é percebida.
  const length = loop ? Math.round(loop * RATE) : Math.max(...layers.map((l) => Math.round(l.at * RATE) + l.data.length));
  const out = new Float32Array(length);
  for (const { at, data } of layers) {
    const start = Math.round(at * RATE);
    for (let i = 0; i < data.length; i++) out[(start + i) % length] += data[i];
  }
  const max = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  return out.map((v) => (v / max) * peak);
}

function toWav(samples) {
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples.length * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return buffer;
}

// -------------------------------------------------------------- ingredientes

const NOTE = { G3: 196, A3: 220, C4: 261.6, D4: 293.7, E4: 329.6, G4: 392, A4: 440, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, C6: 1046.5, E6: 1318.5 };

/** Golpe no ar: ruído que varre de grave para agudo. */
const swoosh = (opts = {}) => noise({ dur: 0.22, filter: 'band', freq: 500, to: 2800, q: 2, attack: 0.08, curve: 3, ...opts });
/** Corpo de um impacto: baque grave. */
const thud = (opts = {}) => tone({ freq: 150, to: 45, dur: 0.2, curve: 5, ...opts });
/** Metal: parciais desafinadas que soam como lâmina ou escudo. */
const clang = (base, { dur = 0.35, at = 0, vol = 0.35 } = {}) =>
  [1, 1.48, 2.37, 3.11].map((ratio, i) => tone({ freq: base * ratio, dur: dur / (1 + i * 0.25), at, vol: vol / (i + 1), curve: 5, wave: 'triangle' }));
const gunshot = ({ at = 0, weight = 1 } = {}) => [
  noise({ dur: 0.14 * weight, at, filter: 'low', freq: 3600, to: 500, curve: 7 }),
  thud({ freq: 200, dur: 0.1 * weight, at, vol: 0.7 }),
];
const zap = ({ at = 0, dur = 0.28 } = {}) => [
  noise({ dur, at, filter: 'high', freq: 2500, crackle: 1, curve: 3 }),
  tone({ freq: 900, to: 120, dur, at, wave: 'saw', vol: 0.35, vibrato: 0.2, curve: 3 }),
];
const growl = (opts = {}) => tone({ freq: 110, to: 70, dur: 0.45, wave: 'saw', vibrato: 0.12, attack: 0.05, curve: 2, ...opts });

// ------------------------------------------------------------------ catálogo
// nome → [pico (volume relativo), camadas]

const SOUNDS = {
  // Interface
  'ui-hover': [0.18, [tone({ freq: 900, to: 1100, dur: 0.04, wave: 'triangle' })]],
  'ui-click': [0.4, [tone({ freq: 620, to: 880, dur: 0.07, wave: 'square', vol: 0.4 }), noise({ dur: 0.02, filter: 'high', freq: 3000, vol: 0.5 })]],
  'ui-back': [0.35, [tone({ freq: 520, to: 260, dur: 0.1, wave: 'triangle' })]],
  'ui-error': [0.35, notes([180, 140], { step: 0.09, dur: 0.1, wave: 'square', curve: 2 })],
  'ui-order': [0.45, [...notes([NOTE.A4, NOTE.E5], { step: 0.05, dur: 0.12, wave: 'triangle' }), noise({ dur: 0.03, filter: 'high', freq: 3500, vol: 0.4 })]],
  'ui-resolve': [0.6, [swoosh(), thud({ at: 0.1 }), ...clang(520, { at: 0.1 })]],
  'battle-start': [0.75, [thud({ freq: 110, dur: 0.5 }), noise({ dur: 0.3, freq: 600, vol: 0.6 }), ...notes([NOTE.D4, NOTE.A4, NOTE.D5], { step: 0.11, dur: 0.45, wave: 'saw', vol: 0.3, curve: 3 })]],

  // Seleção de personagens: uma assinatura por guerreiro
  'select-add': [0.5, notes([NOTE.C5, NOTE.G5], { step: 0.07, dur: 0.2, wave: 'triangle' })],
  'select-remove': [0.4, notes([NOTE.G4, NOTE.C4], { step: 0.07, dur: 0.15, wave: 'triangle' })],
  'select-sora': [0.6, [...clang(880, { dur: 0.5 }), ...notes([NOTE.C5, NOTE.E5, NOTE.G5], { step: 0.07, dur: 0.3, vol: 0.5 })]],
  'select-kodiak': [0.7, [growl(), thud({ freq: 100, dur: 0.35 }), noise({ dur: 0.3, freq: 500, vol: 0.4 })]],
  'select-alexandre': [0.65, [swoosh({ vol: 0.7 }), ...clang(330, { at: 0.12, dur: 0.55, vol: 0.5 }), growl({ at: 0.1, vol: 0.4 })]],
  'select-jay': [0.55, [...zap(), ...notes([NOTE.E5, NOTE.A5, NOTE.E6], { step: 0.05, dur: 0.15, wave: 'square', vol: 0.2 })]],
  'select-jonathan-gold': [0.6, [noise({ dur: 0.04, filter: 'band', freq: 2000, q: 4 }), noise({ dur: 0.05, at: 0.1, filter: 'band', freq: 2600, q: 4 }), ...clang(1400, { at: 0.18, dur: 0.35 })]],
  'select-cass': [0.55, [tone({ freq: 260, to: 190, dur: 0.18, wave: 'saw', vol: 0.4, vibrato: 0.04 }), swoosh({ at: 0.06, freq: 1500, to: 3500 }), ...notes([NOTE.A4, NOTE.D5], { step: 0.09, at: 0.15, dur: 0.25, vol: 0.4 })]],

  // Fluxo da batalha
  cutin: [0.45, [swoosh({ dur: 0.35, freq: 250, to: 2200 }), tone({ freq: 80, to: 160, dur: 0.3, wave: 'saw', vol: 0.15, attack: 0.1 })]],
  skip: [0.35, notes([NOTE.E4, NOTE.C4], { step: 0.12, dur: 0.16, wave: 'triangle' })],
  death: [0.7, [tone({ freq: 330, to: 55, dur: 0.7, wave: 'saw', vol: 0.5, curve: 2, vibrato: 0.03 }), thud({ at: 0.35, freq: 90, dur: 0.4 }), noise({ at: 0.35, dur: 0.35, freq: 700, to: 150, vol: 0.5 })]],
  victory: [0.65, [...notes([NOTE.C4, NOTE.E4, NOTE.G4], { step: 0.13, dur: 0.2, wave: 'square', vol: 0.4 }), ...[NOTE.C5, NOTE.E5, NOTE.G5].map((freq) => tone({ freq, at: 0.39, dur: 0.9, wave: 'triangle', curve: 2.5 }))]],
  defeat: [0.6, [...notes([NOTE.A3, NOTE.G3], { step: 0.3, dur: 0.35, wave: 'saw', vol: 0.35, curve: 2 }), tone({ freq: 146.8, to: 138, at: 0.6, dur: 1, wave: 'saw', vol: 0.4, vibrato: 0.02, curve: 2 })]],

  // Resultados
  hit: [0.7, [thud(), noise({ dur: 0.08, freq: 2500 })]],
  heal: [0.5, notes([NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6], { step: 0.07, dur: 0.3, vol: 0.5, curve: 3 })],
  status: [0.45, notes([NOTE.D5, NOTE.A5], { step: 0.08, dur: 0.2, wave: 'triangle' })],
  'status-armor-boost': [0.55, [...clang(660, { dur: 0.5 }), tone({ freq: 330, to: 660, dur: 0.35, vol: 0.4, attack: 0.08 })]],
  'status-hunters-mark': [0.5, notes([NOTE.E6, NOTE.E6], { step: 0.14, dur: 0.1, wave: 'square', vol: 0.4 })],
  'status-stun': [0.5, notes([NOTE.A5, NOTE.E5, NOTE.A5, NOTE.E5], { step: 0.09, dur: 0.12, wave: 'triangle' })],
  'status-expired': [0.25, [tone({ freq: 700, to: 350, dur: 0.2 })]],
  'energy-gain': [0.45, [tone({ freq: 500, to: 1250, dur: 0.28, wave: 'triangle', vol: 0.45, attack: 0.04, curve: 1.5 }), ...notes([NOTE.E6, NOTE.A5 * 2], { step: 0.08, at: 0.18, dur: 0.14, wave: 'square', vol: 0.18 })]],
  'energy-drain': [0.45, [tone({ freq: 1100, to: 180, dur: 0.3, wave: 'square', vol: 0.4, vibrato: 0.08, curve: 2 })]],

  // Habilidades: `skill-*` é a execução (arma, conjuração); `hit-*` é cada golpe que acerta.
  'skill-bs': [0.55, [swoosh()]],
  'skill-ss': [0.65, [swoosh({ dur: 0.4 }), tone({ freq: 200, to: 600, dur: 0.4, wave: 'saw', vol: 0.3, attack: 0.15 })]],

  'skill-sora-basic': [0.55, [swoosh({ freq: 900, to: 3500 }), ...clang(1200, { at: 0.05, dur: 0.3, vol: 0.15 })]],
  'hit-sora-basic': [0.7, [thud({ vol: 0.6 }), noise({ dur: 0.1, filter: 'high', freq: 2000, vol: 0.6 }), ...clang(990)]],
  'skill-sora-special': [0.65, [...[NOTE.C4, NOTE.G4, NOTE.E5].map((freq) => tone({ freq, dur: 0.8, wave: 'triangle', attack: 0.2, curve: 2, vibrato: 0.01 })), swoosh({ dur: 0.5, vol: 0.2 })]],

  'skill-kodiak-basic': [0.6, [swoosh({ dur: 0.28, freq: 200, to: 1200 })]],
  'hit-kodiak-basic': [0.85, [thud({ freq: 120, dur: 0.32 }), noise({ dur: 0.18, freq: 1500, to: 300 }), ...clang(240, { vol: 0.2 })]],
  'skill-kodiak-special': [0.75, [growl({ dur: 0.6, vol: 0.6 }), noise({ dur: 0.6, freq: 350, to: 120, attack: 0.1, curve: 2 }), thud({ at: 0.4, freq: 80, dur: 0.3 })]],

  'skill-alexandre-basic': [0.6, [swoosh({ dur: 0.26, freq: 350, to: 2000 })]],
  'hit-alexandre-basic': [0.8, [thud({ freq: 140, dur: 0.25 }), noise({ dur: 0.14, freq: 3000, to: 600 }), ...clang(420)]],
  'skill-alexandre-special': [0.75, [growl({ dur: 0.65, freq: 90, to: 180 }), noise({ dur: 0.6, filter: 'band', freq: 400, to: 1400, attack: 0.3, curve: 2, vol: 0.6 })]],
  'hit-alexandre-special': [0.95, [thud({ freq: 160, to: 35, dur: 0.5 }), noise({ dur: 0.3, freq: 3500, to: 250 }), ...clang(300, { dur: 0.6, vol: 0.5 }), swoosh({ dur: 0.12 })]],

  'skill-jay-basic': [0.45, [tone({ freq: 150, to: 900, dur: 0.22, wave: 'square', vol: 0.3, attack: 0.1, vibrato: 0.15, curve: 1 })]],
  'hit-jay-basic': [0.65, zap()],
  'skill-jay-special': [0.7, [tone({ freq: 100, to: 1200, dur: 0.5, wave: 'saw', vol: 0.3, attack: 0.3, vibrato: 0.1, curve: 1 }), noise({ dur: 0.5, filter: 'high', freq: 3000, crackle: 1.2, attack: 0.3, curve: 1, vol: 0.5 })]],
  'hit-jay-special': [0.9, [...zap({ dur: 0.35 }), noise({ dur: 0.7, freq: 900, to: 80, curve: 3 }), thud({ freq: 90, dur: 0.4 })]],

  'skill-jonathan-basic': [0.45, [noise({ dur: 0.04, filter: 'band', freq: 2200, q: 4 }), noise({ dur: 0.04, at: 0.09, filter: 'band', freq: 2800, q: 4 })]],
  'hit-jonathan-basic': [0.65, [...gunshot(), ...clang(1800, { dur: 0.12, vol: 0.1 })]],
  'skill-jonathan-special': [0.55, [noise({ dur: 0.06, filter: 'band', freq: 1200, q: 3 }), noise({ dur: 0.08, at: 0.14, filter: 'band', freq: 1800, q: 3 }), thud({ at: 0.22, freq: 110, dur: 0.12, vol: 0.5 })]],
  'hit-jonathan-special': [0.75, [...gunshot(), ...gunshot({ at: 0.055, weight: 1.4 })]],

  'skill-cass-basic': [0.55, [tone({ freq: 240, to: 150, dur: 0.16, wave: 'saw', vol: 0.4, vibrato: 0.05 }), swoosh({ at: 0.04, dur: 0.18, freq: 1800, to: 4000 })]],
  'hit-cass-basic': [0.65, [thud({ freq: 220, to: 80, dur: 0.12 }), noise({ dur: 0.05, filter: 'band', freq: 1400, q: 3 }), tone({ freq: 320, dur: 0.22, wave: 'triangle', vol: 0.2, vibrato: 0.15 })]],
  'skill-cass-special': [0.55, [tone({ freq: NOTE.A3, dur: 0.6, wave: 'triangle', attack: 0.15, curve: 2, vibrato: 0.03 }), tone({ freq: NOTE.D4 * 1.03, dur: 0.6, wave: 'triangle', attack: 0.25, curve: 2, vol: 0.5 }), swoosh({ dur: 0.3, vol: 0.3 })]],

  // Esquiva: desvio curto (cabe entre dois Acertos) e Parry, uma batida aguda em metal.
  dodge: [0.4, isolated(() => [swoosh({ dur: 0.14, freq: 1200, to: 4200, attack: 0.04 })])],
  parry: [0.75, isolated(() => [...clang(2500, { dur: 0.8, vol: 0.5 }), tone({ freq: 2000, dur: 0.6, vol: 0.3, curve: 4 }), noise({ dur: 0.03, filter: 'high', freq: 4000, vol: 0.5 })])],
};

// ------------------------------------------------------------------- músicas
// Trilhas em loop, em ré menor. Cada função monta os compassos a partir dos acordes.

/** Frequência de uma nota MIDI (69 = Lá 440 Hz). */
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// acorde → [baixo, três vozes]
const CHORDS = {
  Dm: [38, [62, 65, 69]],
  Bb: [34, [58, 62, 65]],
  F: [41, [60, 65, 69]],
  C: [36, [60, 64, 67]],
  Gm: [43, [58, 62, 67]],
  A: [33, [57, 61, 64]],
};

/** Acorde sustentado: dois osciladores levemente desafinados por voz. */
const pad = (voices, { at, dur, vol }) =>
  voices.flatMap((midi) => [0.997, 1.003].map((detune) => tone({ freq: hz(midi) * detune, at, dur, wave: 'triangle', vol, attack: dur * 0.2, release: dur * 0.25, curve: 0.3 })));

/** Melodia: lista de [nota MIDI (0 = pausa), duração em tempos]. */
function melody(line, { beat, at = 0, ...rest }) {
  let time = at;
  return line.flatMap(([midi, beats]) => {
    const layer = midi ? [tone({ freq: hz(midi), at: time, dur: beats * beat * 1.1, ...rest })] : [];
    time += beats * beat;
    return layer;
  });
}

/** Seleção: calma, com bordão, harpa dedilhada, tambor distante e uma trompa. */
function selectTheme() {
  const beat = 60 / 76;
  const bar = beat * 4;
  const progression = ['Dm', 'Dm', 'Bb', 'Bb', 'F', 'F', 'C', 'C'];
  const layers = progression.flatMap((name, i) => {
    const [bass, voices] = CHORDS[name];
    const at = i * bar;
    const arpeggio = [0, 1, 2, 1, 0, 2, 1, 2].map((voice, step) =>
      tone({ freq: hz(voices[voice] + 12), at: at + (step * beat) / 2, dur: beat * 1.2, wave: 'triangle', vol: 0.16, curve: 5 }),
    );
    return [
      ...pad(voices, { at, dur: bar * 1.15, vol: 0.07 }),
      tone({ freq: hz(bass), at, dur: bar * 1.1, vol: 0.35, attack: 0.3, release: 0.6, curve: 0.5 }),
      ...arpeggio,
      thud({ freq: 80, to: 40, at, dur: 0.6, vol: 0.4 }),
      noise({ at, dur: 0.4, freq: 300, vol: 0.12 }),
    ];
  });
  const horn = [[0, 8], [74, 3], [72, 1], [70, 4], [69, 2], [72, 2], [77, 3], [76, 1], [76, 4], [74, 4]];
  layers.push(...melody(horn, { beat, wave: 'triangle', vol: 0.22, attack: 0.12, release: 0.3, curve: 1, vibrato: 0.004 }));
  return { seconds: progression.length * bar, layers };
}

/** Batalha: tambores de guerra, baixo em ostinato e um tema em duas frases. */
function battleTheme() {
  const beat = 60 / 132;
  const bar = beat * 4;
  const progression = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'A', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'Bb', 'C', 'A'];
  const layers = progression.flatMap((name, i) => {
    const [bass, voices] = CHORDS[name];
    const at = i * bar;
    const drums = [0, 1.5, 2, 3.5].map((b) => thud({ freq: 120, to: 45, at: at + b * beat, dur: 0.22, vol: b % 1 ? 0.35 : 0.6 }));
    const snares = [1, 3].map((b) => noise({ at: at + b * beat, dur: 0.16, filter: 'band', freq: 1800, q: 1, vol: 0.22 }));
    const hats = Array.from({ length: 8 }, (_, s) => noise({ at: at + (s * beat) / 2, dur: 0.04, filter: 'high', freq: 3500, vol: s % 2 ? 0.05 : 0.09 }));
    const ostinato = [0, 0, 12, 0, 0, 12, 7, 12].map((interval, s) =>
      tone({ freq: hz(bass + interval), at: at + (s * beat) / 2, dur: beat * 0.45, wave: 'saw', vol: 0.17, curve: 2.5 }),
    );
    return [...drums, ...snares, ...hats, ...ostinato, ...pad(voices, { at, dur: bar, vol: 0.05 })];
  });
  const phraseA = [
    [74, 1.5], [72, 0.5], [74, 1], [77, 1], [76, 1.5], [74, 0.5], [69, 2],
    [74, 1], [70, 1], [74, 1], [77, 1], [76, 2], [72, 2],
    [74, 1.5], [76, 0.5], [77, 1], [81, 1], [79, 1.5], [77, 0.5], [74, 2],
    [74, 1], [70, 1], [67, 1], [70, 1], [73, 2], [69, 2],
  ];
  const phraseB = [
    [77, 2], [74, 2], [79, 2], [76, 2], [81, 3], [79, 1], [77, 2], [74, 2],
    [79, 1.5], [77, 0.5], [74, 2], [77, 1.5], [74, 0.5], [70, 2],
    [76, 1], [77, 1], [79, 2], [81, 2], [73, 2],
  ];
  layers.push(...melody([...phraseA, ...phraseB], { beat, wave: 'square', vol: 0.08, attack: 0.02, release: 0.08, curve: 1.2 }));
  return { seconds: progression.length * bar, layers };
}

// nome → [pico, { duração do loop, camadas }]
const MUSIC = {
  'music-select': [0.55, selectTheme()],
  'music-battle': [0.6, battleTheme()],
};

// -------------------------------------------------------------------- saída

mkdirSync(OUT, { recursive: true });
for (const file of readdirSync(OUT)) if (file.endsWith('.wav')) rmSync(OUT + file);

let bytes = 0;
const save = (name, samples) => {
  const wav = toWav(samples);
  bytes += wav.length;
  writeFileSync(`${OUT}${name}.wav`, wav);
};
for (const [name, [peak, layers]] of Object.entries(SOUNDS)) save(name, mix(layers, peak));
for (const [name, [peak, { seconds, layers }]] of Object.entries(MUSIC)) save(name, mix(layers, peak, seconds));
console.log(`${Object.keys(SOUNDS).length} efeitos e ${Object.keys(MUSIC).length} músicas gerados em src/assets/sounds/generated/ (${Math.round(bytes / 1024)} KB)`);
