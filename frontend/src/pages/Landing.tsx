import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import {
  Droplets,
  Factory,
  Package,
  ShoppingCart,
  ClipboardCheck,
  Truck,
  Users,
  DollarSign,
  ShieldCheck,
  BarChart3,
  ArrowRight,
  Sparkles,
  Menu,
  X,
  Check,
  Wrench,
  TrendingUp,
  Brain,
  Gauge,
  Building2,
  ListChecks,
  FileSpreadsheet,
  UserPlus,
  Minus,
  Zap,
  Link2,
  Boxes,
  PackageCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const IMG = {
  conveyor:
    "https://images.unsplash.com/photo-1780145180040-0beda1df60e6?q=80&w=1800&auto=format&fit=crop",
  factory:
    "https://images.unsplash.com/photo-1496247749665-49cf5b1022e9?q=80&w=1800&auto=format&fit=crop",
  workers:
    "https://images.unsplash.com/photo-1586528116022-aeda1613c63d?q=80&w=1400&auto=format&fit=crop",
  team:
    "https://images.unsplash.com/photo-1705579610984-910ad33fe2db?q=80&w=1400&auto=format&fit=crop",
};

const ABOUT_STATS = [
  { value: "14", suffix: "+", label: "Operational Modules" },
  { value: "6", suffix: "", label: "Role-Based Access Levels" },
];

const CATEGORY_CARDS = [
  {
    icon: Factory,
    title: "Operations",
    gradient: "from-violet-50 to-indigo-50",
    desc: "Batch scheduling, quality holds, inventory, procurement, maintenance, and demand forecasting — six systems that run the floor every day.",
  },
  {
    icon: Truck,
    title: "Commerce",
    gradient: "from-sky-50 to-blue-50",
    desc: "Sales and logistics stay wired to real stock, so orders never outrun what's actually on the shelf.",
  },
  {
    icon: Brain,
    title: "Intelligence",
    gradient: "from-rose-50 to-orange-50",
    desc: "Digital Twin, AI Automation, and your AI specialist team turn production data into decisions.",
  },
  {
    icon: ShieldCheck,
    title: "Administration",
    gradient: "from-emerald-50 to-teal-50",
    desc: "Workforce, finance, and a full audit trail keep the business side as visible as the plant floor.",
  },
];

const MODULE_GROUPS = [
  {
    label: "Operations",
    icon: Factory,
    desc: "Batches, quality, inventory, procurement, maintenance, and forecasting.",
    items: [
      {
        icon: Factory,
        title: "Production",
        badge: "Live",
        desc: "Batch scheduling, work orders, and line performance tracked against OEE — the console you saw above, for real.",
        size: "lg",
      },
      {
        icon: ClipboardCheck,
        title: "Quality Control",
        desc: "Run carbonation, Brix, and pH tests, and hold non-conforming batches before they ship.",
      },
      {
        icon: Package,
        title: "Inventory",
        desc: "Stock management and warehouse allocation across raw materials and finished goods.",
      },
      {
        icon: ShoppingCart,
        title: "Procurement",
        desc: "Purchase orders, supplier management, and price catalogs from a single screen.",
      },
      {
        icon: Wrench,
        title: "Maintenance",
        desc: "Equipment health, service schedules, and work orders before a line goes down.",
      },
      {
        icon: TrendingUp,
        title: "Demand Projection",
        desc: "AI-driven forecasting that turns real production data into a production plan — no more guessing next month's run.",
        size: "xl",
      },
    ],
  },
  {
    label: "Commerce",
    icon: Truck,
    desc: "Sales and logistics, wired to the same real stock counts.",
    items: [
      {
        icon: BarChart3,
        title: "Sales",
        desc: "Orders, customers, and revenue tracking against real stock on hand.",
      },
      {
        icon: Truck,
        title: "Logistics",
        desc: "Fleet coordination and delivery routing from the warehouse to the customer.",
      },
    ],
  },
  {
    label: "Intelligence",
    icon: Brain,
    desc: "Digital Twin, AI Automation, and your AI specialist team.",
    items: [
      {
        icon: Sparkles,
        title: "AI Team",
        badge: "Premium AI",
        desc: "Eight AI specialists working across every department — ask them anything, any time.",
        size: "lg",
      },
      {
        icon: Gauge,
        title: "Digital Twin",
        desc: "The whole factory on one screen — revenue, batches, and machine health, live.",
      },
      {
        icon: Brain,
        title: "AI Automation",
        badge: "Premium AI",
        desc: "Intelligent automation and predictive analytics across the plant floor — acting on the same data your team sees.",
        size: "xl",
      },
    ],
  },
  {
    label: "Administration",
    icon: ShieldCheck,
    desc: "Workforce, finance, and a full audit trail.",
    items: [
      {
        icon: Users,
        title: "Workforce",
        desc: "Shift scheduling, performance tracking, and an employee self-service portal.",
      },
      {
        icon: DollarSign,
        title: "Finance",
        desc: "Budget, expenditure, P&L, and procurement spend by department.",
      },
      {
        icon: ShieldCheck,
        title: "Audit Logs",
        desc: "Full history of system operations and user actions — who changed what, and when.",
      },
    ],
  },
];

const WHY_US = [
  {
    icon: Droplets,
    title: "Deep, not generic",
    desc: "Carbonation, Brix, and pH aren't bolted on for beverage plants — they're first-class fields. That same purpose-built depth is what Wave-ERP brings to manufacturing operations across industries.",
  },
  {
    icon: Zap,
    title: "Live, not lagging",
    desc: "Every screen reads from the same data the floor just produced — not a spreadsheet someone updates at the end of the day.",
  },
  {
    icon: Link2,
    title: "Connects to QuickBooks",
    desc: "Pull items, customers, and vendors straight from QuickBooks, then keep sales and procurement synced as you go.",
  },
  {
    icon: ShieldCheck,
    title: "Access that matches your org chart",
    desc: "Six role levels mean the floor supervisor and the finance lead open the same system to two different, focused views.",
  },
];

const INDUSTRIES = [
  {
    icon: Factory,
    tab: "Manufacturing",
    title: "Run every mode of production from one system.",
    desc: "Batch, make-to-order, or continuous production — Wave-ERP keeps the schedule, the shop floor, and the quality record in sync automatically.",
    bullets: [
      "Batch scheduling with live line performance tracking",
      "Quality holds before a batch reaches inventory",
      "Equipment health and maintenance schedules in the same system",
      "Recipes tied to real stock on hand, not a spreadsheet",
    ],
    badges: ["Batch", "Make-to-order", "Continuous"],
    stat: "84.7%",
    statLabel: "OEE tracked live — the same console you saw above",
  },
  {
    icon: Droplets,
    tab: "Food & Beverage",
    title: "The deepest support for beverage and liquid production.",
    desc: "Carbonation, Brix, and pH aren't an afterthought — they're first-class fields, because this is the vertical Wave-ERP was built around first.",
    bullets: [
      "Carbonation, Brix, and pH tracked as first-class quality fields",
      "Every batch held automatically until it clears quality",
      "Recipes and packaging tracked per SKU — bottles, cans, cases",
      "Demand forecasting built on real production and sales data",
    ],
    badges: ["Carbonation", "Brix", "pH"],
    stat: "3",
    statLabel: "Quality checks run before a batch ships",
  },
  {
    icon: Truck,
    tab: "Distribution & Logistics",
    title: "Move stock without losing track of it.",
    desc: "Warehouses, routes, and purchase orders stay wired to the same real-time stock counts your production team sees.",
    bullets: [
      "Stock counts shared live across every warehouse",
      "Delivery routes planned and tracked to the customer",
      "Purchase orders and supplier catalogs in one screen",
      "Sales and fulfillment draw from real stock, not guesswork",
    ],
    badges: ["Warehousing", "Routing", "Fulfillment"],
    stat: "Live",
    statLabel: "Stock counts update the instant something moves",
  },
  {
    icon: Package,
    tab: "Consumer Goods",
    title: "From raw material to shipped case, tracked the whole way.",
    desc: "Production, inventory, and sales stay on the same page — literally — so a forecast turns into a schedule without a re-entry step.",
    bullets: [
      "Production scheduled against real demand forecasts",
      "Every SKU tracked from raw material to shipped case",
      "Quality holds before a batch reaches the shelf",
      "Finance sees spend and margin without a separate report",
    ],
    badges: ["SKU Tracking", "Forecasting", "Recipes"],
    stat: "AI",
    statLabel: "Demand forecasting driven by real production data",
  },
  {
    icon: Building2,
    tab: "Multi-Site Operations",
    title: "One system, every plant, every role.",
    desc: "Role-based access and a full audit trail mean a multi-plant company runs on one shared source of truth — not six spreadsheets and a prayer.",
    bullets: [
      "Role-based access for every team, from the floor to finance",
      "A full audit trail of who changed what, and when",
      "One shared source of truth across plants and warehouses",
      "Admin, production, quality, store, sales, and finance — each their own view",
    ],
    badges: ["RBAC", "Audit Trail", "Multi-Plant"],
    stat: "6",
    statLabel: "Role-based access levels, from floor to finance",
  },
];

const COMPARISON = [
  {
    label: "Production & batch data",
    old: "Updated by hand, hours behind the line",
    good: "Live from the floor the moment a batch moves",
  },
  {
    label: "Quality holds",
    old: "Tracked in a separate file — easy to miss",
    good: "Blocks a batch automatically until it's cleared",
  },
  {
    label: "Stock levels",
    old: "A different number in every spreadsheet",
    good: "One number, updated the instant stock changes",
  },
  {
    label: "Access control",
    old: "Everyone sees everything, or nothing",
    good: "Role-based — each team opens its own view",
  },
  {
    label: "Change history",
    old: "No record of who changed what, or when",
    good: "Every action logged in a full audit trail",
  },
  {
    label: "Demand planning",
    old: "Guesswork and gut feel",
    good: "AI-driven forecasting from real production data",
  },
  {
    label: "Reporting",
    old: "Rebuilt by hand every week",
    good: "Live dashboards that are always current",
  },
];

const STATS = [
  { value: "14", label: "Operational modules" },
  { value: "6", label: "Role-based access levels" },
  { value: "4", label: "Plan tiers" },
  { value: "1", label: "Shared source of truth" },
];

const PLANS = [
  { id: "starter", name: "Starter", desc: "For a single line getting off spreadsheets." },
  { id: "standard", name: "Standard", desc: "For a growing plant with more than one team." },
  { id: "professional", name: "Professional", desc: "For multi-line operations that need headroom." },
  { id: "premium_ai", name: "Premium AI", desc: "Everything, plus AI Automation and your AI team.", highlight: true },
];

const PLAN_ROWS = [
  { label: "Full 14-module operations suite", included: [true, true, true, true] },
  { label: "Role-based access for your whole team", included: [true, true, true, true] },
  { label: "Spreadsheet data import at setup", included: [true, true, true, true] },
  { label: "AI Automation engine", included: [false, false, false, true] },
  { label: "AI specialist team (8 agents)", included: [false, false, false, true] },
];

const STEPS = [
  {
    icon: Building2,
    title: "Register your company",
    desc: "Create your account and company profile in a couple of minutes.",
  },
  {
    icon: ListChecks,
    title: "Choose your plan",
    desc: "Pick the tier that fits your plant today — Starter through Premium AI.",
  },
  {
    icon: FileSpreadsheet,
    title: "Import your data",
    desc: "Download the Excel template, fill in items, vendors, customers, recipes, and lines, then upload it. Optional.",
  },
  {
    icon: UserPlus,
    title: "Invite your team",
    desc: "Add each person by role — production, quality, store, sales, finance — and they're in.",
  },
];

const FAQ = [
  {
    q: "Can we bring our existing spreadsheets?",
    a: "Yes. Download the Excel template, fill in your items, vendors, customers, recipes, and production lines, then upload it during setup — no manual re-entry.",
  },
  {
    q: "Who can see what?",
    a: "Access is role-based. Production, quality, store, sales, finance, and admin each open the system to their own view.",
  },
  {
    q: "Is there a record of who changed what?",
    a: "Yes. Audit Logs record the full history of system operations and user actions.",
  },
  {
    q: "What does Premium AI add?",
    a: "An AI Automation engine and an eight-specialist AI team on call across every department — on top of the full operations suite every plan includes.",
  },
  {
    q: "Can we try it before setting anything up?",
    a: "Yes. Use demo access from the sign-in page to explore the live product — no signup required.",
  },
  {
    q: "How do we grow into a bigger plan?",
    a: "Seats, warehouses, and production lines scale by plan. Register your company and choose the plan that fits — you can grow into a larger tier as your plant does.",
  },
];

const PIPELINE = [
  {
    n: "01",
    icon: Package,
    title: "Raw Materials",
    desc: "Sparkling water, concentrates, sweeteners, and packaging land in inventory the moment they arrive.",
  },
  {
    n: "02",
    icon: Factory,
    title: "Production",
    desc: "Batches are scheduled against open lines and tracked live against OEE targets.",
  },
  {
    n: "03",
    icon: ClipboardCheck,
    title: "Quality Hold",
    desc: "Every batch is tested for carbonation, Brix, and pH before it's cleared to move.",
  },
  {
    n: "04",
    icon: Boxes,
    title: "Inventory",
    desc: "Cleared batches post to finished-goods stock with counts everyone can see.",
  },
  {
    n: "05",
    icon: Truck,
    title: "Logistics",
    desc: "Shipments are planned and tracked from the warehouse floor to the delivery dock.",
  },
  {
    n: "06",
    icon: PackageCheck,
    title: "Sales & Fulfillment",
    desc: "Orders draw from real stock on hand — not a spreadsheet from yesterday.",
  },
];

const ROLES = [
  { icon: ShieldCheck, title: "Admin", desc: "Full plant oversight, users, and audit history." },
  { icon: Factory, title: "Production", desc: "Batches, lines, maintenance, and demand projection." },
  { icon: ClipboardCheck, title: "Quality", desc: "Test results, holds, and compliance records." },
  { icon: Package, title: "Store", desc: "Inventory counts and procurement orders." },
  { icon: BarChart3, title: "Sales", desc: "Orders, logistics, and customer fulfillment." },
  { icon: DollarSign, title: "Finance", desc: "Spend, margins, and department budgets." },
];

const TICKER = [
  "14 OPERATIONAL MODULES",
  "6 ROLE-BASED ACCESS LEVELS",
  "REAL-TIME PRODUCTION SYNC",
  "AI-POWERED DEMAND FORECASTING",
  "RAW MATERIAL → SHIPPED CASE",
];

function AnimatedStat({ value, reduceMotion }: { value: string; reduceMotion: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const target = parseInt(value, 10);
  const [display, setDisplay] = useState(reduceMotion ? target : 0);

  useEffect(() => {
    if (!isInView || reduceMotion) return;
    let frame: number;
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isInView, reduceMotion, target]);

  return (
    <p ref={ref} className="font-mono text-4xl font-bold tabular-nums text-white sm:text-5xl">
      {display}
    </p>
  );
}

function LiveClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="tabular-nums">
      {time.toLocaleTimeString("en-US", { hour12: false })}
    </span>
  );
}

