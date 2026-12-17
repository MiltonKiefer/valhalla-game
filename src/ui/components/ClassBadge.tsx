import { useTranslation } from 'react-i18next';
import type { CharacterClass } from '@/features/characters';

export function ClassBadge({ characterClass }: { characterClass: CharacterClass }) {
  const { t } = useTranslation();
  return <span className={`class-badge class-${characterClass}`}>{t(`class.${characterClass}`)}</span>;
}
