import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { en } from './en';
import { es } from './es';
import { esMX } from './esMX';
import { ptBR } from './ptBR';
import { fr } from './fr';
import { ja } from './ja';
import { ko } from './ko';
import type { LandingContent } from './types';
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_TAGS,
  type Locale,
  localeFromPath,
  localizedPath,
} from './config';

const CONTENT: Record<Locale, LandingContent> = {
  en: en as unknown as LandingContent,
  es,
  'es-mx': esMX,
  'pt-br': ptBR,
  fr,
  ja,
  ko,
};

interface LocaleContextValue {
  locale: Locale;
  content: LandingContent;
  /** Path for the current page in another locale — used by the switcher. */
  pathFor: (locale: Locale) => string;
  /** Switch language, remember the choice, and navigate. */
  switchTo: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

interface LocaleProviderProps {
  /** Explicit locale for a route subtree. Falls back to reading the URL. */
  locale?: Locale;
  children: React.ReactNode;
}

export const LocaleProvider: React.FC<LocaleProviderProps> = ({ locale, children }) => {
  const location = useLocation();
  const navigate = useNavigate();

  // The URL is authoritative: a given URL always renders the same language,
  // regardless of browser settings or previous choices.
  const active: Locale = locale ?? localeFromPath(location.pathname);

  // Keep <html lang> correct for screen readers and for browsers offering to
  // translate. The pre-rendered shells already ship the right value; this keeps
  // it right after client-side navigation between languages.
  useEffect(() => {
    document.documentElement.lang = LOCALE_TAGS[active];
  }, [active]);

  // Remember the language actually being viewed, so a later visit to `/` lands
  // in the same one — whether it was reached by redirect, by typing the URL, or
  // from a shared link.
  //
  // This deliberately covers English too. An earlier version only recorded
  // translated locales, which trapped anyone who had ever opened /es or /ko:
  // the cookie kept redirecting `/` to that language and viewing English never
  // cleared it, so English became unreachable without hunting for the
  // switcher. Whichever language you last actually looked at wins, in both
  // directions.
  useEffect(() => {
    document.cookie = `${LOCALE_COOKIE}=${active}; path=/; max-age=31536000; samesite=lax`;
  }, [active]);

  const value = useMemo<LocaleContextValue>(() => {
    const pathFor = (target: Locale) => localizedPath(location.pathname, target);

    return {
      locale: active,
      content: CONTENT[active],
      pathFor,
      switchTo: (target: Locale) => {
        // Record the deliberate choice so the Accept-Language redirect on `/`
        // never overrides it on a later visit.
        document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=31536000; samesite=lax`;
        navigate(pathFor(target) + location.hash);
      },
    };
  }, [active, location.pathname, location.hash, navigate]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

/** Full locale context — locale, content and the switcher helpers. */
export const useLocale = (): LocaleContextValue => {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    // Landing components are only rendered inside LocaleProvider. Falling back
    // to English rather than throwing keeps any stray usage rendering.
    return {
      locale: DEFAULT_LOCALE,
      content: CONTENT[DEFAULT_LOCALE],
      pathFor: () => '/',
      switchTo: () => undefined,
    };
  }
  return ctx;
};

/** Shorthand for the common case — just the copy. */
export const useContent = (): LandingContent => useLocale().content;
