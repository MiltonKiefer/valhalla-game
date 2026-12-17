/**
 * Textos do conteúdo (JSONs do jogo). O inglês fica nos próprios JSONs e serve de
 * reserva; só as traduções entram em `locales/`, com o id como chave.
 */
import { t } from './index';

export type ContentKind = 'characters' | 'skills' | 'statuses';

export const contentDescription = (kind: ContentKind, id: string, fallback: string): string =>
  t(`content.${kind}.${id}.description`, { defaultValue: fallback });

/** Nome exibido de um recurso próprio (ex.: `rage`). */
export const resourceName = (id: string): string => t(`resource.${id}`, { defaultValue: id });
