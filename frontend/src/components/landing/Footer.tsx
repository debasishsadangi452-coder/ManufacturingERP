import React from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';

/**
 * WHATSAPP_NUMBER is the wa.me target — country code + digits only, no
 * spaces, plus signs or dashes. WHATSAPP_DISPLAY is what users see.
 */
const WHATSAPP_NUMBER = '16477220837';
const WHATSAPP_DISPLAY = '+1 647-722-0837';
const CONTACT_EMAIL = 'info@venusglobaltech.com';

/** WhatsApp glyph — lucide-react ships no brand icons. */
const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884a9.82 9.82 0 0 1 6.988 2.896 9.82 9.82 0 0 1 2.893 6.994c-.003 5.45-4.437 9.885-9.885 9.885M20.52 3.449C18.24 1.245 15.24 0 12.045 0 5.463 0 .104 5.334.101 11.892c0 2.096.549 4.142 1.595 5.945L0 24l6.305-1.654a11.96 11.96 0 0 0 5.734 1.459h.005c6.585 0 11.946-5.336 11.949-11.893a11.82 11.82 0 0 0-3.473-8.463" />
  </svg>
);

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#F5F5F7] text-[#7A7A7A] border-t border-[#E0E0E0] pt-16 pb-12 fine-print-apple">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#E0E0E0]">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <a href="#home" className="flex items-center gap-2.5">
              <img src="/images/logo.png" alt="VGT ERP AI" className="h-7 w-auto object-contain rounded-md" />
              <span className="text-base font-semibold tracking-tight text-[#1D1D1F] font-display">
                VGT ERP <span className="text-[#0066CC]">AI</span>
              </span>
            </a>
            <p className="text-xs text-slate-500 leading-relaxed max-w-sm font-normal">
              Next-generation autonomous enterprise ERP suite powering predictive logistics, plant telemetry, multi-currency sub-ledgers, and AI CRM.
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
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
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
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1D1D1F] font-display">Platform Modules</h4>
            <ul className="space-y-2 text-xs font-normal">
              <li><a href="#services" className="hover:text-[#0066CC] transition-colors">Autonomous Invoicing</a></li>
              <li><a href="#services" className="hover:text-[#0066CC] transition-colors">Plant Management IoT</a></li>
              <li><a href="#services" className="hover:text-[#0066CC] transition-colors">Predictive Logistics</a></li>
              <li><a href="#crm" className="hover:text-[#0066CC] transition-colors">Executive CRM Forecasting</a></li>
              <li><a href="#services" className="hover:text-[#0066CC] transition-colors">Multitenant DB Security</a></li>
            </ul>
          </div>

          {/* Verticals Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1D1D1F] font-display">Target Verticals</h4>
            <ul className="space-y-2 text-xs font-normal">
              <li><a href="#industries" className="hover:text-[#0066CC] transition-colors">Manufacturing & Robotics</a></li>
              <li><a href="#industries" className="hover:text-[#0066CC] transition-colors">Energy & Utilities</a></li>
              <li><a href="#industries" className="hover:text-[#0066CC] transition-colors">Healthcare & Pharma</a></li>
              <li><a href="#industries" className="hover:text-[#0066CC] transition-colors">Global Freight & Logistics</a></li>
              <li><a href="#industries" className="hover:text-[#0066CC] transition-colors">Omnichannel Retail</a></li>
            </ul>
          </div>

          {/* Company Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1D1D1F] font-display">Enterprise</h4>
            <ul className="space-y-2 text-xs font-normal">
              <li><a href="#partnership" className="hover:text-[#0066CC] transition-colors flex items-center gap-1">Microsoft Partnership <ArrowUpRight className="w-3 h-3 text-[#0066CC]" /></a></li>
              <li><a href="#faq" className="hover:text-[#0066CC] transition-colors">Security & SLA Uptime</a></li>
              <li><a href="#contact" className="hover:text-[#0066CC] transition-colors">Book Architectural Demo</a></li>
              <li><a href="#contact" className="hover:text-[#0066CC] transition-colors">Careers & Research</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} VGT ERP AI Technologies Inc. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-[#1D1D1F] transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-[#1D1D1F] transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-[#1D1D1F] transition-colors">Trust Center</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
