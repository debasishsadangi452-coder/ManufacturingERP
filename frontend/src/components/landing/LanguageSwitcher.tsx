import React, { useEffect, useRef, useState } from 'react';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { useLocale, LOCALES, LOCALE_LABELS } from '@/i18n';

/**
 * Language control for the navbar.
 *
 * A dropdown rather than a row of per-language buttons: with five locales and
 * more likely, a row does not fit and reads as clutter. This stays one control
 * whatever the locale count.
 *
 * It must exist somewhere obvious. Automatic detection puts most visitors in
 * the right language, but anyone it guesses wrong for needs a way out that is
 * not "scroll to the footer".
 */
export const LanguageSwitcher: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { locale, switchTo } = useLocale();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`relative ${compact ? 'w-full' : ''}`} ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Change language"
        className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 text-slate-700 hover:text-[#0066CC] hover:border-[#0066CC]/40 transition-colors cursor-pointer ${
          compact ? 'w-full justify-between px-4 py-3 text-base font-semibold' : 'px-3 py-2 text-sm font-semibold'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Globe className="w-4 h-4 text-slate-400" />
          {LOCALE_LABELS[locale]}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          className={`absolute z-50 mt-2 min-w-[190px] rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden py-1 ${
            compact ? 'left-0 right-0' : 'right-0'
          }`}
        >
          {LOCALES.map((l) => (
            <li key={l}>
              <button
                role="option"
                aria-selected={l === locale}
                onClick={() => {
                  setOpen(false);
                  if (l !== locale) switchTo(l);
                }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-left transition-colors ${
                  l === locale
                    ? 'text-[#0066CC] font-bold bg-blue-50/60'
                    : 'text-slate-700 hover:bg-[#F5F5F7]'
                }`}
              >
                <span>{LOCALE_LABELS[l]}</span>
                {l === locale && <Check className="w-4 h-4 shrink-0" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
