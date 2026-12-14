import 'i18next';
import type en from './locales/en.json';

// Chaves tipadas a partir do inglês: `t()` com chave inexistente não compila.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof en };
  }
}
