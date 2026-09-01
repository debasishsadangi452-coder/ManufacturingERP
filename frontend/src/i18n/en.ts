/**
 * English landing copy — the source of truth for the content shape.
 *
 * `LandingContent` is derived from this object (see ./types), so every other
 * locale must supply exactly these keys. A missing or renamed translation is a
 * TypeScript error, not a silently English string in production.
 *
 * Keep this in step with the pre-rendered shells (frontend/index.html and the
 * campaign shells) — those are what crawlers read.
 */
export const en = {
  meta: {
    localeName: 'English',
    switchTo: 'Ver en español',
  },

  nav: {
    links: [
      { label: 'Home', sectionId: 'home' },
      { label: 'Modules', sectionId: 'modules' },
      { label: 'AI Workforce', sectionId: 'ai-team' },
      { label: 'Industries', sectionId: 'industries' },
      { label: 'FAQ', sectionId: 'faq' },
    ],
    partnership: 'Microsoft Partnership',
    contactSales: 'Contact Sales',
  },

  hero: {
    headlinePrefix: 'Autonomous, AI-Powered',
    rotatingWords: [
      'Manufacturing ERP System',
      'Distribution & Inventory ERP',
      'Production Planning Engine',
      'Autonomous Supply Chain',
      'Real-Time Financial Intelligence',
    ],
    subhead:
      'Run manufacturing, distribution, inventory, purchasing and production planning in one AI-powered ERP. Built for teams on spreadsheets, QuickBooks or no ERP at all — and for those replacing a legacy system.',
    cta: 'Contact Sales',
    dashboardAlt:
      'VGT ERP AI dashboard showing inventory, purchasing and production planning for manufacturing',
  },

  industryStrip: {
    eyebrow: 'Built for every operation-heavy industry',
    industries: [
      'Manufacturing & Robotics',
      'Food & Beverage',
      'Textile & Apparel',
      'Chemicals & Process',
      'Electronics',
      'Global Freight & Logistics',
      'Distribution & Warehousing',
      'Retail & Trading',
      'Healthcare & Pharma',
      'Energy & Utilities',
    ],
  },

  startingPoints: {
    headline: 'Wherever you are today,',
    headlineAccent: 'the jump is the same',
    subhead:
      'VGT ERP AI is built for businesses with no ERP at all — and for those stuck with an ERP that only stores data.',
    playVideo: 'Play Video',
    pauseVideo: 'Pause Video',
    muteVideo: 'Mute Video',
    unmuteVideo: 'Unmute Video',
  },

  problem: {
    headline: 'If this is how the business runs today,',
    headlineAccent: 'you are the reason we built this',
    subhead:
      'Most manufacturers and distributors do not lose money to one big failure. They lose it to spreadsheets, QuickBooks, disconnected software, paper processes, WhatsApp coordination, missed orders, inventory errors and manual data entry — every day, quietly.',
    pains: [
      {
        id: 'spreadsheets',
        title: 'Spreadsheets as the system of record',
        description:
          'Stock, orders and costing live in workbooks only one person fully understands, and every version is slightly different.',
      },
      {
        id: 'quickbooks',
        title: 'QuickBooks and disconnected software',
        description:
          'Accounting knows one number, the plant knows another, and nobody can reconcile them without a day of manual work.',
      },
      {
        id: 'paper',
        title: 'Paper-based shop floor processes',
        description:
          'Job cards, inspection sheets and delivery notes on paper mean the data arrives late, incomplete or not at all.',
      },
      {
        id: 'whatsapp',
        title: 'Orders coordinated over WhatsApp',
        description:
          'Customer orders and vendor follow-ups scattered across chats, with no audit trail when something is disputed.',
      },
      {
        id: 'missed-orders',
        title: 'Missed orders and manual data entry',
        description:
          'The same order gets typed three times — quotation, dispatch, invoice — and one of those three is eventually wrong.',
      },
      {
        id: 'inventory-errors',
        title: 'Inventory errors nobody catches',
        description:
          'Stock on the screen and stock on the rack drift apart until a shortage stops the line or dead stock ties up cash.',
      },
    ],
  },

  whoItsFor: {
    eyebrow: "WHO IT'S FOR",
    headline: 'Built for operations-heavy',
    headlineAccent: 'manufacturing and distribution',
    subhead:
      'Small and mid-sized manufacturing and distribution businesses — whether this is your first ERP or the replacement for one that never delivered. Built for the CFO, COO, operations director, plant manager and supply chain manager who each need a different answer from the same system.',
    businesses: [
      {
        id: 'smb-manufacturing',
        title: 'Small and mid-sized manufacturers',
        description:
          'Single plant or job-shop operations that have outgrown spreadsheets but cannot absorb a two-year ERP implementation.',
      },
      {
        id: 'multi-plant',
        title: 'Multi-plant and multi-location groups',
        description:
          'Several units, warehouses or legal entities that need one consolidated view of stock, cost and margin.',
      },
      {
        id: 'distribution',
        title: 'Distributors and warehousing businesses',
        description:
          'Multi-location inventory, purchasing and dispatch where stock accuracy and delivery commitments decide the margin.',
      },
    ],
  },

  whyVgt: {
    headline: 'Six reasons teams pick',
    headlineAccent: 'VGT ERP AI',
    reasons: [
      {
        id: 'native-ai',
        title: 'AI that is native, not bolted on',
        description:
          "Prediction and recommendation live inside every module — not in a separate analytics add-on you'll never open.",
      },
      {
        id: 'ask-anything',
        title: 'Ask your company anything',
        description:
          'The internal-intelligence chatbot answers stock, margin, order and machine questions in plain language, instantly.',
      },
      {
        id: 'migrate-fresh',
        title: 'Migrate or start fresh',
        description:
          "Import masters and history from your existing ERP, or begin clean if you've never used one. Both paths go live fast.",
      },
      {
        id: 'weeks-to-value',
        title: 'Weeks to value, not years',
        description:
          'Modular rollout means the first module is producing results while the rest is still being configured.',
      },
      {
        id: 'cost-visible',
        title: 'Cost you can see',
        description:
          'Purchase price drift, idle capacity, overtime and dead stock surfaced as rupee-value opportunities, not raw tables.',
      },
      {
        id: 'anomaly-watch',
        title: 'Anomaly & fraud watch',
        description:
          'Continuous monitoring flags unusual entries, duplicate billing and consumption spikes before they become losses.',
      },
    ],
  },

  erpComparison: {
    headline: 'A basic ERP remembers.',
    headlineAccent: 'ERP AI decides.',
    subhead: 'Same operational backbone. A completely different return on it.',
    traditionalLabel: 'Traditional ERP',
    aiLabel: 'VGT ERP AI',
    traditionalFeatures: [
      'Stores and organises business data',
      'Standardises processes',
      'Generates operational reports',
      'Requires users to interpret data',
      'Reactive to business events',
      'Depends heavily on manual analysis',
      'Slow, rigid module customisations',
      'Siloed operational visibility',
    ],
    aiFeatures: [
      'Learns continuously from your data',
      'Predicts demand and business trends',
      'Recommends the optimal decision',
      'Automates repetitive processes',
      'Detects anomalies and fraud',
      'Finds cost-reduction opportunities',
      'Optimises production and inventory',
      'Supports executives with AI insights',
    ],
    matrixHeaders: { area: 'Business area', traditional: 'Traditional ERP', vgt: 'VGT ERP AI' },
    matrix: [
      { area: 'Productivity', traditional: 'Medium', vgt: 'Very high' },
      { area: 'Automation', traditional: 'Moderate', vgt: 'Extensive' },
      { area: 'Decision speed', traditional: 'Hours or days', vgt: 'Minutes or seconds' },
      { area: 'Forecast accuracy', traditional: 'Moderate', vgt: 'High' },
      { area: 'Cost reduction', traditional: 'Limited', vgt: 'Significant' },
      { area: 'Customer experience', traditional: 'Standard', vgt: 'Personalised & proactive' },
      { area: 'Executive support', traditional: 'Reports', vgt: 'AI recommendations' },
      { area: 'ROI', traditional: '2–4 years', vgt: '12–24 months' },
    ],
  },

  oneScreen: {
    headline: 'Your whole operation,',
    headlineAccent: 'on one intelligent screen',
    subhead:
      "No hunting through menus or waiting for a report. The command centre shows what's happening now — and what the AI suggests you do next.",
    imageAlt:
      'VGT ERP AI workforce dashboard showing shift planning, productivity analytics and skill-based allocation',
    features: [
      {
        id: 'ai-first',
        title: 'AI-first navigation',
        description:
          'Every module — production, inventory, procurement, quality and demand — powered by native intelligence.',
      },
      {
        id: 'live-picture',
        title: 'Live operating picture',
        description:
          'OEE, on-time delivery, quality pass rate and plant utilization updated second by second.',
      },
      {
        id: 'act-now',
        title: 'Act from the dashboard',
        description:
          'Raise a work order, run a demand forecast or approve procurement directly from the screen.',
      },
    ],
  },

  rollout: {
    eyebrow: 'HOW ROLLOUT WORKS',
    headline: 'Live in weeks,',
    headlineAccent: 'not years',
    subhead:
      'A staged rollout designed so your team never stops working while the platform goes in.',
    steps: [
      {
        step: 'STEP 1',
        title: 'Discovery in 30 minutes',
        description:
          'We map your current flow — spreadsheets, legacy ERP or paper — and mark where time, stock and margin leak today.',
      },
      {
        step: 'STEP 2',
        title: 'Data & masters ready',
        description:
          'Items, BOMs, vendors, customers and opening balances imported and validated. No re-typing years of history.',
      },
      {
        step: 'STEP 3',
        title: 'Go live module by module',
        description:
          'The highest-pain module goes first and starts returning value while the rest is still being configured.',
      },
      {
        step: 'STEP 4',
        title: 'AI starts compounding',
        description:
          'Forecasts sharpen, anomalies get caught and the copilot answers your team before they open a report.',
      },
    ],
  },

  coreModules: {
    headline: 'Every core area, with',
    headlineAccent: 'intelligence built in',
    subhead:
      'Not ten tools bolted together — one data model, one AI brain, one login across the whole operation.',
    modules: [
      { id: 'production', title: 'Production', description: 'AI-optimised scheduling, live OEE and bottleneck prediction before the line stalls.' },
      { id: 'inventory', title: 'Inventory', description: 'Demand-driven stock levels, auto reorder points, zero dead-stock creep.' },
      { id: 'purchase', title: 'Purchase', description: 'Vendor scoring, price-trend alerts and AI-suggested purchase quantities.' },
      { id: 'sales-crm', title: 'Sales & CRM', description: 'Quotation to dispatch in one thread, with win-probability and reorder nudges.' },
      { id: 'quality', title: 'Quality', description: 'Inspection plans, rejection analytics and root-cause patterns found automatically.' },
      { id: 'maintenance', title: 'Maintenance', description: 'Predictive breakdown alerts from machine and service-history patterns.' },
      { id: 'logistics', title: 'Dispatch & Logistics', description: 'Load planning, delivery commitments and freight cost visibility per order.' },
      { id: 'workforce', title: 'Workforce', description: 'Shift planning, productivity analytics and skill-based allocation.' },
      { id: 'finance', title: 'Finance', description: 'Live costing, margin leakage detection and cash-flow forecasting.' },
      { id: 'ai-chatbot', title: 'AI Chatbot', description: 'Ask your company anything about stock, margin, orders and machines in plain language.' },
    ],
  },

  aiTeam: {
    eyebrow: 'Autonomous Workforce',
    headline: 'Meet Your',
    headlineAccent: 'AI Team',
    subhead:
      '7 specialized AI copilot agents working 24/7 across plant operations, finance, quality, procurement, maintenance, production, and sales.',
    imageAlt:
      'VGT ERP AI copilot agents working across production, inventory, procurement and finance',
  },

  industries: {
    eyebrow: 'Tailored for Complex Industries',
    headline: 'Built for the industries',
    headlineAccent: 'that actually make things',
  },

  microsoft: {
    eyebrow: 'STRATEGIC MICROSOFT CO-SELL ALLIANCE',
    marketplaceLabel: 'MARKETPLACE',
    marketplaceValue: 'IP Co-Sell Ready',
    headline: 'Deep Microsoft Azure & Dynamics 365 Integration.',
    body: 'Deploy VGT ERP AI natively inside your existing Azure subscription. Seamlessly bridge Dynamics 365 Business Central, Power BI telemetry, and Azure OpenAI Service with zero data egress friction.',
    imageAlt: 'Operations manager using VGT ERP AI alongside Microsoft Dynamics 365 and Azure AI',
  },

  featureTabs: {
    headline: 'Built for High-Velocity Operations.',
    subhead:
      'Automated multi-subledger billing and industrial plant management operating together seamlessly.',
    ctaPrefix: 'Contact Sales for',
    blocks: [
      {
        id: 'billing',
        moduleName: 'Autonomous Billing',
        title: 'Zero-Human Intervention Multi-Subledger Billing',
        description:
          'Automate high-volume enterprise invoicing with real-time tax calculation, currency hedging, and instantaneous ERP subledger synchronization.',
        highlights: [
          'Automated 140+ currency conversion ledgers',
          'ISO & SOC2 audit-ready compliance tracking',
          'Sub-second dispute detection & resolution',
        ],
      },
      {
        id: 'plant',
        moduleName: 'Plant Management',
        title: 'Real-Time Industrial IoT Telemetry & Control',
        description:
          'Connect manufacturing floors, automated robotics, and assembly lines directly to predictive AI models to maximize overall equipment effectiveness (OEE).',
        highlights: [
          '48-hour predictive equipment maintenance alerts',
          'Dynamic energy consumption optimization',
          'Automated inventory replenishment triggers',
        ],
      },
    ],
  },

  aiAgents: [
    {
      id: 'plant_manager',
      name: 'AI Plant Manager',
      tagline: 'Know which production line is losing money — instantly',
      role: "The CEO's all-access agent. Sees every department and answers any cross-functional question.",
      prompts: ['Which production line is losing money?', 'Give me a full factory snapshot'],
    },
    {
      id: 'procurement',
      name: 'AI Procurement',
      tagline: 'Reduce inventory by 30% — reorder only what\'s needed, from the best supplier',
      role: 'Detects low stock, recommends the best supplier, and prepares purchase orders for one-click approval.',
      prompts: ['Order 5000 Amber Glass Bottles', 'What do we need to reorder?'],
    },
    {
      id: 'finance',
      name: 'AI Finance',
      tagline: 'Predict next month\'s cash flow before it happens',
      role: 'Your AI CFO: cash-flow forecasts, budget health and expense control on demand.',
      prompts: ['What is our cash flow next month?', 'Give me a finance overview'],
    },
    {
      id: 'maintenance',
      name: 'AI Maintenance',
      tagline: 'Predict machine failure 12 days before it happens',
      role: 'Moves you from preventive to predictive: forecasts failures and schedules maintenance automatically.',
      prompts: ['Which machines are likely to fail soon?', 'Show equipment health'],
    },
    {
      id: 'planner',
      name: 'AI Production Planner',
      tagline: 'Can we finish Customer ABC\'s order before Friday? — answered in seconds',
      role: 'Checks machine availability, manpower, raw material and overtime to give instant feasibility verdicts.',
      prompts: ['Can we finish 5000 units of Cola by Friday?', "What is running on the lines right now?"],
    },
    {
      id: 'quality',
      name: 'AI Quality',
      tagline: 'Find your highest-rejection line and stop defects at the source',
      role: 'Your AI Quality Inspector: rejection hotspots, defect trends and operator performance.',
      prompts: ['Which line has the highest rejection rate?', 'What are our top defect types?'],
    },
    {
      id: 'sales',
      name: 'AI Sales Assistant',
      tagline: 'Never lose a customer silently — spot who stopped ordering',
      role: 'Finds dormant customers, tracks open orders and books new sales in seconds.',
      prompts: ["Which customers have not ordered in 90 days?"],
    },
  ],

  industryGrid: {
    eyebrow: 'Target Verticals',
    headline: 'Tailored for Complex Industries.',
    subhead:
      'Pre-packaged industrial AI modules tailored to strict regulatory compliance, extreme load volumes, and legacy ERP migrations.',
    items: [
      { id: 'manufacturing', name: 'Manufacturing & Robotics', statLabel: 'OEE Throughput', description: 'Autonomous assembly telemetry, predictive spares procurement, and robotic cell optimization.' },
      { id: 'energy', name: 'Energy & Utilities', statLabel: 'Grid Load Variance', description: 'Smart grid metering synchronization, renewable load balancing, and asset longevity modeling.' },
      { id: 'healthcare', name: 'Healthcare & Pharma', statLabel: 'FDA Track & Trace', description: 'HIPAA compliant cold-chain logistics telemetry, clinical trial supply chain, and ledger tracking.' },
      { id: 'logistics', name: 'Global Freight & Port Logistics', statLabel: 'Manifest Sync Time', description: 'Multi-modal cargo routing, automated customs clearance, and container telemetry tracking.' },
      { id: 'retail', name: 'Omnichannel Retail & E-Com', statLabel: 'Stock Accuracy', description: 'Unified inventory subledgers, dynamic margin pricing AI, and automated vendor reordering.' },
      { id: 'finance', name: 'Banking & Enterprise Finance', statLabel: 'Reconciled / Day', description: 'Multi-entity consolidation ledgers, real-time treasury position, and automated tax reporting.' },
    ],
  },

  faq: {
    eyebrow: 'FREQUENTLY ASKED QUESTIONS',
    headline: 'Everything you need to know about',
    headlineAccent: 'VGT ERP AI',
    subhead:
      'Answers for first-time ERP buyers moving off spreadsheets and QuickBooks, for teams replacing a legacy system, and for the technical, compliance and deployment questions that follow.',
    supportTitle: 'Have a custom architecture question?',
    supportBody: 'Speak directly with our principal solutions architects and security engineers.',
    supportCta: 'Talk to Solutions Engineer',
    items: [
      {
        id: 'faq-no-erp',
        question: 'What is the best ERP for a manufacturing business with no ERP yet?',
        answer:
          'If you are running on spreadsheets, QuickBooks, paper or WhatsApp today, the right first ERP is one that imports what you already have and goes live in stages. VGT ERP AI needs no existing ERP to start: we import items, BOMs, vendors, customers and opening balances, then take the highest-pain module live in 2 to 4 weeks while the rest is configured.',
      },
      {
        id: 'faq-spreadsheets',
        question: 'Can I replace spreadsheets and QuickBooks with one system?',
        answer:
          'Yes. Inventory, purchasing, production planning, sales, dispatch and finance run in a single system, so the same order is never typed three times. Finance includes QuickBooks onboarding and sync, so you can move across without abandoning your accounting history or re-keying years of data.',
      },
      {
        id: 'faq-alternative',
        question: 'Is there an easier alternative to NetSuite, SAP Business One or Odoo?',
        answer:
          'VGT ERP AI is designed as a lighter-weight alternative for businesses that do not want a multi-year implementation. Pilot deployments run 2 to 4 weeks against the 12 to 24 months a traditional suite often takes, typical ROI lands in 12 to 24 months rather than 2 to 4 years, and AI forecasting, anomaly detection and recommendations are built into every module instead of sold as a separate analytics product.',
      },
      {
        id: 'faq-ai-native',
        question: 'How is an AI-native ERP different from a traditional ERP with AI added on?',
        answer:
          'A traditional ERP stores data, standardises process and generates reports, then leaves your team to interpret them. VGT ERP AI predicts demand, recommends purchase quantities, flags anomalies and answers plain-language questions from inside the module you are already working in — so decisions take minutes rather than hours or days.',
      },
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
    ],
  },

  contact: {
    headline: 'See your own numbers running on AI',
    bullets: [
      'Works whether you have an ERP or none',
      'Rollout plan and ROI estimate shared after the call',
    ],
    fields: {
      name: 'Full name',
      namePlaceholder: 'John Miller',
      company: 'Company',
      companyPlaceholder: 'VGT Industries',
      email: 'Work email',
      emailPlaceholder: 'you@company.com',
      phone: 'Phone',
      phonePlaceholder: '+1 (555) 123-4567',
      situationLabel: 'Where are you today?',
      situation: 'Current situation',
      situationOptions: [
        "We don't use any ERP yet",
        'Using a basic legacy ERP',
        'Looking to upgrade our enterprise AI setup',
      ],
      message: 'What would you like to fix first?',
      messagePlaceholder: 'Production planning, inventory accuracy, costing...',
    },
    submit: 'Request my demo',
    submitting: 'Sending...',
    success: 'Demo request recorded.',
  },

  footer: {
    tagline:
      'Next-generation autonomous enterprise ERP suite powering predictive logistics, plant telemetry, multi-currency sub-ledgers, and AI CRM.',
    columns: {
      modules: 'Platform Modules',
      verticals: 'Target Verticals',
      enterprise: 'Enterprise',
    },
    moduleLinks: [
      'Autonomous Invoicing',
      'Plant Management IoT',
      'Predictive Logistics',
      'Executive CRM Forecasting',
      'Multitenant DB Security',
    ],
    verticalLinks: [
      'Manufacturing & Robotics',
      'Energy & Utilities',
      'Healthcare & Pharma',
      'Global Freight & Logistics',
      'Omnichannel Retail',
    ],
    enterpriseLinks: [
      'Microsoft Partnership',
      'Security & SLA Uptime',
      'Book Architectural Demo',
      'Careers & Research',
    ],
    rights: 'All rights reserved.',
    legal: ['Privacy Policy', 'Terms of Service', 'Trust Center'],
  },

  whatsapp: {
    label: 'Chat on WhatsApp',
    aria: 'Chat with VGT ERP AI on WhatsApp at',
  },

  campaigns: {
    'first-time': {
      title: 'First ERP System for Manufacturing & Distribution | VGT ERP AI',
      description:
        'Your first ERP for manufacturing and distribution. Replace spreadsheets, QuickBooks and paper with inventory, purchasing, production planning and finance in one system.',
      eyebrow: 'For teams with no ERP yet',
      headlineTop: 'Your first ERP, without',
      headlineAccent: 'the two-year project',
      subhead:
        'Still running the business on spreadsheets, QuickBooks or paper? VGT ERP AI brings manufacturing, distribution, inventory, purchasing and production planning into one AI-powered system — and the first module goes live in weeks, not years.',
      bullets: [
        'No ERP required to start',
        'Import from spreadsheets or QuickBooks',
        'First module live in 2–4 weeks',
      ],
      ctaLabel: 'Book a 30-minute discovery',
    },
    legacy: {
      title: 'Replace Your Legacy ERP with AI | VGT ERP AI',
      description:
        'An easier alternative to NetSuite, SAP Business One and Odoo. Replace a legacy ERP across production planning, inventory, purchasing, supply chain and finance — without re-typing years of data.',
      eyebrow: 'For teams replacing a legacy ERP',
      headlineTop: 'Replace the ERP that',
      headlineAccent: 'only stores data',
      subhead:
        'A legacy ERP records what already happened. VGT ERP AI predicts, recommends and acts across production planning, inventory, purchasing, supply chain and finance — and imports your masters and history so nobody re-types years of data.',
      bullets: [
        'Migrate masters, BOMs and balances',
        'Connectors for SAP, Dynamics 365, NetSuite',
        'Module-by-module cutover, no big bang',
      ],
      ctaLabel: 'Book a migration review',
    },
  },

  home: {
    title: 'AI ERP Software for Manufacturing & Distribution | VGT ERP AI',
    description:
      'Replace spreadsheets, QuickBooks and paper with one AI-powered ERP. Inventory, purchasing, production planning and finance for manufacturers and distributors.',
  },
} as const;

export default en;
