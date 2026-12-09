import React from 'react';
import { Sparkles, Gauge, Activity } from 'lucide-react';
import { useContent } from '@/i18n';

/** Icon and tint per feature — presentation, not copy. */
const FEATURE_STYLES: Record<string, { icon: React.ReactNode; iconBg: string }> = {
  'ai-first': { icon: <Sparkles className="w-5 h-5 text-indigo-600" />, iconBg: 'bg-indigo-50 border-indigo-100' },
  'live-picture': { icon: <Gauge className="w-5 h-5 text-blue-600" />, iconBg: 'bg-blue-50 border-blue-100' },
  'act-now': { icon: <Activity className="w-5 h-5 text-purple-600" />, iconBg: 'bg-purple-50 border-purple-100' },
};

export const OneScreenSection: React.FC = () => {
  const { oneScreen } = useContent();
  const features = oneScreen.features;

  return (
    <section className="w-full py-20 sm:py-28 bg-white relative overflow-hidden border-b border-[#E5E5EA]">
      {/* Lustrous edge glows */}
      <div className="absolute top-10 left-0 -translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(129,140,248,0.25)_0%,rgba(244,114,182,0.08)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-10 right-0 translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(244,114,182,0.25)_0%,rgba(232,121,249,0.12)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
        
        {/* Section Headline */}
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto mb-14 sm:mb-16">
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#1D1D1F] tracking-tight leading-tight mb-5">
            {oneScreen.headline}{' '}
            <span className="bg-gradient-to-r from-[#3B38A6] via-[#5E5CE6] to-[#A259FF] bg-clip-text text-transparent">
              {oneScreen.headlineAccent}
            </span>
          </h2>
          <p className="text-base sm:text-xl text-slate-600 font-normal tracking-tight max-w-3xl">
            {oneScreen.subhead}
          </p>
        </div>

        {/* Big Apple Studio Display Monitor Mockup (No Cropping, Full Width Display) */}
        <div className="max-w-6xl mx-auto mb-16 relative">
          
          {/* Monitor Screen Frame */}
          <div className="bg-[#1D1D1F] rounded-3xl p-3 sm:p-4 shadow-2xl border border-slate-300/80 group">
            
            {/* Monitor Top Browser Window Bar */}
            <div className="bg-[#2C2C2E] rounded-t-2xl px-4 py-2.5 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#FF5F56]" />
                <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
              </div>
              
              {/* URL Pill */}
              <div className="bg-[#1C1C1E] px-5 py-1 rounded-full text-xs font-mono text-slate-300 border border-white/10 flex items-center gap-2 shadow-inner">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>app.vgterp.ai / workforce</span>
              </div>

              <div className="w-12" />
            </div>

            {/* Uncropped Full Screen Dashboard Image */}
            <div className="bg-white rounded-b-2xl overflow-hidden shadow-inner">
              <img
                src="/images/vgt_human_intelligence_dashboard.png"
                alt={oneScreen.imageAlt}
                className="w-full h-auto object-contain block transition-transform duration-700 group-hover:scale-[1.01]"
              />
            </div>
          </div>

          {/* Sleek Apple Studio Display Stand Base */}
          <div className="flex flex-col items-center pointer-events-none">
            {/* Monitor Neck Stem */}
            <div className="w-24 sm:w-32 h-10 sm:h-12 bg-gradient-to-b from-slate-400 via-slate-300 to-slate-200 border-x border-slate-400/50 shadow-md" />
            {/* Monitor Foot Base */}
            <div className="w-56 sm:w-72 h-3.5 sm:h-4 bg-gradient-to-r from-slate-300 via-slate-100 to-slate-300 rounded-t-lg border-t border-slate-400/60 shadow-xl" />
          </div>
        </div>

        {/* 3 Feature Cards Below Monitor */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm transition-all duration-300 hover:shadow-md hover:border-slate-300 flex flex-col justify-between"
            >
              <div>
                <div className={`w-11 h-11 rounded-2xl ${FEATURE_STYLES[item.id]?.iconBg ?? ''} border flex items-center justify-center mb-6`}>
                  {FEATURE_STYLES[item.id]?.icon}
                </div>
                <h3 className="text-xl font-bold text-[#1D1D1F] mb-3 tracking-tight">
                  {item.title}
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed font-normal">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
