/**
 * Locale configuration.
 *
 * Language is expressed as a URL path prefix on the same domain — English at
 * the root, every other locale under its own prefix (/es/...). Never as a
 * subdomain or country domain.
 *
 * The URL is the single source of truth for which language renders. Browser
 * language only influences the one-time redirect from `/`, never what a given
 * URL displays, so any URL is deterministic and shareable.
 */

/**
 * `es` is European Spanish and `es-mx` is Mexican Spanish. They are separate
 * locales rather than one "Spanish" because the vocabulary genuinely differs
 * in this domain: coste/costo, albarán/nota de remisión, escandallo/lista de
 * materiales, previsión/pronóstico, tesorería/flujo de efectivo,
 * informe/reporte, expedición/embarque. Shipping one variant to both markets
 * reads as foreign to whichever audience did not get its own.
 */
export const LOCALES = ['en', 'es', 'es-mx', 'pt-br', 'fr', 'ja', 'ko'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

/** Locales that live under a path prefix. The default locale sits at the root. */
export const PREFIXED_LOCALES = LOCALES.filter((l) => l !== DEFAULT_LOCALE);

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  es: 'Español (España)',
  'es-mx': 'Español (México)',
  'pt-br': 'Português (Brasil)',
  fr: 'Français',
  ja: '日本語',
  ko: '한국어',
};

/** BCP 47 tags used for the `lang` attribute and hreflang annotations. */
export const LOCALE_TAGS: Record<Locale, string> = {
  en: 'en',
  es: 'es',
  'es-mx': 'es-MX',
  'pt-br': 'pt-BR',
  fr: 'fr',
  ja: 'ja',
  ko: 'ko',
};

export const SITE_ORIGIN = 'https://erp.venusglobaltech.com';

/** Cookie that records an explicit language choice, so the automatic
 *  Accept-Language redirect never overrides a deliberate one. */
export const LOCALE_COOKIE = 'lang';

/**
 * Reads the locale from a pathname. `/es/foo` -> 'es', `/foo` -> 'en'.
 */
export function localeFromPath(pathname: string): Locale {
  const segment = pathname.split('/').filter(Boolean)[0];
  return (LOCALES as readonly string[]).includes(segment as Locale)
    ? (segment as Locale)
    : DEFAULT_LOCALE;
}

/**
 * Strips any locale prefix, returning the canonical (English) path.
 * `/es/replace-legacy-erp` -> `/replace-legacy-erp`, `/es` -> `/`.
 */
export function stripLocale(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  if ((LOCALES as readonly string[]).includes(parts[0])) {
    parts.shift();
  }
  return '/' + parts.join('/');
}

/**
 * Builds the path for `pathname` in `locale`, preserving the page.
 * ('/replace-legacy-erp', 'es') -> '/es/replace-legacy-erp'
 */
export function localizedPath(pathname: string, locale: Locale): string {
  const base = stripLocale(pathname);
  if (locale === DEFAULT_LOCALE) return base;
  return base === '/' ? `/${locale}` : `/${locale}${base}`;
}

/** Absolute URL for a page in a given locale — used for canonical and hreflang. */
export function localizedUrl(pathname: string, locale: Locale): string {
  const path = localizedPath(pathname, locale);
  return path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
}
