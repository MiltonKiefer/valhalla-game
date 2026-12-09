import { getCharacterArt } from '@/assets/characterArt';
import type { CharacterClass } from '@/features/characters';

interface Props {
  definitionId: string;
  name: string;
  characterClass: CharacterClass;
  className?: string;
}

/** Retrato do personagem; sem arte, mostra a inicial sobre a cor da classe. */
export function Portrait({ definitionId, name, characterClass, className = '' }: Props) {
  const { portrait } = getCharacterArt(definitionId);
  return (
    <span className={`portrait class-bg-${characterClass} ${className}`} aria-hidden="true">
      {portrait ? <img src={portrait} alt="" draggable={false} /> : <span className="portrait-initial">{name.charAt(0)}</span>}
    </span>
  );
}
