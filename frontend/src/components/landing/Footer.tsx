import React from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import { CONTACT_EMAIL, WHATSAPP_DISPLAY, WHATSAPP_URL } from '@/lib/contact';
import { useContent, useLocale, LOCALES, LOCALE_LABELS } from '@/i18n';
import { WhatsAppIcon } from './WhatsAppIcon';

export const Footer: React.FC = () => {
  const { footer } = useContent();
  const { locale, switchTo } = useLocale();
  return (
    <footer className="w-full bg-[#F5F5F7] text-[#7A7A7A] border-t border-[#E0E0E0] pt-16 pb-12 fine-print-apple">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#E0E0E0]">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <a href="#home" className="flex items-center gap-2.5">
              <img src="/images/logo.png" alt="VGT ERP AI logo" className="h-7 w-auto object-contain rounded-md" />
              <span className="text-base font-semibold tracking-tight text-[#1D1D1F] font-display">
                VGT ERP <span className="text-[#0066CC]">AI</span>
              </span>
            </a>
            <p className="text-xs text-slate-500 leading-relaxed max-w-sm font-normal">
              {footer.tagline}
            </p>

            {/* Direct Contact Channels */}
            <div className="flex flex-col gap-2.5 pt-1">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-600 hover:text-[#0066CC] transition-colors group w-fit"
              >
                <span className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0066CC] shrink-0 group-hover:border-[#0066CC] transition-colors">
                  <Mail className="w-3.5 h-3.5" />
                </span>
                {CONTACT_EMAIL}
              </a>

              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Chat with VGT ERP AI on WhatsApp at ${WHATSAPP_DISPLAY}`}
                className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-600 hover:text-[#25D366] transition-colors group w-fit"
              >
                <span className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#25D366] shrink-0 group-hover:border-[#25D366] transition-colors">
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                </span>
                {WHATSAPP_DISPLAY}
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 group-hover:text-[#25D366] transition-colors">
                  WhatsApp
                </span>
              </a>
            </div>
          </div>

          {/* Solutions Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1D1D1F] font-display">{footer.columns.modules}</h4>
            <ul className="space-y-2 text-xs font-normal">
              {footer.moduleLinks.map((label) => (
                <li key={label}><a href="#modules" className="hover:text-[#0066CC] transition-colors">{label}</a></li>
              ))}
            </ul>
          </div>

          {/* Verticals Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1D1D1F] font-display">{footer.columns.verticals}</h4>
            <ul className="space-y-2 text-xs font-normal">
              {footer.verticalLinks.map((label) => (
                <li key={label}><a href="#industries" className="hover:text-[#0066CC] transition-colors">{label}</a></li>
              ))}
            </ul>
          </div>

          {/* Company Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1D1D1F] font-display">{footer.columns.enterprise}</h4>
            <ul className="space-y-2 text-xs font-normal">
              {footer.enterpriseLinks.map((label, i) => (
                <li key={label}>
                  <a
                    href={i === 0 ? '#partnership' : i === 1 ? '#faq' : '#contact'}
                    className="hover:text-[#0066CC] transition-colors flex items-center gap-1"
                  >
                    {label}
                    {i === 0 && <ArrowUpRight className="w-3 h-3 text-[#0066CC]" />}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center gap-4">
            <p>© {new Date().getFullYear()} VGT ERP AI Technologies Inc. {footer.rights}</p>
            <div className="flex items-center gap-1" role="group" aria-label="Language">
              {LOCALES.map((l) => (
                <button
                  key={l}
                  onClick={() => switchTo(l)}
                  aria-current={l === locale ? 'true' : undefined}
                  className={`px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                    l === locale ? 'text-[#0066CC] font-bold' : 'hover:text-[#1D1D1F]'
                  }`}
                >
                  {LOCALE_LABELS[l]}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-6">
            {footer.legal.map((label) => (
              <a key={label} href="#" className="hover:text-[#1D1D1F] transition-colors">{label}</a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
