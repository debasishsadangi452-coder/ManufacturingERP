import React from 'react';
import { CreditCard, Factory, ArrowRight, Check } from 'lucide-react';

interface FeatureBlock {
  id: string;
  moduleName: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  image: string;
  urlPill: string;
  highlights: string[];
}

export const FeatureTabs: React.FC<{ onOpenContact: () => void }> = ({ onOpenContact }) => {
  const featureBlocks: FeatureBlock[] = [
    {
      id: 'billing',
      moduleName: 'Autonomous Billing',
      icon: <CreditCard className="w-5 h-5 text-[#0066CC]" />,
      title: 'Zero-Human Intervention Multi-Subledger Billing',
      description:
        'Automate high-volume enterprise invoicing with real-time tax calculation, currency hedging, and instantaneous ERP subledger synchronization.',
      image: '/images/vgt_finance_billing_dashboard.png',
      urlPill: 'app.vgterp.ai / finance-billing',
      highlights: [
        'Automated 140+ currency conversion ledgers',
        'ISO & SOC2 audit-ready compliance tracking',
        'Sub-second dispute detection & resolution',
      ],
    },
    {
      id: 'plant',
      moduleName: 'Plant Management',
      icon: <Factory className="w-5 h-5 text-[#5E5CE6]" />,
      title: 'Real-Time Industrial IoT Telemetry & Control',
      description:
        'Connect manufacturing floors, automated robotics, and assembly lines directly to predictive AI models to maximize overall equipment effectiveness (OEE).',
      image: '/images/vgt_procurement_dashboard.png',
      urlPill: 'app.vgterp.ai / procurement',
      highlights: [
        '48-hour predictive equipment maintenance alerts',
        'Dynamic energy consumption optimization',
        'Automated inventory replenishment triggers',
      ],
    },
  ];

  return (
    <section id="services" className="w-full py-24 sm:py-32 bg-white relative overflow-hidden border-b border-[#E5E5EA]">
      {/* Lustrous edge glows */}
      <div className="absolute top-10 left-0 -translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(0,102,204,0.28)_0%,rgba(41,151,255,0.12)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-10 right-0 translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(244,114,182,0.25)_0%,rgba(232,121,249,0.12)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10 space-y-24 sm:space-y-32">
        
        {/* Section Title Header */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <h2 className="display-lg-text text-[#1D1D1F] mb-6">
            Built for High-Velocity Operations.
          </h2>
          <p className="lead-text text-slate-600 font-normal">
            Automated multi-subledger billing and industrial plant management operating together seamlessly.
          </p>
        </div>

        {/* Alternating Split Layout Blocks */}
        {featureBlocks.map((block, index) => {
          const isEven = index % 2 === 0;

          return (
            <div
              key={block.id}
              className={`grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center ${
                !isEven ? 'lg:flex-row-reverse' : ''
              }`}
            >
              {/* Text Content Column */}
              <div
                className={`lg:col-span-6 space-y-6 ${
                  !isEven ? 'lg:order-2' : 'lg:order-1'
                }`}
              >
                <h3 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1D1D1F] tracking-tight leading-[1.15]">
                  {block.title}
                </h3>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
                  {block.description}
                </p>

                {/* Checklist Highlights */}
                <div className="space-y-3.5 pt-2">
                  {block.highlights.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3.5">
                      <div className="p-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 mt-0.5 shrink-0">
                        <Check className="w-4 h-4" />
                      </div>
                      <span className="text-base font-medium text-slate-800">{item}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-4">
                  <button
                    onClick={onOpenContact}
                    className="inline-flex items-center justify-center px-8 py-3.5 text-sm font-semibold text-white bg-[#0066CC] hover:bg-[#0071E3] rounded-full shadow-md hover:shadow-lg transition-all group cursor-pointer"
                  >
                    <span>Contact Sales for {block.moduleName}</span>
                    <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>

              {/* Monitor Mockup Display Column */}
              <div
                className={`lg:col-span-6 relative group ${
                  !isEven ? 'lg:order-1' : 'lg:order-2'
                }`}
              >
                {/* Computer Monitor Display Frame */}
                <div className="relative rounded-2xl bg-slate-950 border-[6px] sm:border-[8px] border-[#1D1D1F] shadow-2xl overflow-hidden group hover:shadow-[#0066CC]/20 transition-all duration-500">
                  
                  {/* Top Window Bar */}
                  <div className="flex items-center justify-between px-4 py-2.5 bg-[#1D1D1F] border-b border-slate-800 text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                      <div className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                      <div className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                      <span className="text-[10px] font-mono text-slate-300 ml-2 font-semibold">
                        {block.urlPill}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      LIVE
                    </span>
                  </div>

                  {/* Uncropped Display Image */}
                  <div className="relative w-full bg-slate-950 overflow-hidden flex items-center justify-center">
                    <img
                      src={block.image}
                      alt={`VGT ERP AI screen: ${block.title}`}
                      className="w-full h-auto object-contain block group-hover:scale-[1.01] transition-transform duration-500"
                    />
                  </div>
                </div>

                {/* Studio Display Ergonomic Metallic Stand Arm & Base */}
                <div className="w-20 sm:w-28 h-6 sm:h-8 bg-gradient-to-b from-[#2C2C2E] via-[#3A3A3C] to-[#1C1C1E] mx-auto border-x border-slate-700 shadow-inner rounded-t-sm -mt-0.5 z-0" />
                <div className="w-44 sm:w-64 h-2.5 sm:h-3 bg-gradient-to-b from-[#3A3A3C] via-[#2C2C2E] to-[#1C1C1E] rounded-full mx-auto border-t border-slate-500/80 shadow-md -mt-0.5 z-10" />
              </div>
            </div>
          );
        })}

      </div>
    </section>
  );
};