function LineConsole({ reduceMotion }: { reduceMotion: boolean }) {
  const [live, setLive] = useState(reduceMotion);
  const [units, setUnits] = useState(84213);

  useEffect(() => {
    if (reduceMotion) return;
    const id = requestAnimationFrame(() => setLive(true));
    return () => cancelAnimationFrame(id);
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => {
      setUnits((u) => u + Math.floor(Math.random() * 3) + 1);
    }, 2200);
    return () => clearInterval(id);
  }, [reduceMotion]);

  const oee = 84.7;
  const r = 46;
  const circ = 2 * Math.PI * r;
  const offset = circ - ((live ? oee : 0) / 100) * circ;

  const subGauges = [
    { label: "Availability", value: 92, color: "#2dd4a7" },
    { label: "Performance", value: 95, color: "#5aa9ff" },
    { label: "Quality", value: 97, color: "#facc15" },
  ];

  const fills = [
    { label: "Fizz Classic", value: 92 },
    { label: "Diet Fizz", value: 78 },
    { label: "Ginger Fizz", value: 65 },
  ];

  return (
    <div className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-glow backdrop-blur-sm sm:p-7">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="font-mono text-[11px] font-medium tracking-widest text-emerald-300">
            LIVE · PLANT FLOOR
          </span>
        </div>
        <span className="font-mono text-[11px] text-white/40">
          <LiveClock />
        </span>
      </div>

      <div className="flex flex-col items-center gap-4 border-b border-white/10 py-6">
        <div className="relative h-32 w-32">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 104 104">
            <circle cx="52" cy="52" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
            <circle
              cx="52"
              cy="52"
              r={r}
              fill="none"
              stroke="#2dd4a7"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 1.1s ease-out" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-2xl font-semibold tabular-nums text-white">{oee}</span>
            <span className="text-[10px] text-white/40">OEE %</span>
          </div>
        </div>

        <div className="grid w-full grid-cols-3 gap-3 pt-1">
          {subGauges.map((g) => (
            <div key={g.label} className="flex flex-col items-center gap-1">
              <span className="font-mono text-sm font-semibold tabular-nums text-white">
                {live ? g.value : 0}%
              </span>
              <span className="text-center text-[9px] leading-tight text-white/40">{g.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 border-b border-white/10 py-5">
        <p className="font-mono text-[10px] tracking-widest text-white/40">TANK / LINE FILL</p>
        {fills.map((f, i) => (
          <div key={f.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/70">{f.label}</span>
              <span className="font-mono tabular-nums text-white/50">{live ? f.value : 0}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400"
                style={{
                  width: `${live ? f.value : 0}%`,
                  transition: `width 1s ease-out ${i * 0.15}s`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-end justify-between pt-5">
        <div>
          <p className="font-mono text-[10px] tracking-widest text-white/40">UNITS FILLED TODAY</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-white">
            {units.toLocaleString("en-US")}
          </p>
        </div>
        <div className="flex gap-1.5">
          {["Brix 11.2°", "pH 3.2", "CO₂ 4.1 vol"].map((r) => (
            <span
              key={r}
              className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 font-mono text-[10px] text-emerald-300"
            >
              {r}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { loginAsDemo } = useAuth();
  const reduceMotion = !!useReducedMotion();
  const [navOpen, setNavOpen] = useState(false);
  const [activeIndustry, setActiveIndustry] = useState(0);
  const industry = INDUSTRIES[activeIndustry];
  const [activePlatformGroup, setActivePlatformGroup] = useState(0);
  const platformGroup = MODULE_GROUPS[activePlatformGroup];

  const fadeUp = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: "-80px" },
        transition: { duration: 0.5, ease: "easeOut" as const },
      };

  const scaleIn = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, scale: 0.94 },
        whileInView: { opacity: 1, scale: 1 },
        viewport: { once: true, margin: "-80px" },
        transition: { type: "spring" as const, stiffness: 140, damping: 18 },
      };

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <style>{`
        @keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .marquee-track { animation: marquee 28s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .marquee-track { animation: none; flex-wrap: wrap; }
        }
      `}</style>

      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Droplets className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="font-outfit text-base font-bold tracking-tight">Wave-ERP</span>
          </div>

          <nav className="hidden items-center gap-6 lg:flex xl:gap-8">
            <a href="#platform" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Platform</a>
            <a href="#industries" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Industries</a>
            <a href="#why-us" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Why us</a>
            <a href="#pipeline" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">How it works</a>
            <a href="#plans" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Plans</a>
            <a href="#faq" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">FAQ</a>
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/register-company">
                Get started <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          <button
            onClick={() => setNavOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-md text-foreground lg:hidden"
            aria-label={navOpen ? "Close menu" : "Open menu"}
          >
            {navOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {navOpen && (
          <div className="border-t border-border bg-background px-5 py-4 lg:hidden">
            <div className="flex flex-col gap-4">
              <a href="#platform" onClick={() => setNavOpen(false)} className="text-sm font-medium">Platform</a>
              <a href="#industries" onClick={() => setNavOpen(false)} className="text-sm font-medium">Industries</a>
              <a href="#why-us" onClick={() => setNavOpen(false)} className="text-sm font-medium">Why us</a>
              <a href="#pipeline" onClick={() => setNavOpen(false)} className="text-sm font-medium">How it works</a>
              <a href="#roles" onClick={() => setNavOpen(false)} className="text-sm font-medium">For every role</a>
              <a href="#plans" onClick={() => setNavOpen(false)} className="text-sm font-medium">Plans</a>
              <a href="#faq" onClick={() => setNavOpen(false)} className="text-sm font-medium">FAQ</a>
              <div className="mt-2 flex flex-col gap-2">
                <Button variant="outline" asChild>
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link to="/register-company">Get started</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0a1412] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 15% 20%, #2dd4a7 0%, transparent 45%), radial-gradient(circle at 85% 75%, #006b5d 0%, transparent 50%)",
          }}
        />
        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-32">
          <motion.div
            initial={reduceMotion ? undefined : { opacity: 0, y: 16 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" as const }}
          >
            <p className="font-mono text-xs font-medium tracking-widest text-emerald-300">
              OPERATIONS PLATFORM · FOR EVERY MANUFACTURING INDUSTRY
            </p>
            <h1 className="mt-5 font-outfit text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Production, quality, and inventory —{" "}
              <span className="text-emerald-300">synced to the second.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/60 sm:text-xl">
              Wave-ERP is the ERP and MES for manufacturing plants of every kind. Schedule batches,
              hold bad quality before it ships, and see every SKU's stock level without leaving the
              screen — with deep, purpose-built support for beverage and liquid production.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild>
                <Link to="/register-company">
                  Register your company <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                asChild
              >
                <Link to="/login">Sign in</Link>
              </Button>
            </div>
            <button
              onClick={loginAsDemo}
              className="mt-4 block cursor-pointer text-sm text-white/50 underline-offset-4 transition-colors hover:text-emerald-300 hover:underline"
            >
              Or skip the form — explore instantly with demo access
            </button>

            <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/10 pt-6 font-mono text-[11px] tracking-wide text-white/35">
              {["PRODUCTION", "QUALITY", "INVENTORY", "LOGISTICS", "WORKFORCE", "FINANCE"].map((m, i) => (
                <span key={m} className="flex items-center gap-3">
                  {i > 0 && <span className="text-white/15">·</span>}
                  {m}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={reduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
            animate={reduceMotion ? undefined : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" as const, delay: 0.15 }}
          >
            <LineConsole reduceMotion={reduceMotion} />
          </motion.div>
        </div>

        {/* Ticker */}
        <div className="relative border-t border-white/10 bg-[#08110f] py-3.5">
          <div className="flex overflow-hidden">
            <div className="marquee-track flex shrink-0 items-center gap-10 whitespace-nowrap pr-10">
              {[...TICKER, ...TICKER].map((t, i) => (
                <span key={i} className="flex items-center gap-10 font-mono text-[11px] tracking-widest text-white/35">
                  {t}
                  <span className="text-emerald-400/40">◆</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="relative border-t border-white/10 bg-[#08110f]">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-5 py-10 sm:px-8 lg:grid-cols-4 lg:divide-x lg:divide-white/10">
            {STATS.map((s) => (
              <div key={s.label} className="text-center lg:px-6">
                <AnimatedStat value={s.value} reduceMotion={reduceMotion} />
                <p className="mt-2 text-sm text-white/45">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
          <motion.div {...fadeUp}>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-4 py-1.5 text-xs font-bold tracking-widest text-primary">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
              ABOUT WAVE-ERP
            </span>
            <h2 className="mt-5 font-outfit text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
              The all-in-one system for running your plant floor.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
              Wave-ERP is an all-in-one operations platform for manufacturing businesses of every
              kind — with deep, purpose-built support for beverage and liquid production. It gives
              your team one place to run production, quality, inventory, procurement, logistics,
              workforce, and finance — instead of stitching it together from spreadsheets and side
              tools.
            </p>
            <div className="mt-10 flex items-center gap-10">
              {ABOUT_STATS.map((s) => (
                <div key={s.label}>
                  <p className="font-outfit text-4xl font-bold text-foreground">
                    {s.value}
                    <span className="text-primary">{s.suffix}</span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div {...scaleIn} className="overflow-hidden rounded-2xl shadow-xl">
            <img
              src={IMG.team}
              alt="A team reviewing production data together on a laptop"
              width={1400}
              height={1050}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
          </motion.div>
        </div>
      </section>

      {/* Industries */}
      <section id="industries" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <motion.div {...fadeUp} className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-widest text-primary">BUILT FOR YOUR INDUSTRY</p>
          <h2 className="mt-3 font-outfit text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            One platform, shaped around how your industry actually runs.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Wave-ERP is built to run manufacturing and production businesses of every kind —
            the same real modules, framed around how each industry actually works.
          </p>
        </motion.div>

        <div className="mt-10 flex gap-2 overflow-x-auto border-b border-border sm:gap-6">
          {INDUSTRIES.map((ind, i) => {
            const active = i === activeIndustry;
            return (
              <button
                key={ind.tab}
                type="button"
                onClick={() => setActiveIndustry(i)}
                className={cn(
                  "flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-4 text-sm font-semibold transition-colors sm:text-base",
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <ind.icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.25} />
                {ind.tab}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={industry.tab}
            initial={reduceMotion ? undefined : { opacity: 0, y: 10 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" as const }}
            className="mt-12 grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16"
          >
            <div>
              <h3 className="text-2xl font-bold text-foreground sm:text-3xl">{industry.title}</h3>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">{industry.desc}</p>
              <ul className="mt-6 divide-y divide-border border-t border-border">
                {industry.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 py-3.5 text-sm text-foreground sm:text-base">
                    <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2.5} />
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-[#0a1412] p-8">
              <div className="flex flex-wrap gap-2">
                {industry.badges.map((b) => (
                  <span
                    key={b}
                    className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80"
                  >
                    {b}
                  </span>
                ))}
              </div>
              <p className="mt-16 font-outfit text-5xl font-bold text-emerald-300 sm:text-6xl">
                {industry.stat}
              </p>
              <p className="mt-3 text-sm text-white/50">{industry.statLabel}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Core modules overview */}
      <section className="bg-muted/30 py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div {...fadeUp} className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-white px-4 py-1.5 text-xs font-bold tracking-widest text-primary">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
              CORE MODULES
            </span>
            <h2 className="mx-auto mt-5 font-outfit text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Four pillars that run the business.
            </h2>
          </motion.div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_CARDS.map((c, i) => (
              <motion.div
                key={c.title}
                {...scaleIn}
                transition={{ ...scaleIn.transition, delay: reduceMotion ? 0 : i * 0.08 }}
                className={cn(
                  "rounded-2xl border border-border/60 bg-gradient-to-br p-7 text-center transition-transform duration-300 hover:-translate-y-1",
                  c.gradient
                )}
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-primary/20">
                  <c.icon className="h-7 w-7" strokeWidth={2.25} />
                </div>
                <h3 className="mt-6 text-xl font-bold text-foreground">{c.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{c.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Capability grid */}
      <section id="platform" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <motion.div {...fadeUp} className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-widest text-primary">PLATFORM</p>
          <h2 className="mt-3 font-outfit text-4xl font-bold tracking-tight sm:text-5xl">
            Every station on the floor, one system.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Fourteen modules across operations, commerce, intelligence, and admin — all reading
            from the same data, so nothing gets stitched together by hand after the fact.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 lg:grid-cols-[300px_1fr] lg:gap-10">
          {/* Category rail */}
          <div className="flex gap-3 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {MODULE_GROUPS.map((group, i) => {
              const active = i === activePlatformGroup;
              return (
                <button
                  key={group.label}
                  type="button"
                  onClick={() => setActivePlatformGroup(i)}
                  className={cn(
                    "flex w-64 shrink-0 items-start gap-3.5 rounded-xl border px-4 py-4 text-left transition-all duration-200 lg:w-full",
                    active
                      ? "border-primary/25 bg-accent/50 shadow-sm"
                      : "border-transparent hover:bg-muted/60"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors",
                      active ? "bg-primary text-white" : "bg-accent text-primary"
                    )}
                  >
                    <group.icon className="h-5 w-5" strokeWidth={2.25} />
                  </div>
                  <div className="min-w-0">
                    <p className={cn("text-base font-bold", active ? "text-primary" : "text-foreground")}>
                      {group.label}
                      <span className="ml-1.5 font-mono text-xs font-normal text-muted-foreground">
                        {group.items.length}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{group.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active category grid */}
          <AnimatePresence mode="wait">
            <motion.div
              key={platformGroup.label}
              initial={reduceMotion ? undefined : { opacity: 0, y: 8 }}
              animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: "easeOut" as const }}
              className={cn(
                "grid content-start gap-4",
                platformGroup.items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"
              )}
            >
              {platformGroup.items.map((m, i) => {
                const isLg = m.size === "lg" || platformGroup.items.length === 2;
                const isXl = m.size === "xl";
                const spotlight = isLg || isXl;
                const badgeEl = m.badge && (
                  <span
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold",
                      m.badge === "Premium AI"
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                    )}
                  >
                    {m.badge}
                  </span>
                );
                const iconBlock = (big: boolean) => (
                  <div
                    className={cn(
                      "flex shrink-0 items-center justify-center rounded-xl transition-colors",
                      spotlight
                        ? "bg-primary text-white"
                        : "bg-accent text-primary group-hover:bg-primary group-hover:text-white",
                      big ? "h-14 w-14 lg:h-16 lg:w-16" : "h-11 w-11"
                    )}
                  >
                    <m.icon className={big ? "h-7 w-7 lg:h-8 lg:w-8" : "h-5.5 w-5.5"} strokeWidth={spotlight ? 2.25 : 2} />
                  </div>
                );

                return (
                  <motion.div
                    key={m.title}
                    initial={reduceMotion ? undefined : { opacity: 0, y: 10 }}
                    animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: "easeOut" as const, delay: reduceMotion ? 0 : i * 0.05 }}
                    className={cn(
                      "group rounded-2xl border border-border bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl dark:bg-card",
                      isLg && "lg:col-span-2",
                      isXl && "lg:col-span-3 lg:flex lg:items-center lg:gap-6"
                    )}
                  >
                    {isXl ? (
                      <>
                        {iconBlock(true)}
                        <div className="mt-4 flex-1 lg:mt-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="text-xl font-bold text-foreground">{m.title}</h3>
                            {badgeEl}
                          </div>
                          <p className="mt-1.5 text-base leading-relaxed text-muted-foreground">{m.desc}</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-3">
                          {iconBlock(isLg)}
                          {badgeEl}
                        </div>
                        <h3 className={cn("mt-4 font-bold text-foreground", isLg ? "text-xl" : "text-base")}>
                          {m.title}
                        </h3>
                        <p className={cn("mt-2 leading-relaxed text-muted-foreground", isLg ? "text-base" : "text-sm")}>
                          {m.desc}
                        </p>
                      </>
                    )}
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.div {...fadeUp} className="mt-10 flex items-center gap-3 rounded-xl border border-dashed border-border px-6 py-5 text-base text-muted-foreground">
          <Sparkles className="h-5 w-5 shrink-0 text-primary" />
          Every plan includes the full operations suite above. Premium AI additionally unlocks AI
          Automation and your AI specialist team.
        </motion.div>
      </section>

      {/* Why Wave-ERP */}
      <section id="why-us" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <motion.div {...fadeUp} className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-widest text-primary">WHY US</p>
          <h2 className="mt-3 font-outfit text-4xl font-bold tracking-tight sm:text-5xl">
            Why industries choose Wave-ERP.
          </h2>
        </motion.div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_US.map((w, i) => (
            <motion.div
              key={w.title}
              {...scaleIn}
              transition={{ ...scaleIn.transition, delay: reduceMotion ? 0 : i * 0.08 }}
              className="group rounded-2xl border border-border bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl dark:bg-card"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-white transition-transform duration-300 group-hover:scale-110">
                <w.icon className="h-7 w-7" strokeWidth={2.25} />
              </div>
              <h3 className="mt-5 text-lg font-bold text-foreground">{w.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{w.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Comparison table */}
      <section className="bg-muted/40 py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <motion.div {...fadeUp} className="max-w-2xl">
            <p className="font-mono text-xs font-medium tracking-widest text-primary">WHY IT MATTERS</p>
            <h2 className="mt-3 font-outfit text-4xl font-bold tracking-tight sm:text-5xl">
              Compared to the way most plants run today.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              Spreadsheets and disconnected tools don't fail loudly — they fail quietly, one
              missed update at a time. Here's what changes.
            </p>
          </motion.div>

          <motion.div {...fadeUp} className="mt-10 -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[720px] border-separate border-spacing-0 overflow-hidden rounded-xl border border-border bg-white dark:bg-card">
              <caption className="sr-only">Comparison of spreadsheets versus Wave-ERP by capability</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-1/3 border-b border-border bg-muted/50 px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Capability
                  </th>
                  <th scope="col" className="w-1/3 border-b border-border bg-muted/50 px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Spreadsheets &amp; disconnected tools
                  </th>
                  <th scope="col" className="w-1/3 border-b border-l border-border bg-accent/40 px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-primary">
                    Wave-ERP
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row, i) => (
                  <tr key={row.label} className={i > 0 ? "border-t border-border" : undefined}>
                    <th scope="row" className="px-5 py-4 text-left text-base font-semibold text-foreground">
                      {row.label}
                    </th>
                    <td className="px-5 py-4 text-base text-muted-foreground">
                      <span className="flex items-start gap-2">
                        <X className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground/50" aria-hidden="true" />
                        {row.old}
                      </span>
                    </td>
                    <td className="border-l border-border bg-accent/20 px-5 py-4 text-base font-medium text-foreground">
                      <span className="flex items-start gap-2">
                        <Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={2.5} aria-hidden="true" />
                        {row.good}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
          <p className="mt-3 font-mono text-[11px] tracking-wide text-muted-foreground/70 sm:hidden">
            Swipe to see the full comparison →
          </p>
        </div>
      </section>

      {/* Pipeline */}
      <section id="pipeline" className="relative overflow-hidden bg-[#0a1412] py-24 text-white">
        <img
          src={IMG.conveyor}
          alt=""
          aria-hidden="true"
          width={1800}
          height={1200}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-[0.07]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a1412] via-[#0a1412]/97 to-[#0a1412]" />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div {...fadeUp} className="max-w-2xl">
            <p className="font-mono text-xs font-medium tracking-widest text-emerald-300">HOW IT WORKS</p>
            <h2 className="mt-3 font-outfit text-4xl font-bold tracking-tight sm:text-5xl">
              How Wave-ERP runs the floor.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-white/55">
              Every batch moves through the same six stages, raw material to shipped case — and
              Wave-ERP tracks it at each one.
            </p>
          </motion.div>

          {/* Desktop: horizontal connected timeline */}
          <div className="mt-20 hidden lg:flex">
            {PIPELINE.map((s, i) => (
              <div key={s.n} className="flex flex-1 flex-col items-center">
                <div className="flex w-full items-center">
                  <div className={cn("h-px flex-1", i === 0 ? "bg-transparent" : "overflow-hidden bg-white/10")}>
                    {i !== 0 && (
                      <motion.div
                        initial={reduceMotion ? undefined : { scaleX: 0 }}
                        whileInView={reduceMotion ? undefined : { scaleX: 1 }}
                        viewport={{ once: true, margin: "-80px" }}
                        transition={{ duration: 0.5, ease: "easeOut" as const, delay: reduceMotion ? 0 : i * 0.1 }}
                        className="h-full w-full origin-left bg-emerald-400/50"
                      />
                    )}
                  </div>
                  <div className="z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-white ring-[6px] ring-[#0a1412]">
                    <s.icon className="h-6 w-6" strokeWidth={2.25} />
                  </div>
                  <div
                    className={cn(
                      "h-px flex-1",
                      i === PIPELINE.length - 1 ? "bg-transparent" : "overflow-hidden bg-white/10"
                    )}
                  >
                    {i !== PIPELINE.length - 1 && (
                      <motion.div
                        initial={reduceMotion ? undefined : { scaleX: 0 }}
                        whileInView={reduceMotion ? undefined : { scaleX: 1 }}
                        viewport={{ once: true, margin: "-80px" }}
                        transition={{ duration: 0.5, ease: "easeOut" as const, delay: reduceMotion ? 0 : i * 0.1 + 0.05 }}
                        className="h-full w-full origin-left bg-emerald-400/50"
                      />
                    )}
                  </div>
                </div>
                <motion.div
                  {...fadeUp}
                  transition={{ duration: 0.4, ease: "easeOut" as const, delay: reduceMotion ? 0 : i * 0.1 }}
                  className="mt-5 px-3 text-center"
                >
                  <span className="font-mono text-xs text-emerald-400">{s.n}</span>
                  <h3 className="mt-1 text-sm font-bold text-white">{s.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/50">{s.desc}</p>
                </motion.div>
              </div>
            ))}
          </div>

          {/* Mobile / tablet: vertical timeline */}
          <div className="relative mt-14 lg:hidden">
            <div className="absolute bottom-0 left-6 top-6 w-px bg-white/10" aria-hidden="true" />
            <div className="space-y-9">
              {PIPELINE.map((s, i) => (
                <motion.div
                  key={s.n}
                  {...fadeUp}
                  transition={{ duration: 0.4, ease: "easeOut" as const, delay: reduceMotion ? 0 : i * 0.08 }}
                  className="relative flex gap-5"
                >
                  <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                    <s.icon className="h-5 w-5" strokeWidth={2.25} />
                  </div>
                  <div className="pt-1.5">
                    <span className="font-mono text-xs text-emerald-400">{s.n}</span>
                    <h3 className="mt-1 text-base font-bold text-white">{s.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/50">{s.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
          <motion.div {...fadeUp} className="order-2 lg:order-1">
            <img
              src={IMG.workers}
              alt="Warehouse staff walking through a distribution aisle"
              width={1400}
              height={933}
              loading="lazy"
              className="aspect-[4/3] w-full rounded-2xl object-cover"
            />
          </motion.div>

          <div className="order-1 lg:order-2">
            <motion.div {...fadeUp}>
              <p className="font-mono text-xs font-medium tracking-widest text-primary">ACCESS</p>
              <h2 className="mt-3 font-outfit text-4xl font-bold tracking-tight sm:text-5xl">
                Everyone sees exactly what their job needs.
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                Wave-ERP grants access by role, so the floor supervisor and the finance lead open
                the same system to two different screens.
              </p>
            </motion.div>

            <div className="mt-8 grid grid-cols-2 gap-3">
              {ROLES.map((r, i) => (
                <motion.div
                  key={r.title}
                  {...fadeUp}
                  transition={{ duration: 0.4, ease: "easeOut" as const, delay: reduceMotion ? 0 : i * 0.05 }}
                  className="group rounded-xl border border-border bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg dark:bg-card"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white">
                    <r.icon className="h-5 w-5" strokeWidth={2.25} />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-foreground">{r.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{r.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Plans */}
      <section id="plans" className="bg-muted/40 py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div {...fadeUp} className="max-w-2xl">
            <p className="font-mono text-xs font-medium tracking-widest text-primary">PLANS</p>
            <h2 className="mt-3 font-outfit text-4xl font-bold tracking-tight sm:text-5xl">
              Plans that scale with your plant.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              Every plan includes the full operations suite. Seats, warehouses, and production
              lines scale by tier — exact limits are shown when you set up your company.
            </p>
          </motion.div>

          <motion.div {...fadeUp} className="mt-10 -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[760px] border-separate border-spacing-0 overflow-hidden rounded-xl border border-border bg-white dark:bg-card">
              <caption className="sr-only">Feature comparison across Wave-ERP plan tiers</caption>
              <thead>
                <tr>
                  <th scope="col" className="border-b border-border bg-muted/50 px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    &nbsp;
                  </th>
                  {PLANS.map((p) => (
                    <th
                      key={p.id}
                      scope="col"
                      className={cn(
                        "border-b border-l border-border px-5 py-4 text-left",
                        p.highlight ? "bg-accent/40" : "bg-muted/50"
                      )}
                    >
                      <span className={cn("flex items-center gap-1.5 text-base font-bold", p.highlight ? "text-primary" : "text-foreground")}>
                        {p.name}
                        {p.highlight && <Sparkles className="h-4 w-4" strokeWidth={2.25} />}
                      </span>
                      <span className="mt-1 block text-xs font-normal normal-case tracking-normal text-muted-foreground">
                        {p.desc}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PLAN_ROWS.map((row, i) => (
                  <tr key={row.label} className={i > 0 ? "border-t border-border" : undefined}>
                    <th scope="row" className="px-5 py-4 text-left text-base font-medium text-foreground">
                      {row.label}
                    </th>
                    {row.included.map((yes, ci) => (
                      <td
                        key={ci}
                        className={cn(
                          "border-l border-border px-5 py-4",
                          PLANS[ci].highlight && "bg-accent/20"
                        )}
                      >
                        {yes ? (
                          <Check className="h-5 w-5 text-primary" strokeWidth={2.5} aria-label="Included" />
                        ) : (
                          <Minus className="h-5 w-5 text-muted-foreground/40" aria-label="Not included" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
          <p className="mt-3 font-mono text-[11px] tracking-wide text-muted-foreground/70 sm:hidden">
            Swipe to compare all plans →
          </p>

          <motion.div {...fadeUp} className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link to="/register-company">
                Register your company <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Getting started */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <motion.div {...fadeUp} className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-widest text-primary">GETTING STARTED</p>
          <h2 className="mt-3 font-outfit text-4xl font-bold tracking-tight sm:text-5xl">
            From sign-up to live, in four steps.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            No migration project. No IT ticket. Your team registers, picks a plan, and starts
            working.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.title}
              {...fadeUp}
              transition={{ duration: 0.4, ease: "easeOut" as const, delay: reduceMotion ? 0 : i * 0.1 }}
              className="group relative"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-base font-bold text-primary">0{i + 1}</span>
                <div className="h-px flex-1 origin-left overflow-hidden bg-border">
                  <motion.div
                    initial={reduceMotion ? undefined : { scaleX: 0 }}
                    whileInView={reduceMotion ? undefined : { scaleX: 1 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.6, ease: "easeOut" as const, delay: reduceMotion ? 0 : 0.2 + i * 0.1 }}
                    className="h-full w-full origin-left bg-primary"
                  />
                </div>
              </div>
              <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white">
                <s.icon className="h-6 w-6" strokeWidth={2.25} />
              </div>
              <h3 className="mt-4 text-lg font-bold text-foreground">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-muted/40 py-24">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <motion.div {...fadeUp} className="text-center">
            <p className="font-mono text-xs font-medium tracking-widest text-primary">FAQ</p>
            <h2 className="mt-3 font-outfit text-4xl font-bold tracking-tight sm:text-5xl">
              Questions worth asking before you switch.
            </h2>
          </motion.div>

          <motion.div {...fadeUp} className="mt-10 rounded-xl border border-border bg-white px-6 dark:bg-card">
            <Accordion type="single" collapsible>
              {FAQ.map((item, i) => (
                <AccordionItem key={item.q} value={`item-${i}`}>
                  <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </section>

      {/* CTA band */}
      <section className="relative overflow-hidden bg-[#0a1412] py-24 text-white">
        <img
          src={IMG.factory}
          alt=""
          aria-hidden="true"
          width={1800}
          height={1200}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-[0.14]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a1412] via-[#0a1412]/95 to-[#0a1412]" />
        <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
          <motion.h2 {...fadeUp} className="font-outfit text-4xl font-bold tracking-tight sm:text-5xl">
            Give your plant floor one source of truth.
          </motion.h2>
          <motion.p {...fadeUp} className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/55">
            Set up your company and invite your team — production, quality, and inventory sync
            from day one.
          </motion.p>
          <motion.div {...fadeUp} className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link to="/register-company">
                Register your company <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white"
              asChild
            >
              <Link to="/login">Sign in</Link>
            </Button>
          </motion.div>
          <button
            onClick={loginAsDemo}
            className="mt-5 cursor-pointer text-sm text-white/50 underline-offset-4 transition-colors hover:text-emerald-300 hover:underline"
          >
            Explore instantly with demo access — no signup required
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
                  <Droplets className="h-4 w-4 text-white" />
                </div>
                <span className="font-outfit text-sm font-bold">Wave-ERP</span>
              </div>
              <p className="mt-3 max-w-[220px] text-xs leading-relaxed text-muted-foreground">
                Built for manufacturing industries everywhere — with deep roots in beverage and
                liquid production.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Platform</p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {["Production", "Quality Control", "Inventory", "Logistics", "Workforce"].map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Account</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/login" className="text-muted-foreground hover:text-foreground">Sign in</Link>
                </li>
                <li>
                  <Link to="/register-company" className="text-muted-foreground hover:text-foreground">Register your company</Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Legal</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li><a href="#" className="text-muted-foreground hover:text-foreground">Terms of Use</a></li>
                <li><a href="#" className="text-muted-foreground hover:text-foreground">Privacy Policy</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 border-t border-border pt-6 text-xs text-muted-foreground">
            © {new Date().getFullYear()} Wave-ERP. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
