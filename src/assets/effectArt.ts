/**
 * Efeitos visuais do Pixel FX (TESTE): sprite sheets em src/assets/effects/<nome>.png com um
 * <nome>.json ao lado (fps, quadros, tamanho do quadro, pivô e, nos efeitos de corpo, o intervalo em
 * que o efeito redesenha o personagem). Só a camada de apresentação (Phaser) usa este módulo.
 */
export interface EffectMeta {
  fps: number;
  frames: number;
  frameSize: [number, number];
  /** Origem do efeito dentro do quadro (px), normalmente os pés. */
  pivot: [number, number];
  columns: number;
  loop: boolean;
  /** Quadro do impacto (o golpe pousa, o raio cai): o dano deve aparecer por volta dele. */
  impact: number;
  /** Quadros em que o efeito desenha o corpo do personagem: a figura real some nesse intervalo. */
  body?: [number, number] | null;
}

const images = import.meta.glob<string>("./effects/*.png", {
  eager: true,
  query: "?url",
  import: "default",
});
const metas = import.meta.glob<EffectMeta>("./effects/*.json", {
  eager: true,
  import: "default",
});

export interface EffectSheet {
  name: string;
  url: string;
  meta: EffectMeta;
}

const sheets = new Map<string, EffectSheet>();
for (const [path, url] of Object.entries(images)) {
  const name = /\.\/effects\/(.+)\.png$/.exec(path)?.[1];
  const meta = name ? metas[`./effects/${name}.json`] : undefined;
  if (name && meta) sheets.set(name, { name, url, meta });
}

export function listEffectSheets(): EffectSheet[] {
  return [...sheets.values()];
}
