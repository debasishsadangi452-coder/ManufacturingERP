import React, { useState } from 'react';
import {
  Brain,
  ShoppingCart,
  DollarSign,
  Wrench,
  Calendar,
  CheckCircle,
  TrendingUp,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import { useContent } from '@/i18n';

interface AiAgent {
  id: string;
  name: string;
  role: string;
  tagline: string;
  icon: React.ReactNode;
  themeColor: string;
  badgeBg: string;
  borderHover: string;
  prompts: string[];
  metricLabel?: string;
  metricValue?: string;
}

export const AiTeamSection: React.FC<{ onShowToast: (msg: string) => void }> = ({ onShowToast }) => {
  const content = useContent();
  const aiTeam = content.aiTeam;
  const baseAgents: AiAgent[] = [
    {
      id: 'plant_manager',
      name: 'AI Plant Manager',
      tagline: 'Know which production line is losing money — instantly',
      role: "The CEO's all-access agent. Sees every department and answers any cross-functional question.",
      icon: <Brain className="w-6 h-6 text-purple-600" />,
      themeColor: 'purple',
      badgeBg: 'bg-purple-50 border-purple-200/80',
      borderHover: 'hover:border-purple-500/50 hover:shadow-purple-500/10',
      prompts: ['Which production line is losing money?', 'Give me a full factory snapshot'],
    },
    {
      id: 'procurement',
      name: 'AI Procurement',
      tagline: "Reduce inventory by 30% — reorder only what's needed, from the best supplier",
      role: 'Detects low stock, recommends the best supplier, and prepares purchase orders for one-click approval.',
      icon: <ShoppingCart className="w-6 h-6 text-amber-600" />,
      themeColor: 'amber',
      badgeBg: 'bg-amber-50 border-amber-200/80',
      borderHover: 'hover:border-amber-500/50 hover:shadow-amber-500/10',
      prompts: ['Order 5000 Amber Glass Bottles', 'What do we need to reorder?'],
    },
    {
      id: 'finance',
      name: 'AI Finance',
      tagline: 'Predict next month\'s cash flow before it happens',
      role: 'Your AI CFO: cash-flow forecasts, budget health and expense control on demand.',
      icon: <DollarSign className="w-6 h-6 text-emerald-600" />,
      themeColor: 'emerald',
      badgeBg: 'bg-emerald-50 border-emerald-200/80',
      borderHover: 'hover:border-emerald-500/50 hover:shadow-emerald-500/10',
      prompts: ['What is our cash flow next month?', 'Give me a finance overview'],
    },
    {
      id: 'maintenance',
      name: 'AI Maintenance',
      tagline: 'Predict machine failure 12 days before it happens',
      role: 'Moves you from preventive to predictive: forecasts failures and schedules maintenance automatically.',
      icon: <Wrench className="w-6 h-6 text-red-600" />,
      themeColor: 'red',
      badgeBg: 'bg-red-50 border-red-200/80',
      borderHover: 'hover:border-red-500/50 hover:shadow-red-500/10',
      prompts: ['Which machines are likely to fail soon?', 'Show equipment health'],
    },
    {
      id: 'planner',
      name: 'AI Production Planner',
      tagline: '"Can we finish Customer ABC\'s order before Friday?" — answered in seconds',
      role: 'Checks machine availability, manpower, raw material and overtime to give instant feasibility verdicts.',
      icon: <Calendar className="w-6 h-6 text-blue-600" />,
      themeColor: 'blue',
      badgeBg: 'bg-blue-50 border-blue-200/80',
      borderHover: 'hover:border-blue-500/50 hover:shadow-blue-500/10',
      prompts: ['Can we finish 5000 units of Cola by Friday?', "What's running on the lines right now?"],
    },
    {
      id: 'quality',
      name: 'AI Quality',
      tagline: 'Find your highest-rejection line and stop defects at the source',
      role: 'Your AI Quality Inspector: rejection hotspots, defect trends and operator performance.',
      icon: <CheckCircle className="w-6 h-6 text-cyan-600" />,
      themeColor: 'cyan',
      badgeBg: 'bg-cyan-50 border-cyan-200/80',
      borderHover: 'hover:border-cyan-500/50 hover:shadow-cyan-500/10',
      prompts: ['Which line has the highest rejection rate?', 'What are our top defect types?'],
    },
    {
      id: 'sales',
      name: 'AI Sales Assistant',
      tagline: 'Never lose a customer silently — spot who stopped ordering',
      role: 'Finds dormant customers, tracks open orders and books new sales in seconds.',
      icon: <TrendingUp className="w-6 h-6 text-orange-600" />,
      themeColor: 'orange',
      badgeBg: 'bg-orange-50 border-orange-200/80',
      borderHover: 'hover:border-orange-500/50 hover:shadow-orange-500/10',
      prompts: ["Which customers haven't ordered in 90 days?"],
      metricLabel: 'Revenue realized',
      metricValue: '$48,019,920',
    },
  ];

  // Icons, colours and layout stay here; the words come from the content
  // modules, merged by id so a new locale never touches this file.
  const agents: AiAgent[] = baseAgents.map((a) => {
    const t = content.aiAgents.find((x) => x.id === a.id);
    return t ? { ...a, name: t.name, tagline: t.tagline, role: t.role, prompts: t.prompts } : a;
  });

  const [activeAgent, setActiveAgent] = useState<AiAgent>(agents[0]);

  return (
    <section id="ai-team" className="w-full py-24 sm:py-32 bg-white relative overflow-hidden border-b border-[#E5E5EA] scroll-mt-20">
      {/* Lustrous edge glows */}
      <div className="absolute top-10 left-0 -translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(244,114,182,0.25)_0%,rgba(232,121,249,0.12)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-10 right-0 translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(129,140,248,0.25)_0%,rgba(244,114,182,0.08)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-[#0066CC] bg-blue-50 px-4 py-1.5 rounded-full border border-blue-200 mb-6 inline-flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5" /> {aiTeam.eyebrow}
          </span>
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#1D1D1F] tracking-tight leading-tight mb-6">
            {aiTeam.headline}{' '}
            <span className="bg-gradient-to-r from-[#0066CC] via-[#5E5CE6] to-[#A259FF] bg-clip-text text-transparent">
              {aiTeam.headlineAccent}
            </span>
          </h2>
          <p className="text-base sm:text-xl text-slate-600 font-normal max-w-3xl mx-auto">
            {aiTeam.subhead}
          </p>
        </div>

        {/* 7 AI Agent Cards Layout in a Grid Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-16">
          {agents.map((agent) => {
            const isSelected = activeAgent.id === agent.id;
            return (
              <div
                key={agent.id}
                onClick={() => setActiveAgent(agent)}
                className={`bg-white rounded-2xl p-6 border transition-all duration-300 cursor-pointer flex flex-col justify-between shadow-xs ${
                  agent.borderHover
                } ${
                  isSelected
                    ? 'border-[#0066CC] ring-2 ring-[#0066CC]/20 shadow-md scale-[1.02]'
                    : 'border-slate-200/90'
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`p-2.5 rounded-xl ${agent.badgeBg} border`}>
                      {agent.icon}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#1D1D1F]">{agent.name}</h3>
                      <p className="text-xs text-slate-500 font-normal line-clamp-1">{agent.tagline}</p>
                    </div>
                  </div>

                  {/* Role Description */}
                  <p className="text-xs text-slate-600 leading-relaxed font-normal mb-4">
                    {agent.role}
                  </p>

                  {/* Optional Revenue Metric Bar */}
                  {agent.metricLabel && (
                    <div className="mb-4 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                      <span className="text-emerald-800 font-semibold">{agent.metricLabel}</span>
                      <span className="text-emerald-700 font-mono font-bold">{agent.metricValue}</span>
                    </div>
                  )}

                  {/* Prompt Pills */}
                  <div className="space-y-2 mb-4">
                    {agent.prompts.map((p, pIdx) => (
                      <div
                        key={pIdx}
                        className="w-full text-left text-[11px] px-3 py-1.5 rounded-lg border bg-[#F5F5F7] border-slate-200/60 text-slate-700 line-clamp-1"
                      >
                        "{p}"
                      </div>
                    ))}
                  </div>
                </div>

                {/* Chat Action Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveAgent(agent);
                    onShowToast(`Opened AI copilot session with ${agent.name}.`);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#F5F5F7] hover:bg-[#0066CC] hover:text-white text-[#1D1D1F] text-xs font-semibold flex items-center justify-center gap-2 transition-all mt-2"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Chat with {agent.name}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* BIG Monitor Mockup at the Bottom After Cards End */}
        <div className="max-w-5xl mx-auto w-full">
          <div className="relative rounded-2xl sm:rounded-3xl bg-slate-950 border-[8px] sm:border-[12px] border-[#1D1D1F] shadow-2xl overflow-hidden group">
            
            {/* Monitor Top Window Bar */}
            <div className="bg-[#1C1C1E] px-4 sm:px-6 py-3 flex items-center justify-between border-b border-white/10 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#FF5F56]" />
                <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
                <span className="text-xs font-mono text-slate-300 ml-3 font-semibold">
                  app.vgterp.ai / ai-copilot
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                LIVE CO-PILOT WORKFORCE
              </span>
            </div>

            {/* Uncropped BIG Dashboard Image */}
            <div className="relative w-full bg-slate-950 overflow-hidden flex items-center justify-center">
              <img
                src="/images/ai team.png"
                alt={aiTeam.imageAlt}
                className="w-full h-auto object-contain block group-hover:scale-[1.005] transition-transform duration-500"
              />
            </div>
          </div>

          {/* Studio Display Ergonomic Metallic Stand Arm & Base */}
          <div className="w-28 sm:w-40 h-8 sm:h-12 bg-gradient-to-b from-[#2C2C2E] via-[#3A3A3C] to-[#1C1C1E] mx-auto border-x border-slate-700 shadow-inner rounded-t-sm -mt-0.5 z-0" />
          <div className="w-56 sm:w-80 h-3.5 sm:h-4 bg-gradient-to-b from-[#3A3A3C] via-[#2C2C2E] to-[#1C1C1E] rounded-full mx-auto border-t border-slate-500/80 shadow-xl -mt-0.5 z-10" />
        </div>

      </div>
    </section>
  );
};
