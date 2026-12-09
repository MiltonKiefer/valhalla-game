/**
 * Efeitos sonoros, encontrados por convenção de arquivo:
 *
 *   src/assets/sounds/<nome>.(mp3|ogg|wav)  → seu arquivo (tem prioridade)
 *   src/assets/sounds/generated/<nome>.wav  → sintetizado por `npm run sounds`
 *
 * Só as camadas de apresentação usam este módulo.
 */
const generated = import.meta.glob<string>('./sounds/generated/*.wav', { eager: true, query: '?url', import: 'default' });
const custom = import.meta.glob<string>('./sounds/*.{mp3,ogg,wav}', { eager: true, query: '?url', import: 'default' });

const urls = new Map<string, string>();
// A ordem importa: os arquivos próprios sobrescrevem os gerados de mesmo nome.
for (const [path, url] of [...Object.entries(generated), ...Object.entries(custom)]) {
  const name = /([^/]+)\.[a-z0-9]+$/i.exec(path)?.[1];
  if (name) urls.set(name, url);
}

export function getSoundUrl(name: string): string | undefined {
  return urls.get(name);
}

export function listSoundNames(): string[] {
  return [...urls.keys()];
}
