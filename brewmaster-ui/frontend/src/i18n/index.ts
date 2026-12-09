export {
  LOCALES,
  DEFAULT_LOCALE,
  PREFIXED_LOCALES,
  LOCALE_LABELS,
  LOCALE_TAGS,
  LOCALE_COOKIE,
  SITE_ORIGIN,
  localeFromPath,
  stripLocale,
  localizedPath,
  localizedUrl,
  type Locale,
} from './config';

export { LocaleProvider, useLocale, useContent } from './LocaleContext';
export type { LandingContent, CampaignVariant } from './types';
export { en } from './en';
export { es } from './es';
export { esMX } from './esMX';
export { ptBR } from './ptBR';
export { fr } from './fr';
export { ja } from './ja';
export { ko } from './ko';
