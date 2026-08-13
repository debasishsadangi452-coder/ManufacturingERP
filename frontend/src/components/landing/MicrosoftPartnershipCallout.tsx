import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const MicrosoftPartnershipCallout: React.FC = () => {
  const partnerLogos = [
    { name: 'Microsoft Dynamics 365', icon: '/images/logo_dynamics.svg' },
    { name: 'Amazon Web Services', icon: '/images/logo_aws.svg' },
    { name: 'Oracle Enterprise', icon: '/images/logo_oracle.svg' },
    { name: 'Salesforce CRM', icon: '/images/logo_salesforce.svg' },
    { name: 'NetSuite ERP', icon: '/images/logo_netsuite.svg' },
    { name: 'Microsoft Power BI', icon: '/images/logo_powerbi.svg' },
    { name: 'Odoo Enterprise', icon: '/images/logo_odoo.svg' },
  ];

  return (
    <section id="partnership" className="w-full py-24 sm:py-32 bg-white text-[#1D1D1F] border-b border-[#E5E5EA] relative overflow-hidden">
      {/* Soft Ambient Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[500px] bg-gradient-to-tr from-blue-100/40 via-indigo-100/30 to-cyan-100/40 blur-[170px] rounded-full pointer-events-none z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
        
        {/* Partner Logos Bar */}
        <div className="text-center mb-16">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#0066CC] mb-8">
            NATIVE INTEGRATIONS & ENTERPRISE ECOSYSTEM
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {partnerLogos.map((logo, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-[#0066CC]/50 hover:shadow-md transition-all duration-300 group cursor-pointer"
              >
                <img src={logo.icon} alt={`${logo.name} logo`} className="h-6 w-auto object-contain" />
                <span className="text-xs font-bold text-slate-800 group-hover:text-[#0066CC] transition-colors">
                  {logo.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 32px Apple Light Showcase Card */}
        <div className="relative rounded-[32px] bg-[#F8F9FC] p-8 sm:p-12 lg:p-16 border border-slate-200/90 shadow-xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Text Left Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-xs font-bold text-[#0066CC]">
                <ShieldCheck className="w-4 h-4 text-[#0066CC]" />
                <span>STRATEGIC MICROSOFT CO-SELL ALLIANCE</span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1D1D1F] tracking-tight leading-[1.15]">
                Deep Microsoft Azure & Dynamics 365 Integration.
              </h2>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
                Deploy VGT ERP AI natively inside your existing Azure subscription. Seamlessly bridge Dynamics 365 Business Central, Power BI telemetry, and Azure OpenAI Service with zero data egress friction.
              </p>

              {/* 3 Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-[#0066CC]/30 transition-all">
                  <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block mb-1">MARKETPLACE</span>
                  <span className="text-base font-extrabold text-[#1D1D1F]">IP Co-Sell Ready</span>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-500/30 transition-all">
                  <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block mb-1">SECURITY</span>
                  <span className="text-base font-extrabold text-emerald-600">SOC2 Type II</span>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-[#0066CC]/30 transition-all">
                  <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block mb-1">AVAILABILITY</span>
                  <span className="text-base font-extrabold text-[#0066CC]">99.999% SLA</span>
                </div>
              </div>
            </div>

            {/* Clean Rounded Image Display Column (No Monitor Frame) */}
            <div className="lg:col-span-5 relative group">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-xl bg-white group hover:shadow-2xl transition-all duration-500">
                <img
                  src="/images/microsoft_dynamics_user.png"
                  alt="Operations manager using VGT ERP AI alongside Microsoft Dynamics 365 and Azure AI"
                  className="w-full h-auto object-cover block group-hover:scale-[1.02] transition-transform duration-500"
                />
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
