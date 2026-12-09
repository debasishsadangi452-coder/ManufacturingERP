import React from 'react';
import {
  Factory,
  UtensilsCrossed,
  Shirt,
  FlaskConical,
  Cpu,
  Truck,
  Package,
  Store,
  HeartPulse,
  Zap,
} from 'lucide-react';
import { useContent } from '@/i18n';

/** Icon and colour per industry, in the same order as content.industryStrip.industries. */
const INDUSTRY_STYLES: { icon: React.ElementType; color: string }[] = [
  { icon: Factory, color: 'text-[#0066CC]' },
  { icon: UtensilsCrossed, color: 'text-amber-600' },
  { icon: Shirt, color: 'text-rose-500' },
  { icon: FlaskConical, color: 'text-purple-600' },
  { icon: Cpu, color: 'text-[#5E5CE6]' },
  { icon: Truck, color: 'text-[#0066CC]' },
  { icon: Package, color: 'text-[#00C7BE]' },
  { icon: Store, color: 'text-emerald-600' },
  { icon: HeartPulse, color: 'text-red-500' },
  { icon: Zap, color: 'text-[#5E5CE6]' },
];

export const IndustryStrip: React.FC = () => {
  const { industryStrip } = useContent();
  const industries = industryStrip.industries.map((name, i) => ({
    name,
    ...INDUSTRY_STYLES[i % INDUSTRY_STYLES.length],
  }));
  const track = [...industries, ...industries];

  return (
    <section className="w-full py-10 sm:py-12 bg-white border-b border-[#E5E5EA] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-slate-400 mb-6">
          {industryStrip.eyebrow}
        </p>
      </div>

      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-32 bg-gradient-to-r from-white to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-32 bg-gradient-to-l from-white to-transparent z-10" />

        <div className="overflow-hidden">
          <div className="flex items-center gap-3 w-max animate-industry-marquee">
            {track.map((industry, idx) => {
              const Icon = industry.icon;
              return (
                <div
                  key={idx}
                  className="flex items-center gap-2 shrink-0 px-5 py-2.5 rounded-full bg-white border border-slate-200 shadow-xs hover:border-[#0066CC]/40 hover:shadow-md transition-all duration-300"
                >
                  <Icon className={`w-4 h-4 shrink-0 ${industry.color}`} />
                  <span className="text-sm font-semibold text-[#1D1D1F] whitespace-nowrap">
                    {industry.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
