import React, { useState } from 'react';
import { ChevronDown, MessageSquare, ArrowRight, Sparkles } from 'lucide-react';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FaqAccordion: React.FC = () => {
  const faqs: FaqItem[] = [
    {
      id: 'faq-1',
      question: 'How does VGT ERP AI integrate with existing SAP or Microsoft Dynamics deployments?',
      answer:
        'VGT ERP AI features pre-built bi-directional data connectors for SAP S/4HANA, Microsoft Dynamics 365, Oracle NetSuite, and Salesforce. Our zero-egress middleware syncs sub-ledgers and telemetry via Kafka event streams with sub-10ms latency.',
    },
    {
      id: 'faq-2',
      question: 'What security compliance and encryption standards are enforced?',
      answer:
        'We support single-tenant isolated database nodes, BYOK (Bring Your Own Key) AES-256 encryption at rest, TLS 1.3 in transit, and complete compliance with ISO-27001, SOC2 Type II, HIPAA, and GDPR.',
    },
    {
      id: 'faq-3',
      question: 'Can VGT ERP AI run on our private cloud or hybrid infrastructure?',
      answer:
        'Yes. VGT ERP AI can be deployed on Microsoft Azure, AWS, Google Cloud Platform, or hybrid on-premises Kubernetes (Azure Arc / Anthos) with full offline edge telemetry resilience.',
    },
    {
      id: 'faq-4',
      question: 'What is the typical deployment timeline for a multi-plant enterprise?',
      answer:
        'Thanks to pre-packaged industry data models, standard pilot deployments take 2 to 4 weeks. Full enterprise multi-region rollout usually finishes within 60 to 90 days.',
    },
    {
      id: 'faq-5',
      question: 'What level of SLA uptime and support does VGT ERP AI guarantee?',
      answer:
        'We guarantee a 99.999% SLA uptime backed by 24/7/365 dedicated enterprise CSM teams, direct Slack/Teams engineer access, and 15-minute response guarantees for P1 incidents.',
    },
  ];

  const [openId, setOpenId] = useState<string>('faq-1');

  const toggleFaq = (id: string) => {
    setOpenId(openId === id ? '' : id);
  };

  const scrollToContact = () => {
    const contactElement = document.getElementById('contact');
    if (contactElement) {
      contactElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="faq" className="w-full py-24 sm:py-32 bg-white relative overflow-hidden scroll-mt-20">
      {/* Lustrous edge glows */}
      <div className="absolute top-10 left-0 -translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(129,140,248,0.25)_0%,rgba(244,114,182,0.08)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-10 right-0 translate-x-1/2 w-[260px] h-[260px] bg-[radial-gradient(circle,rgba(244,114,182,0.25)_0%,rgba(232,121,249,0.12)_45%,transparent_75%)] blur-[70px] rounded-full pointer-events-none z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
        
        {/* Left & Right 2-Column Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          
          {/* LEFT COLUMN: Sticky Header & Enterprise Support Card (5 Cols) */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#0066CC] bg-blue-50 px-4 py-1.5 rounded-full border border-blue-200 mb-6 inline-flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" /> FREQUENTLY ASKED QUESTIONS
              </span>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-[#1D1D1F] tracking-tight leading-tight mb-5">
                Everything you need to know about{' '}
                <span className="bg-gradient-to-r from-[#0066CC] via-[#5E5CE6] to-[#00C7BE] bg-clip-text text-transparent">
                  VGT ERP AI
                </span>
              </h2>
              <p className="text-slate-600 text-base sm:text-lg leading-relaxed font-normal">
                Answers to common technical, compliance, deployment, and integration questions for enterprise operations teams.
              </p>
            </div>

            {/* Direct Engineering Support Box */}
            <div className="p-7 rounded-3xl bg-[#F5F5F7] border border-slate-200/80 space-y-4 shadow-xs">
              <div className="w-10 h-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#0066CC]">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#1D1D1F]">Have a custom architecture question?</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Speak directly with our principal solutions architects and security engineers.
                </p>
              </div>
              <button
                onClick={scrollToContact}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#0066CC] hover:text-[#0071E3] transition-colors pt-2"
              >
                <span>Talk to Solutions Engineer</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Interactive Hairline Accordion List (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            {faqs.map((faq) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                    isOpen
                      ? 'bg-white border-[#0066CC] shadow-md ring-1 ring-[#0066CC]/20'
                      : 'bg-white border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  <button
                    onClick={() => toggleFaq(faq.id)}
                    className="w-full p-6 text-left flex items-center justify-between gap-6 font-bold text-lg sm:text-xl text-[#1D1D1F] transition-colors"
                  >
                    <span className={isOpen ? 'text-[#0066CC]' : 'text-[#1D1D1F]'}>
                      {faq.question}
                    </span>
                    <div
                      className={`p-2 rounded-full transition-all shrink-0 ${
                        isOpen ? 'bg-blue-50 text-[#0066CC] rotate-180' : 'bg-[#F5F5F7] text-slate-500'
                      }`}
                    >
                      <ChevronDown className="w-5 h-5" />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-6 pt-0 text-slate-600 text-base leading-relaxed font-normal border-t border-slate-100 mt-2 pt-4">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>

      </div>
    </section>
  );
};
