import React from 'react';
import { FileSpreadsheet, MessageCircle, FileText, PackageX, ClipboardX, Unplug } from 'lucide-react';

interface PainPoint {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}

export const ProblemSection: React.FC = () => {
  const pains: PainPoint[] = [
    {
      id: 'spreadsheets',
      icon: <FileSpreadsheet className="w-5 h-5" />,
      title: 'Spreadsheets as the system of record',
      description:
        'Stock, orders and costing live in workbooks only one person fully understands, and every version is slightly different.',
    },
    {
      id: 'quickbooks',
      icon: <Unplug className="w-5 h-5" />,
      title: 'QuickBooks and disconnected software',
      description:
        'Accounting knows one number, the plant knows another, and nobody can reconcile them without a day of manual work.',
    },
    {
      id: 'paper',
      icon: <FileText className="w-5 h-5" />,
      title: 'Paper-based shop floor processes',
      description:
        'Job cards, inspection sheets and delivery notes on paper mean the data arrives late, incomplete or not at all.',
    },
    {
      id: 'whatsapp',
      icon: <MessageCircle className="w-5 h-5" />,
      title: 'Orders coordinated over WhatsApp',
      description:
        'Customer orders and vendor follow-ups scattered across chats, with no audit trail when something is disputed.',
    },
    {
      id: 'missed-orders',
      icon: <ClipboardX className="w-5 h-5" />,
      title: 'Missed orders and manual data entry',
      description:
        'The same order gets typed three times — quotation, dispatch, invoice — and one of those three is eventually wrong.',
    },
    {
      id: 'inventory-errors',
      icon: <PackageX className="w-5 h-5" />,
      title: 'Inventory errors nobody catches',
      description:
        'Stock on the screen and stock on the rack drift apart until a shortage stops the line or dead stock ties up cash.',
    },
  ];

  return (
    <section id="problem" className="w-full py-20 sm:py-28 bg-white relative overflow-hidden border-b border-[#E5E5EA] scroll-mt-20">
      {/* Lustrous edge glows */}
      <div className="absolute top-10 left-0 -translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(244,114,182,0.25)_0%,rgba(232,121,249,0.12)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-10 right-0 translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(129,140,248,0.25)_0%,rgba(244,114,182,0.08)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
        {/* Header Block */}
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-14 sm:mb-20">
          <h2 className="text-3xl sm:text-5xl font-extrabold text-[#1D1D1F] tracking-tight leading-tight mb-4">
            If this is how the business runs today,{' '}
            <span className="bg-gradient-to-r from-[#0066CC] via-[#5E5CE6] to-[#00C7BE] bg-clip-text text-transparent">
              you are the reason we built this
            </span>
          </h2>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed font-normal">
            Most manufacturers and distributors do not lose money to one big failure. They lose it to spreadsheets,
            QuickBooks, disconnected software, paper processes, WhatsApp coordination, missed orders, inventory errors
            and manual data entry — every day, quietly.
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
                {pain.icon}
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
