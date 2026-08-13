import React from 'react';
import { Factory, Package, Building2, Users2 } from 'lucide-react';

interface BusinessType {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}

export const WhoItsForSection: React.FC = () => {
  const businesses: BusinessType[] = [
    {
      id: 'smb-manufacturing',
      icon: <Factory className="w-5 h-5" />,
      title: 'Small and mid-sized manufacturers',
      description:
        'Single plant or job-shop operations that have outgrown spreadsheets but cannot absorb a two-year ERP implementation.',
    },
    {
      id: 'multi-plant',
      icon: <Building2 className="w-5 h-5" />,
      title: 'Multi-plant and multi-location groups',
      description:
        'Several units, warehouses or legal entities that need one consolidated view of stock, cost and margin.',
    },
    {
      id: 'distribution',
      icon: <Package className="w-5 h-5" />,
      title: 'Distributors and warehousing businesses',
      description:
        'Multi-location inventory, purchasing and dispatch where stock accuracy and delivery commitments decide the margin.',
    },
  ];

  return (
    <section id="who-its-for" className="w-full py-20 sm:py-28 bg-white relative overflow-hidden border-b border-[#E5E5EA] scroll-mt-20">
      {/* Lustrous edge glows */}
      <div className="absolute top-10 left-0 -translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(129,140,248,0.25)_0%,rgba(244,114,182,0.08)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-10 right-0 translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(0,102,204,0.28)_0%,rgba(41,151,255,0.12)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
        {/* Header Block */}
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-14 sm:mb-20">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#0066CC] bg-blue-50 px-4 py-1.5 rounded-full border border-blue-200 mb-6">
            <Users2 className="w-3.5 h-3.5" /> WHO IT&apos;S FOR
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-[#1D1D1F] tracking-tight leading-tight mb-4">
            Built for operations-heavy{' '}
            <span className="bg-gradient-to-r from-[#0066CC] via-[#5E5CE6] to-[#00C7BE] bg-clip-text text-transparent">
              manufacturing and distribution
            </span>
          </h2>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed font-normal">
            Small and mid-sized manufacturing and distribution businesses — whether this is your first ERP or the
            replacement for one that never delivered. Built for the CFO, COO, operations director, plant manager and
            supply chain manager who each need a different answer from the same system.
          </p>
        </div>

        {/* Business Type Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {businesses.map((biz) => (
            <div
              key={biz.id}
              className="p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-[#0066CC]/50 hover:shadow-md transition-all duration-300"
            >
              <div className="w-11 h-11 rounded-2xl bg-[#F5F5F7] border border-slate-200 flex items-center justify-center text-[#0066CC] mb-5">
                {biz.icon}
              </div>
              <h3 className="text-base font-bold text-[#1D1D1F] mb-2">{biz.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed font-normal">{biz.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
