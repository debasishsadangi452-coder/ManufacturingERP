import React from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { LaptopMockup } from './LaptopMockup';

interface CampaignHeroProps {
  eyebrow: string;
  headlineTop: string;
  headlineAccent: string;
  subhead: string;
  bullets: string[];
  ctaLabel: string;
  mockupImage: string;
  onContactSales: () => void;
}

export const CampaignHero: React.FC<CampaignHeroProps> = ({
  eyebrow,
  headlineTop,
  headlineAccent,
  subhead,
  bullets,
  ctaLabel,
  mockupImage,
  onContactSales,
}) => {
  return (
    <section id="home" className="w-full relative pt-32 pb-10 sm:pt-40 sm:pb-10 lg:pt-48 lg:pb-10 overflow-hidden bg-white">
      {/* Checkered Grid Pattern Depth Layer */}
      <div className="hero-grid-pattern"></div>

      {/* Eye-Catchy Pastel Mesh Radial Glow Aura */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] sm:w-[1100px] h-[450px] sm:h-[650px] bg-gradient-to-tr from-blue-300/40 via-indigo-200/30 to-cyan-300/40 blur-[150px] rounded-full pointer-events-none z-0 animate-glow"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex flex-col items-center text-center relative z-10">
        {/* Eyebrow Pill */}
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#0066CC] bg-blue-50 px-4 py-1.5 rounded-full border border-blue-200 mb-6">
          <Sparkles className="w-3.5 h-3.5" /> {eyebrow}
        </span>

        {/* Headline */}
        <h1 className="hero-display-text text-[#1D1D1F] max-w-5xl mb-6">
          {headlineTop}{' '}
          <span className="bg-gradient-to-r from-[#0066CC] via-[#5E5CE6] to-[#00C7BE] bg-clip-text text-transparent">
            {headlineAccent}
          </span>
        </h1>

        {/* Lead Tagline */}
        <p className="lead-text max-w-4xl mb-8 text-slate-600 font-normal">{subhead}</p>

        {/* Intent Proof Bullets */}
        <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 mb-10 max-w-4xl">
          {bullets.map((bullet) => (
            <li key={bullet} className="inline-flex items-center gap-2 text-sm sm:text-base text-slate-700 font-medium">
              <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 text-emerald-600" />
              </span>
              {bullet}
            </li>
          ))}
        </ul>

        {/* Primary Contact Sales Pill CTA */}
        <div className="flex items-center justify-center mb-12">
          <button
            onClick={onContactSales}
            className="inline-flex items-center justify-center px-11 py-5 text-lg font-semibold text-white bg-[#0066CC] hover:bg-[#0071E3] active:scale-[0.98] rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 group cursor-pointer"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        {/* COMPUTER MONITOR DISPLAY DEMO */}
        <div className="w-full max-w-[1400px] mx-auto px-0 sm:px-2">
          <LaptopMockup initialImage={mockupImage} />
        </div>
      </div>
    </section>
  );
};
