import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Bot,
  Brain,
  Zap,
  TrendingUp,
  BarChart3,
  Users,
  ShieldCheck,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  Layers,
  Building2,
  Check,
  UserPlus,
  Target,
  Headphones,
  Megaphone,
} from 'lucide-react';

interface CrmPageProps {
  onBackToHome: () => void;
  onOpenContact: () => void;
}

export const CrmPage: React.FC<CrmPageProps> = ({ onBackToHome, onOpenContact }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  // Why Choose VGT AI CRM
  const whyChooseItems = [
    {
      title: 'AI-Powered Customer Intelligence',
      description: 'Automatically analyze customer behavior, buying patterns, and engagement history in real time.',
      icon: <Brain className="w-6 h-6 text-[#0066CC]" />,
    },
    {
      title: 'Complete Sales Automation',
      description: 'Manage leads, opportunities, quotations, follow-ups, and contracts seamlessly from one platform.',
      icon: <Zap className="w-6 h-6 text-[#5E5CE6]" />,
    },
    {
      title: 'Intelligent Lead Scoring',
      description: 'AI identifies your highest-converting prospects based on historical sales data and engagement metrics.',
      icon: <TrendingUp className="w-6 h-6 text-emerald-600" />,
    },
    {
      title: 'Real-Time Business Insights',
      description: 'Monitor KPIs, revenue pipelines, sales performance, and customer activity through interactive dashboards.',
      icon: <BarChart3 className="w-6 h-6 text-[#00C7BE]" />,
    },
    {
      title: 'Cloud-Based CRM',
      description: 'Access your CRM securely from anywhere using desktop, tablet, or mobile devices with 99.99% uptime.',
      icon: <ShieldCheck className="w-6 h-6 text-purple-600" />,
    },
  ];

  // Complete CRM Feature Modules
  const featureModules = [
    {
      id: 'lead',
      title: 'Lead Management',
      subtitle: 'Generate, assign, qualify, and nurture leads automatically.',
      image: '/images/about_colleagues.png',
      icon: <UserPlus className="w-5 h-5 text-[#0066CC]" />,
      badgeColor: 'bg-blue-50 text-[#0066CC] border-blue-200',
      tags: [
        'Lead Capture',
        'Lead Assignment',
        'AI Lead Scoring',
        'Duplicate Detection',
        'Lead Tracking',
        'Lead Qualification',
        'Follow-up Reminders',
        'Lead Source Analytics',
        'Campaign Attribution',
        'Web Form Integration',
      ],
    },
    {
      id: 'contact',
      title: 'Contact Management',
      subtitle: 'Maintain complete customer profiles in one central hub.',
      image: '/images/professional_woman_office.png',
      icon: <Users className="w-5 h-5 text-[#00C7BE]" />,
      badgeColor: 'bg-teal-50 text-[#00C7BE] border-teal-200',
      tags: [
        'Customer Database',
        'Contact History',
        'Communication Timeline',
        'Notes & Activities',
        'File Management',
        'Email Tracking',
        'Social Media Links',
        'Multiple Contacts',
        'Customer Segmentation',
      ],
    },
    {
      id: 'opportunity',
      title: 'Opportunity Management',
      subtitle: 'Track every sales opportunity from inquiry to closed deal.',
      image: '/images/erp_strategic_projection.png',
      icon: <Target className="w-5 h-5 text-[#5E5CE6]" />,
      badgeColor: 'bg-purple-50 text-[#5E5CE6] border-purple-200',
      tags: [
        'Sales Pipeline',
        'Opportunity Tracking',
        'Probability Forecasting',
        'AI Deal Predictions',
        'Quotation Management',
        'Contract Management',
        'Revenue Forecasting',
        'Competitor Analysis',
      ],
    },
    {
      id: 'automation',
      title: 'Sales Automation',
      subtitle: 'Automate repetitive sales tasks and boost rep efficiency.',
      image: '/images/erp_autonomous_invoicing_vgt.png',
      icon: <Zap className="w-5 h-5 text-amber-600" />,
      badgeColor: 'bg-amber-50 text-amber-600 border-amber-200',
      tags: [
        'Email Sequences',
        'Task Automation',
        'Meeting Scheduling',
        'Proposal Generation',
        'Quote Creation',
        'Sales Follow-up',
        'Customer Notifications',
        'Workflow Automation',
      ],
    },
    {
      id: 'service',
      title: 'Customer Service Management',
      subtitle: 'Deliver exceptional customer support across every channel.',
      image: '/images/happy_manager_vgt_erp_ai.png',
      icon: <Headphones className="w-5 h-5 text-emerald-600" />,
      badgeColor: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      tags: [
        'Ticket Management',
        'Case Management',
        'Knowledge Base',
        'SLA Tracking',
        'Customer Feedback',
        'Live Chat',
        'AI Chatbot',
        'Omnichannel Support',
      ],
    },
    {
      id: 'marketing',
      title: 'Marketing Automation',
      subtitle: 'Create targeted, multi-channel campaigns that convert.',
      image: '/images/ind_retail.png',
      icon: <Megaphone className="w-5 h-5 text-rose-600" />,
      badgeColor: 'bg-rose-50 text-rose-600 border-rose-200',
      tags: [
        'Email Marketing',
        'SMS Campaigns',
        'WhatsApp Integration',
        'Landing Pages',
        'Marketing Automation',
        'Campaign Tracking',
        'ROI Analytics',
        'Customer Journey Mapping',
      ],
    },
  ];

  // AI Differentiators
  const aiDifferentiators = [
    {
      title: 'AI Executive Dashboard',
      description: 'Ask natural language questions like:',
      bullets: [
        'Which deals are likely to close this month?',
        'Which sales representative has the highest conversion rate?',
        'Which customers haven\'t been contacted recently?',
        'Which accounts are at risk of churn?',
        'What is my projected quarterly revenue?',
      ],
    },
    {
      title: 'AI Forecasting & Predictive Analytics',
      description: 'Accurately predict key business metrics:',
      bullets: [
        'Quarterly & Annual Revenue',
        'Sales Representative Target Attainment',
        'Customer Lifetime Value (CLV)',
        'Customer Churn Probability',
        'Contract Renewal Opportunities',
      ],
    },
    {
      title: 'AI Customer Insights & Nudges',
      description: 'Automatically uncover actionable customer intelligence:',
      bullets: [
        'Buying behavior & purchase patterns',
        'Preferred communication channels',
        'High-value target accounts',
        'At-risk accounts requiring intervention',
        'Contextual upsell & cross-sell opportunities',
      ],
    },
    {
      title: 'AI Communication Assistant',
      description: 'Streamline rep outbound activities instantly:',
      bullets: [
        'Generate personalized sales emails',
        'Summarize client call transcripts',
        'Automated follow-up reminders',
        'Instant proposal & quote drafting',
        'AI-recommended customer responses',
      ],
    },
  ];

  // Comparison Matrix: Traditional vs VGT AI CRM
  const comparisonData = [
    { traditional: 'Stores static customer information', vgt: 'Learns continuously from customer interactions' },
    { traditional: 'Manual lead qualification', vgt: 'AI-assisted instant lead scoring' },
    { traditional: 'Manual follow-up tracking', vgt: 'Automated follow-up workflows & nudges' },
    { traditional: 'Basic static dashboards', vgt: 'AI-powered predictive analytics' },
    { traditional: 'Manual sales forecasting', vgt: 'Predictive machine learning sales forecasting' },
    { traditional: 'Limited basic automation', vgt: 'Intelligent workflow automation across all teams' },
    { traditional: 'Reactive customer management', vgt: 'Proactive AI recommendations & risk alerts' },
    { traditional: 'Static reports & spreadsheets', vgt: 'Conversational AI reporting in seconds' },
    { traditional: 'Time-consuming manual data entry', vgt: 'AI-assisted automated data capture' },
    { traditional: 'Basic contact lists', vgt: '360° deep customer intelligence' },
  ];

  // Integrations List
  const integrations = [
    'Microsoft 365',
    'Google Workspace',
    'Microsoft Teams',
    'Outlook',
    'Gmail',
    'ERP Systems',
    'Accounting Software',
    'Payment Gateways',
    'HR Systems',
    'LinkedIn',
    'WhatsApp Business',
    'SMS Platforms',
    'Zoom',
    'Slack',
    'Power BI',
    'API Connectors',
  ];

  // Industries Served
  const industriesList = [
    'Manufacturing',
    'Staffing & Recruitment',
    'Information Technology',
    'Healthcare & Life Sciences',
    'Financial Services',
    'Insurance',
    'Logistics & Freight',
    'Construction',
    'Retail & E-Commerce',
    'Distribution',
    'Professional Services',
    'Education',
  ];

  // Benefits
  const benefitsList = [
    'Increase Sales Productivity',
    'Improve Customer Retention',
    'Shorten Sales Cycles',
    'Enhance Team Collaboration',
    'Automate Repetitive Tasks',
    'Improve Forecast Accuracy',
    'Increase Customer Satisfaction',
    'Generate Better Business Insights',
    'Scale Business Operations',
    'Make Faster Decisions',
  ];

  // FAQs
  const faqs = [
    {
      q: 'Is VGT AI CRM suitable for small and medium businesses?',
      a: 'Yes. VGT AI CRM is built for startups, SMEs, and large enterprises with flexible deployment options and modular pricing that grows with your business.',
    },
    {
      q: 'Can VGT AI CRM integrate with our existing ERP software?',
      a: 'Yes. It seamlessly integrates with legacy ERP systems, Microsoft Dynamics 365, accounting packages, HR tools, and custom databases through secure APIs and pre-built connectors.',
    },
    {
      q: 'Does VGT AI CRM include built-in artificial intelligence capabilities?',
      a: 'Yes. AI is native to the platform — including predictive lead scoring, automated sales forecasting, intelligent workflow automation, customer sentiment analysis, and executive conversational reporting.',
    },
    {
      q: 'Is VGT AI CRM cloud-based and secure?',
      a: 'Yes. VGT AI CRM supports enterprise-grade cloud deployment (SOC2 & ISO-27001 compliant) and can also be configured for private cloud or hybrid enterprise environments as required.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-[#1D1D1F] pt-24 pb-20 font-sans selection:bg-blue-600 selection:text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        
        {/* Breadcrumb Header */}
        <div className="mb-10 flex items-center justify-between">
          <button
            onClick={onBackToHome}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#0066CC] hover:text-[#0071E3] bg-blue-50 px-4 py-2 rounded-full border border-blue-200/80 transition-all hover:scale-105"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home Overview
          </button>

          <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            vgt-ai-crm://enterprise.suite
          </span>
        </div>

        {/* HERO SECTION */}
        <div className="relative mb-24">
          {/* Hero Ambient Background Spotlight Mesh */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] h-[90%] bg-gradient-to-r from-blue-500/15 via-indigo-500/15 to-cyan-500/15 blur-[160px] rounded-full pointer-events-none -z-10" />

          {/* Hero Text Header */}
          <div className="text-center max-w-4xl mx-auto mb-12 sm:mb-16">
            <div className="inline-flex items-center justify-center gap-2 px-4.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#0066CC] text-xs font-extrabold uppercase tracking-widest mb-6 shadow-xs">
              <Sparkles className="w-4 h-4 text-[#0066CC]" />
              <span>INTELLIGENT CUSTOMER RELATIONSHIP MANAGEMENT</span>
            </div>

            <h1 className="display-lg-text text-[#1D1D1F] font-extrabold tracking-tight mb-6 leading-[1.1]">
              VGT AI CRM — Sell Smarter, Close Faster &{' '}
              <span className="bg-gradient-to-r from-[#0066CC] via-[#5E5CE6] to-[#00C7BE] bg-clip-text text-transparent">
                Accelerate Revenue
              </span>
            </h1>

            <p className="lead-text text-slate-600 font-normal max-w-3xl mx-auto mb-10">
              Your CRM should do more than store customer information. VGT AI CRM acts as an intelligent sales assistant that helps your team generate leads, manage relationships, automate workflows, and close deals faster.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={onOpenContact}
                className="w-full sm:w-auto px-9 py-4 rounded-full bg-[#0066CC] hover:bg-[#0071E3] text-white font-semibold text-base shadow-lg hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 group"
              >
                <span>Request a Free Demo</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                onClick={onOpenContact}
                className="w-full sm:w-auto px-9 py-4 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-[#1D1D1F] font-semibold text-base shadow-xs hover:border-slate-400 transition-all duration-300"
              >
                <span>Schedule a CRM Consultation</span>
              </button>
            </div>
          </div>

          {/* STUDIO DISPLAY MONITOR MOCKUP SHOWCASE */}
          <div className="relative max-w-6xl mx-auto group">
            {/* Monitor Screen Frame */}
            <div className="relative rounded-[22px] sm:rounded-[30px] bg-slate-950 border-[8px] sm:border-[14px] border-[#1D1D1F] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.35)] overflow-hidden transition-all duration-500">
              {/* Top Camera Dot */}
              <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 flex items-center justify-center pointer-events-none">
                <div className="w-2.5 h-2.5 rounded-full bg-[#111113] ring-1 ring-slate-800 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-slate-700"></div>
                </div>
              </div>

              {/* Browser Address Bar */}
              <div className="flex items-center justify-between px-5 py-2.5 bg-[#1D1D1F] border-b border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#FF5F56]"></div>
                  <div className="w-3 h-3 rounded-full bg-[#FFBD2E]"></div>
                  <div className="w-3 h-3 rounded-full bg-[#27C93F]"></div>
                  <span className="text-[11px] font-mono text-slate-300 ml-3 font-semibold">
                    vgt-ai-crm://app.enterprise/executive-telemetry
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/40 text-emerald-400 text-[10px] font-mono font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  LIVE TELEMETRY
                </span>
              </div>

              {/* Monitor Display Image */}
              <div className="relative w-full bg-slate-950 overflow-hidden">
                <img
                  src="/images/venus_crm_analytics.png"
                  alt="VGT AI CRM Executive Dashboard on Monitor Display"
                  className="w-full h-auto object-contain block group-hover:scale-[1.005] transition-transform duration-500"
                />
              </div>
            </div>

            {/* Studio Display Metallic Arm & Base */}
            <div className="w-28 sm:w-40 h-8 sm:h-12 bg-gradient-to-b from-[#2C2C2E] via-[#3A3A3C] to-[#1C1C1E] mx-auto border-x border-slate-700 shadow-inner rounded-t-sm -mt-0.5 z-0" />
            <div className="w-64 sm:w-96 h-3 sm:h-4 bg-gradient-to-b from-[#3A3A3C] via-[#2C2C2E] to-[#1C1C1E] rounded-full mx-auto border-t border-slate-500/80 shadow-2xl -mt-1 z-10" />

            {/* Quick KPI Stats Bar Below Dashboard */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 text-center shadow-xs hover:shadow-md transition-shadow">
                <span className="block text-2xl font-extrabold text-[#0066CC]">+42%</span>
                <span className="text-xs font-semibold text-slate-600">Pipeline Velocity</span>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 text-center shadow-xs hover:shadow-md transition-shadow">
                <span className="block text-2xl font-extrabold text-[#5E5CE6]">94%</span>
                <span className="text-xs font-semibold text-slate-600">AI Forecast Accuracy</span>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 text-center shadow-xs hover:shadow-md transition-shadow">
                <span className="block text-2xl font-extrabold text-emerald-600">0 Entry</span>
                <span className="text-xs font-semibold text-slate-600">Manual Logging</span>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 text-center shadow-xs hover:shadow-md transition-shadow">
                <span className="block text-2xl font-extrabold text-[#00C7BE]">99.99%</span>
                <span className="text-xs font-semibold text-slate-600">Cloud Uptime</span>
              </div>
            </div>
          </div>
        </div>

        {/* WHY CHOOSE VGT AI CRM (5 PILLARS) */}
        <div className="mb-24">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0066CC] bg-blue-50 px-4 py-1.5 rounded-full border border-blue-200 mb-4 inline-block">
              CORE ADVANTAGES
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1D1D1F] tracking-tight">
              Why Choose VGT AI CRM?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {whyChooseItems.map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-[24px] p-8 border border-slate-200/90 shadow-xs hover:border-[#0066CC] hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 w-fit mb-6">
                    {item.icon}
                  </div>
                  <h3 className="text-xl font-bold text-[#1D1D1F] mb-3">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed font-normal">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* COMPLETE CRM FEATURE MODULES (7 CARDS) */}
        <div className="mb-24">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#5E5CE6] bg-purple-50 px-4 py-1.5 rounded-full border border-purple-200 mb-4 inline-block">
              END-TO-END CAPABILITIES
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1D1D1F] tracking-tight">
              Complete CRM Features
            </h2>
          </div>

          {/* 3-Column Balanced Grid for 6 Core Modules (With Photo Banners) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-8">
            {featureModules.map((mod, idx) => (
              <div
                key={mod.id}
                className="bg-white rounded-[24px] border border-slate-200/90 shadow-xs hover:border-[#0066CC] hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden group"
              >
                {/* Photo Banner Header */}
                <div className="relative h-44 w-full overflow-hidden bg-slate-100 border-b border-slate-200/60">
                  <img
                    src={mod.image}
                    alt={mod.title}
                    className="w-full h-full object-cover block group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-4 right-4">
                    <span className={`text-[10px] font-mono font-bold px-3 py-1.5 rounded-full border shadow-xs backdrop-blur-md ${mod.badgeColor}`}>
                      SUITE 0{idx + 1}
                    </span>
                  </div>
                </div>

                {/* Card Content Body */}
                <div className="p-7 flex-1 flex flex-col justify-between space-y-6">
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 group-hover:scale-110 transition-transform">
                        {mod.icon}
                      </div>
                      <h3 className="text-xl font-bold text-[#1D1D1F] group-hover:text-[#0066CC] transition-colors">
                        {mod.title}
                      </h3>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed font-normal mb-6">
                      {mod.subtitle}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-100">
                      {mod.tags.map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0066CC] hover:border-blue-200 transition-all"
                        >
                          <Check className="w-3.5 h-3.5 text-[#0066CC] shrink-0" />
                          <span>{tag}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Featured Spotlight Card: AI Sales Assistant */}
          <div className="bg-gradient-to-r from-[#1D1D1F] via-[#242428] to-[#1D1D1F] text-white rounded-[28px] p-8 sm:p-10 border border-blue-500/30 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 blur-[120px] rounded-full pointer-events-none" />
            
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-xl space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-950/90 border border-blue-500/40 text-[#2997FF] text-xs font-mono font-bold">
                  <Sparkles className="w-4 h-4" />
                  <span>NATIVE AI COPILOT</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  AI Sales Assistant & Conversation Intelligence
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed font-normal">
                  Your intelligent 24/7 sales companion, deal advisor, and automated communication assistant built directly into every CRM workflow.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 max-w-2xl">
                {[
                  'Suggest Next Best Action',
                  'Predict Closing Probability',
                  'Customer Sentiment Analysis',
                  'Upselling Recommendations',
                  'Cross-Selling Opportunities',
                  'AI Email Drafting',
                  'AI Meeting Summaries',
                  'Conversation Intelligence',
                ].map((tag, tIdx) => (
                  <span
                    key={tIdx}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900/90 border border-white/15 text-xs font-semibold text-slate-200 hover:border-blue-400 hover:text-white transition-all shadow-xs"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#2997FF] shrink-0" />
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* AI DIFFERENTIATORS (CLEAN GRID NO OUTER BLACK CONTAINER) */}
        <div className="mb-24">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0066CC] bg-blue-50 px-4 py-1.5 rounded-full border border-blue-200 mb-4 inline-block">
              AI ADVANTAGE
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1D1D1F] tracking-tight mb-4">
              AI Features That Make VGT CRM Different
            </h2>
            <p className="lead-text text-slate-600 max-w-2xl mx-auto font-normal">
              Built-in machine learning models that continuously turn customer touchpoints into actionable sales intelligence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {aiDifferentiators.map((diff, idx) => (
              <div
                key={idx}
                className="bg-white rounded-[24px] p-8 border border-slate-200/90 shadow-xs hover:border-[#0066CC] hover:shadow-xl transition-all duration-300 space-y-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-3.5 mb-4">
                    <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100 text-[#0066CC]">
                      <Bot className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-[#1D1D1F] tracking-tight">{diff.title}</h3>
                  </div>

                  <p className="text-sm text-slate-600 font-medium mb-4">{diff.description}</p>

                  <ul className="space-y-3 pt-3 border-t border-slate-100">
                    {diff.bullets.map((b, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-3 text-sm text-slate-700 font-normal">
                        <CheckCircle2 className="w-4.5 h-4.5 text-[#0066CC] shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* COMPARISON TABLE: TRADITIONAL VS VGT AI CRM */}
        <div className="mb-24">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0066CC] bg-blue-50 px-4 py-1.5 rounded-full border border-blue-200 mb-4 inline-block">
              HEAD-TO-HEAD COMPARISON
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1D1D1F] tracking-tight">
              Traditional CRM vs VGT AI CRM
            </h2>
          </div>

          <div className="bg-white rounded-[24px] border border-slate-200/90 shadow-lg overflow-hidden">
            <div className="grid grid-cols-12 bg-slate-900 text-white p-5 text-sm font-bold tracking-wide">
              <div className="col-span-6 border-r border-slate-800 pr-4">TRADITIONAL CRM</div>
              <div className="col-span-6 pl-4 text-[#2997FF] flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>VGT AI CRM (NEXT-GEN)</span>
              </div>
            </div>

            <div className="divide-y divide-slate-200">
              {comparisonData.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 p-5 text-xs sm:text-sm hover:bg-slate-50 transition-colors">
                  <div className="col-span-6 text-slate-500 pr-4 border-r border-slate-100 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                    <span>{row.traditional}</span>
                  </div>
                  <div className="col-span-6 text-[#1D1D1F] font-semibold pl-4 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{row.vgt}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* INTEGRATIONS & INDUSTRIES VISUAL SHOWCASE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-24">
          {/* Ecosystem Integrations */}
          <div className="lg:col-span-6 bg-white rounded-[24px] border border-slate-200/90 shadow-xs overflow-hidden flex flex-col justify-between">
            <div className="relative h-48 w-full overflow-hidden bg-slate-900 border-b border-slate-200/80">
              <img
                src="/images/dynamics365_enterprise_hub.png"
                alt="Ecosystem Integrations"
                className="w-full h-full object-cover block opacity-90 hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-6 px-3 py-1 rounded-full bg-slate-950/80 border border-white/20 text-xs font-mono text-white">
                🔌 Real-Time API Connectors
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-blue-50 text-[#0066CC]">
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-[#1D1D1F]">Ecosystem Integrations</h3>
                  <p className="text-xs text-slate-500 font-normal">Connect Microsoft 365, Teams, Outlook, ERP & HR systems seamlessly</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {integrations.map((item, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-[#0066CC] transition-colors"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Industries We Serve */}
          <div className="lg:col-span-6 bg-white rounded-[24px] border border-slate-200/90 shadow-xs overflow-hidden flex flex-col justify-between">
            <div className="relative h-48 w-full overflow-hidden bg-slate-900 border-b border-slate-200/80">
              <img
                src="/images/ind_manufacturing.png"
                alt="Industries We Serve"
                className="w-full h-full object-cover block opacity-90 hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-6 px-3 py-1 rounded-full bg-slate-950/80 border border-white/20 text-xs font-mono text-white">
                🏭 Industry-Specific Pre-packaged AI
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-purple-50 text-[#5E5CE6]">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-[#1D1D1F]">Industries We Serve</h3>
                  <p className="text-xs text-slate-500 font-normal">Tailored for manufacturing, staffing, healthcare, logistics & finance</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {industriesList.map((ind, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-purple-50 hover:text-[#5E5CE6] transition-colors"
                  >
                    {ind}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* BENEFITS LIST WITH PRODUCTIVITY IMAGE SHOWCASE */}
        <div className="mb-24">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-200 mb-4 inline-block">
              BUSINESS OUTCOMES
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1D1D1F] tracking-tight">
              Benefits of VGT AI CRM
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Visual Productivity Showcase */}
            <div className="lg:col-span-5 bg-white rounded-[28px] border border-slate-200/90 shadow-lg overflow-hidden relative group">
              <div className="relative h-96 w-full overflow-hidden bg-slate-950">
                <img
                  src="/images/happy_manager_vgt_erp_ai.png"
                  alt="High Productivity Executive Team"
                  className="w-full h-full object-cover block group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
                  <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 inline-block">
                    ⚡ PROVEN ROI & ACCELERATION
                  </span>
                  <h4 className="text-xl font-bold text-white">Empower Teams & Shorten Sales Cycles</h4>
                  <p className="text-xs text-slate-300 font-normal leading-relaxed">
                    Proven to boost sales team conversion rates while eliminating up to 15 hours per week of manual CRM data logging.
                  </p>
                </div>
              </div>
            </div>

            {/* 10 Outcome Cards */}
            <div className="lg:col-span-7 grid grid-cols-2 gap-4">
              {benefitsList.map((ben, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-5 border border-slate-200/90 flex items-center gap-3.5 hover:border-emerald-500 transition-all shadow-xs group"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                  <span className="block text-xs font-bold text-[#1D1D1F] group-hover:text-emerald-700 transition-colors">
                    {ben}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* FREQUENTLY ASKED QUESTIONS */}
        <div className="mb-24 max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0066CC] bg-blue-50 px-4 py-1.5 rounded-full border border-blue-200 mb-4 inline-block">
              CLEAR ANSWERS
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1D1D1F] tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs transition-all"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-6 text-left flex items-center justify-between font-bold text-lg text-[#1D1D1F]"
                >
                  <span className="flex items-center gap-3">
                    <HelpCircle className="w-5 h-5 text-[#0066CC] shrink-0" />
                    <span>{faq.q}</span>
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 transition-transform ${
                      openFaq === idx ? 'rotate-180 text-[#0066CC]' : ''
                    }`}
                  />
                </button>

                {openFaq === idx && (
                  <div className="px-6 pb-6 pt-0 text-slate-600 text-base leading-relaxed border-t border-slate-100">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* RICH VISUAL FINAL CTA BANNER */}
        <div className="relative rounded-[28px] overflow-hidden shadow-2xl">
          {/* Background Image Layer */}
          <img
            src="/images/contact_bg.png"
            alt="VGT AI CRM Setup Portal"
            className="absolute inset-0 w-full h-full object-cover block"
          />
          {/* Dark Backdrop Glass Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D12]/95 via-[#1D1D1F]/90 to-[#0B0D12]/95 backdrop-blur-sm" />

          <div className="relative z-10 p-10 sm:p-16 text-center text-white">
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-950/80 border border-blue-500/40 text-xs font-bold text-[#2997FF]">
                <Sparkles className="w-4 h-4" />
                <span>START YOUR AI CRM JOURNEY TODAY</span>
              </div>

              <h2 className="display-lg-text text-white font-extrabold tracking-tight">
                Ready to Grow Your Business with AI?
              </h2>

              <p className="lead-text text-slate-300 font-normal">
                Transform your sales, marketing, and customer service with VGT AI CRM. Empower your teams with intelligent automation, actionable insights, and a 360° view of every customer relationship.
              </p>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={onOpenContact}
                  className="w-full sm:w-auto px-9 py-4 rounded-full bg-[#0066CC] hover:bg-[#0071E3] text-white font-semibold text-base flex items-center justify-center gap-2 shadow-lg hover:scale-105 active:scale-95 transition-all"
                >
                  <span>Book a Free CRM Demo</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <button
                  onClick={onOpenContact}
                  className="w-full sm:w-auto px-9 py-4 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-base transition-all"
                >
                  <span>Request a Personalized Consultation</span>
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
