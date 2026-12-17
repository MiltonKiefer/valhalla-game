/**
 * Textos do jogo em inglês (padrão) e português. Usado pelo React e pelo Phaser;
 * o Game Core não importa este módulo. Veja docs/architecture/localization.md.
 */
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ptBR from './locales/pt-BR.json';

export const LANGUAGES = ['en', 'pt-BR'] as const;
export type Language = (typeof LANGUAGES)[number];

const KEY = 'valhalla.language';

/** Idioma salvo no navegador. Sem escolha salva é inglês: o idioma do navegador não é consultado. */
function loadLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(KEY);
    return LANGUAGES.find((l) => l === saved) ?? 'en';
  } catch {
    return 'en';
  }
}

function applyDocumentLang(language: Language): void {
  if (typeof document !== 'undefined') document.documentElement.lang = language;
}

const initial = loadLanguage();
// Com os recursos embutidos, a inicialização é síncrona: `t` já funciona na linha seguinte.
void i18next.use(initReactI18next).init({
  resources: { en: { translation: en }, 'pt-BR': { translation: ptBR } },
  lng: initial,
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // o React já escapa o texto
});
applyDocumentLang(initial);

/** Troca o idioma e salva a escolha. A interface só oferece a troca fora do combate. */
export function setLanguage(language: Language): void {
  void i18next.changeLanguage(language);
  applyDocumentLang(language);
  try { window.localStorage.setItem(KEY, language); } catch { /* sem armazenamento: só a sessão */ }
}

/** Idioma em uso, para formatar números. */
export const currentLanguage = (): string => i18next.language;

export { t } from 'i18next';
