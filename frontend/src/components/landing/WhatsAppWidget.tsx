import React from 'react';
import { WHATSAPP_URL, WHATSAPP_DISPLAY } from '@/lib/contact';
import { WhatsAppIcon } from './WhatsAppIcon';
import { useContent } from '@/i18n';

/**
 * Floating WhatsApp launcher, bottom-right on every public landing page.
 *
 * Sits at z-40 so the landing Toast (z-50, bottom-right, transient) stays on
 * top when it fires. The authenticated AIChatbot also uses this corner but is
 * gated behind login, so the two never appear together.
 */
export const WhatsAppWidget: React.FC = () => {
  const { whatsapp } = useContent();

  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${whatsapp.aria} ${WHATSAPP_DISPLAY}`}
      className="fixed bottom-6 right-6 z-40 group flex items-center gap-3 outline-none"
    >
      {/* Hover Label (desktop only) */}
      <span className="hidden sm:flex items-center px-4 py-2.5 rounded-full bg-white border border-slate-200 shadow-lg text-sm font-semibold text-[#1D1D1F] whitespace-nowrap opacity-0 translate-x-3 pointer-events-none transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0">
        {whatsapp.label}
      </span>

      {/* Launcher Button */}
      <span className="relative flex items-center justify-center shrink-0">
        {/* Soft attention pulse */}
        <span className="absolute inline-flex w-full h-full rounded-full bg-[#25D366] opacity-40 animate-ping" />
        <span className="relative w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full bg-[#25D366] hover:bg-[#20BA5A] flex items-center justify-center text-white shadow-xl shadow-[#25D366]/30 transition-all duration-300 group-hover:scale-105 group-active:scale-95 ring-1 ring-black/5">
          <WhatsAppIcon className="w-8 h-8 sm:w-9 sm:h-9" />
        </span>
      </span>
    </a>
  );
};
