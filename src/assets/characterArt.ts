/**
 * Arte dos personagens, encontrada por convenção de arquivo:
 *
 *   src/assets/characters/<id>/portrait.(png|webp|jpg)  → tela de seleção
 *   src/assets/characters/<id>/battle.(png|webp)        → sprite em campo (olhando para a direita)
 *
 * `<id>` é o id do JSON do personagem. Arquivos ausentes caem no placeholder.
 * Só as camadas de apresentação (React e Phaser) usam este módulo.
 */
const files = import.meta.glob<string>('./characters/*/*.{png,webp,jpg,jpeg}', {
  eager: true,
  query: '?url',
  import: 'default',
});

export interface CharacterArt {
  portrait?: string;
  battle?: string;
}

const artById = new Map<string, CharacterArt>();
for (const [path, url] of Object.entries(files)) {
  const match = /\.\/characters\/([^/]+)\/(portrait|battle)\.[a-z]+$/i.exec(path);
  if (!match) continue;
  const [, id, kind] = match;
  const art = artById.get(id) ?? {};
  art[kind.toLowerCase() as keyof CharacterArt] = url;
  artById.set(id, art);
}

export function getCharacterArt(definitionId: string): CharacterArt {
  return artById.get(definitionId) ?? {};
}

export function listBattleArt(): { id: string; url: string }[] {
  return [...artById].flatMap(([id, art]) => (art.battle ? [{ id, url: art.battle }] : []));
}
