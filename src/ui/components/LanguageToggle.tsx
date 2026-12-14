import { useTranslation } from 'react-i18next';
import { LANGUAGES, setLanguage, type Language } from '@/i18n';

// Cada idioma é anunciado no próprio idioma, por isso não passa pela tradução.
const OPTIONS: Record<Language, { short: string; name: string }> = {
  en: { short: 'EN', name: 'English' },
  'pt-BR': { short: 'PT', name: 'Português' },
};

/** Troca o idioma do jogo. Fica só fora do combate; a escolha é salva no navegador. */
export function LanguageToggle() {
  const { t, i18n } = useTranslation();
  return (
    <div className="speed" role="group" aria-label={t('language.group')}>
      {LANGUAGES.map((language) => (
        <button
          key={language}
          type="button"
          className="speed-btn"
          lang={language}
          aria-label={OPTIONS[language].name}
          aria-pressed={i18n.language === language}
          onClick={() => setLanguage(language)}
        >
          {OPTIONS[language].short}
        </button>
      ))}
    </div>
  );
}
