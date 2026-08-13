import React from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import { CONTACT_EMAIL, WHATSAPP_DISPLAY, WHATSAPP_URL } from '@/lib/contact';
import { WhatsAppIcon } from './WhatsAppIcon';

export const Footer: React.FC = () => {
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
