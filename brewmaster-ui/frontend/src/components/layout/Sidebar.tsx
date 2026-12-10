import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Factory,
  Package,
  ShoppingCart,
  ClipboardCheck,
  Wrench,
  TrendingUp,
  Users,
  Brain,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ShieldCheck,
  Truck,
  ChevronDown,
  Droplets,
  DollarSign,
  BarChart3,
  Sparkles,
  Gauge,
  Mail,
  Ruler,
  GitBranch,
  ScanBarcode,
  BookOpen,
  Route,
  PackageCheck,
  LineChart,
  FileStack,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useAI } from "@/contexts/AIContext";

interface NavItem {
  title: string;
  icon: React.ElementType;
  path: string;
  badge?: string;
  roles?: string[];
  /** Only shown when the company is on the Premium AI plan */
  aiOnly?: boolean;
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    items: [
      { title: "Dashboard", icon: LayoutDashboard, path: "/" },
      { title: "Management", icon: LineChart, path: "/executive", roles: ["admin", "finance"] },
    ]
  },
  {
    label: "Operations",
    items: [
      { title: "Production", icon: Factory, path: "/production", badge: "Live", roles: ["admin", "production"] },
      { title: "Inventory", icon: Package, path: "/inventory", roles: ["admin", "store", "production"] },
      { title: "Procurement", icon: ShoppingCart, path: "/procurement", roles: ["admin", "store"] },
      { title: "Quality Control", icon: ClipboardCheck, path: "/quality", roles: ["admin", "quality"] },
      { title: "Traceability", icon: GitBranch, path: "/traceability", roles: ["admin", "quality", "store", "production"] },
      { title: "Factories", icon: Factory, path: "/factories", roles: ["admin", "sales", "store", "quality", "production", "finance"] },
      { title: "Instruments", icon: ScanBarcode, path: "/instruments", roles: ["admin", "sales", "store", "quality", "production", "finance"] },
      { title: "Intelligence", icon: Brain, path: "/intelligence", roles: ["admin", "sales", "store", "quality", "production", "finance"] },
      { title: "Serials & Returns", icon: ScanBarcode, path: "/serials", roles: ["admin", "sales", "store", "quality", "production", "finance"] },
      { title: "Order Trace", icon: Route, path: "/order-trace", roles: ["admin", "sales", "store", "production", "quality", "finance"] },
      { title: "Maintenance", icon: Wrench, path: "/maintenance", roles: ["admin", "production", "quality"] },
      { title: "Demand Projection", icon: TrendingUp, path: "/projection", roles: ["admin", "production", "quality"] },
    ]
  },
  {
    label: "Commerce",
    items: [
      { title: "Sales", icon: BarChart3, path: "/sales", roles: ["admin", "sales", "store", "production"] },
      { title: "Orders from Email", icon: Mail, path: "/orders-from-email", roles: ["admin", "sales", "store"] },
      { title: "Fulfilment", icon: PackageCheck, path: "/fulfilment", roles: ["admin", "sales", "store"] },
      { title: "Logistics", icon: Truck, path: "/logistics", roles: ["admin", "sales", "store", "quality"] },
    ]
  },
  {
    label: "Intelligence",
    items: [
      { title: "AI Reports", icon: FileStack, path: "/ai-reports" },
      { title: "AI Team", icon: Sparkles, path: "/ai-team", aiOnly: true },
      { title: "Digital Twin", icon: Gauge, path: "/digital-twin", badge: "Live", roles: ["admin", "finance", "production"] },
      { title: "AI Automation", icon: Brain, path: "/ai", roles: ["admin", "production"], aiOnly: true },
    ]
  },
  {
    label: "Administration",
    items: [
      { title: "HR & People", icon: Users, path: "/people" },
      { title: "Business Suite", icon: LineChart, path: "/business" },
      { title: "Workforce", icon: Users, path: "/workforce" },
      { title: "Unit Setup", icon: Ruler, path: "/unit-setup", roles: ["admin", "store", "production"] },
      { title: "Finance", icon: DollarSign, path: "/finance", roles: ["admin", "finance"] },
      { title: "Accounting", icon: BookOpen, path: "/accounting", roles: ["admin", "finance"] },
      { title: "Audit Logs", icon: ShieldCheck, path: "/audit-logs", roles: ["admin"] },
    ]
  }
];

