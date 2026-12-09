import type { CharacterClass } from '@/features/characters';
import { CLASS_LABEL } from '../format';

export function ClassBadge({ characterClass }: { characterClass: CharacterClass }) {
  return <span className={`class-badge class-${characterClass}`}>{CLASS_LABEL[characterClass]}</span>;
}
