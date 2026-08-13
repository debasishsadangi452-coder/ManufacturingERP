import React from 'react';
import { FileSpreadsheet, MessageCircle, FileText, PackageX, ClipboardX, Unplug } from 'lucide-react';
import { useContent } from '@/i18n';

/** Icons are not translatable, so they stay here keyed by content id. */
const PAIN_ICONS: Record<string, React.ReactNode> = {
  spreadsheets: <FileSpreadsheet className="w-5 h-5" />,
  quickbooks: <Unplug className="w-5 h-5" />,
  paper: <FileText className="w-5 h-5" />,
  whatsapp: <MessageCircle className="w-5 h-5" />,
  'missed-orders': <ClipboardX className="w-5 h-5" />,
  'inventory-errors': <PackageX className="w-5 h-5" />,
};

export const ProblemSection: React.FC = () => {
  const { problem } = useContent();
  const pains = problem.pains;

  return (
    <section id="problem" className="w-full py-20 sm:py-28 bg-white relative overflow-hidden border-b border-[#E5E5EA] scroll-mt-20">
      {/* Lustrous edge glows */}
      <div className="absolute top-10 left-0 -translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(244,114,182,0.25)_0%,rgba(232,121,249,0.12)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-10 right-0 translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(129,140,248,0.25)_0%,rgba(244,114,182,0.08)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
        {/* Header Block */}
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-14 sm:mb-20">
          <h2 className="text-3xl sm:text-5xl font-extrabold text-[#1D1D1F] tracking-tight leading-tight mb-4">
            {problem.headline}{' '}
            <span className="bg-gradient-to-r from-[#0066CC] via-[#5E5CE6] to-[#00C7BE] bg-clip-text text-transparent">
              {problem.headlineAccent}
            </span>
          </h2>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed font-normal">
            {problem.subhead}
          </p>
        </div>

        {/* Pain Point Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {pains.map((pain) => (
            <div
              key={pain.id}
              className="p-7 rounded-3xl bg-[#F5F5F7] border border-slate-200/80 hover:border-slate-300 hover:shadow-md transition-all duration-300"
            >
              <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#0066CC] mb-5">
                {PAIN_ICONS[pain.id]}
              </div>
              <h3 className="text-base font-bold text-[#1D1D1F] mb-2">{pain.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed font-normal">{pain.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