// On the Premium AI plan the department links become the AI Team:
// clicking one navigates as usual AND arms the chatbot with that specialist.
const AI_NAV: Record<string, { title: string; agent?: string }> = {
  "/": { title: "AI Plant Manager", agent: "plant-manager" },
  "/production": { title: "AI Production Planner", agent: "production-planner" },
  "/inventory": { title: "AI Inventory", agent: "procurement" },
  "/procurement": { title: "AI Procurement", agent: "procurement" },
  "/quality": { title: "AI Quality", agent: "quality" },
  "/maintenance": { title: "AI Maintenance", agent: "maintenance" },
  "/projection": { title: "AI Demand Projection", agent: "production-planner" },
  "/sales": { title: "Orderbook", agent: "sales" },
  "/logistics": { title: "AI Logistics" },
  "/workforce": { title: "AI Workforce" },
  "/finance": { title: "AI Finance", agent: "finance" },
};

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function Sidebar({ collapsed, onToggleCollapsed }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const { subscription } = useSubscription();
  const { selectAgent } = useAI();
  const isAIPlan = subscription?.plan === "premium_ai";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col bg-[hsl(var(--sidebar-background))] border-r border-[hsl(var(--sidebar-border))] transition-all duration-200",
        collapsed ? "w-[68px]" : "w-[260px]"
      )}
    >
      {/* Brand */}
      <div className={cn(
        "flex h-16 items-center border-b border-[hsl(var(--sidebar-border))]",
        collapsed ? "justify-center px-3" : "justify-between px-5"
      )}>
        {!collapsed && (
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white shadow-lg shadow-black/10">
              <Droplets className="h-5 w-5 text-[hsl(var(--sidebar-background))]" />
            </div>
            <div className="min-w-0">
              <p className="text-base font-bold text-white leading-none truncate">VGT ERP AI</p>
              <p className="text-xs text-[hsl(var(--sidebar-foreground))] opacity-60 leading-none mt-0.5 truncate">AI-Powered ERP</p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white shadow-lg shadow-black/10">
            <Droplets className="h-5 w-5 text-[hsl(var(--sidebar-background))]" />
          </div>
        )}
        <button
          onClick={onToggleCollapsed}
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[hsl(var(--sidebar-foreground))] opacity-50 hover:opacity-100 hover:bg-[hsl(var(--sidebar-accent))] transition-all",
            collapsed && "hidden"
          )}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {collapsed && (
        <button
          onClick={onToggleCollapsed}
          className="flex h-9 items-center justify-center text-[hsl(var(--sidebar-foreground))] opacity-50 hover:opacity-100 hover:bg-[hsl(var(--sidebar-accent))] transition-all border-b border-[hsl(var(--sidebar-border))]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 scrollbar-hide">
        {navGroups.map((group, groupIdx) => {
          const visibleItems = group.items.filter(item => {
            if (item.roles && !(user && item.roles.includes(user.role))) return false;
            // AI-only entries stay visible for legacy tenants without a subscription
            if (item.aiOnly && subscription && !isAIPlan) return false;
            return true;
          });
          if (visibleItems.length === 0) return null;

          return (
            <div key={groupIdx} className="mb-2">
              {group.label && !collapsed && (
                <p className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-[hsl(var(--sidebar-foreground))] opacity-35">
                  {group.label}
                </p>
              )}
              {group.label && collapsed && (
                <div className="mx-3 my-2 border-t border-[hsl(var(--sidebar-border))]" />
              )}
              <ul className="space-y-1 px-2">
                {visibleItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  const ai = isAIPlan ? AI_NAV[item.path] : undefined;
                  const displayTitle = ai?.title ?? item.title;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        title={collapsed ? displayTitle : undefined}
                        onClick={() => {
                          if (ai?.agent) selectAgent(ai.agent, { openChat: false, announce: false });
                        }}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all group",
                          isActive
                            ? "bg-white text-[hsl(var(--sidebar-background))] shadow-md shadow-black/10"
                            : "text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--sidebar-accent))] hover:text-[hsl(var(--sidebar-accent-foreground))]",
                          collapsed && "justify-center px-2"
                        )}
                      >
                        <item.icon className={cn(
                          "h-4.5 w-4.5 shrink-0",
                          isActive ? "text-[hsl(var(--sidebar-background))]" : "opacity-70 group-hover:opacity-100"
                        )} />
                        {!collapsed && (
                          <span className="truncate flex-1 text-[0.875rem]">{displayTitle}</span>
                        )}
                        {!collapsed && item.badge && (
                          <span className="ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* User Profile & Logout */}
      <div className="border-t border-[hsl(var(--sidebar-border))] p-3 space-y-1">
        {!collapsed && user && (
          <div className="flex items-center gap-3 px-2 py-2.5 rounded-lg hover:bg-[hsl(var(--sidebar-accent))] transition-colors">
            <div className="h-8 w-8 shrink-0 rounded-lg bg-white flex items-center justify-center text-[hsl(var(--sidebar-background))] text-sm font-bold">
              {user.username.substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate leading-none">{user.username}</p>
              <p className="text-xs capitalize text-[hsl(var(--sidebar-foreground))] opacity-60 leading-none mt-0.5 truncate">{user.role}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          title={collapsed ? "Sign Out" : undefined}
          className={cn(
            "flex w-full items-center gap-2.5 rounded px-2 py-2 text-sm text-[hsl(var(--sidebar-foreground))] opacity-60 hover:opacity-100 hover:bg-red-500/10 hover:text-red-400 transition-all",
            collapsed && "justify-center"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="text-sm">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
