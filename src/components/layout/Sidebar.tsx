import { useState } from "react";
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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

interface NavItem {
  title: string;
  icon: React.ElementType;
  path: string;
  badge?: string;
  roles?: string[];
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    items: [
      { title: "Dashboard", icon: LayoutDashboard, path: "/" },
    ]
  },
  {
    label: "Operations",
    items: [
      { title: "Production", icon: Factory, path: "/production", badge: "Live", roles: ["admin", "production"] },
      { title: "Inventory", icon: Package, path: "/inventory", roles: ["admin", "store", "production"] },
      { title: "Procurement", icon: ShoppingCart, path: "/procurement", roles: ["admin", "store"] },
      { title: "Quality Control", icon: ClipboardCheck, path: "/quality", roles: ["admin", "quality"] },
      { title: "Maintenance", icon: Wrench, path: "/maintenance", roles: ["admin", "production", "quality"] },
      { title: "Demand Projection", icon: TrendingUp, path: "/projection", roles: ["admin", "production", "quality"] },
    ]
  },
  {
    label: "Commerce",
    items: [
      { title: "Logistics", icon: Truck, path: "/logistics" },
    ]
  },
  {
    label: "Intelligence",
    items: [
      { title: "AI Automation", icon: Brain, path: "/ai", roles: ["admin", "production"] },
    ]
  },
  {
    label: "Administration",
    items: [
      { title: "Workforce", icon: Users, path: "/workforce" },
      { title: "Audit Logs", icon: ShieldCheck, path: "/audit-logs", roles: ["admin"] },
    ]
  }
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col bg-[hsl(var(--sidebar-background))] border-r border-[hsl(var(--sidebar-border))] transition-all duration-200",
        collapsed ? "w-[60px]" : "w-[240px]"
      )}
    >
      {/* Brand */}
      <div className={cn(
        "flex h-14 items-center border-b border-[hsl(var(--sidebar-border))]",
        collapsed ? "justify-center px-3" : "justify-between px-4"
      )}>
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-primary">
              <Droplets className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white leading-none truncate">FreshFizz</p>
              <p className="text-[10px] text-[hsl(var(--sidebar-foreground))] opacity-60 leading-none mt-0.5 truncate">Beverage ERP</p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="flex h-7 w-7 items-center justify-center rounded bg-primary">
            <Droplets className="h-4 w-4 text-white" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded text-[hsl(var(--sidebar-foreground))] opacity-50 hover:opacity-100 hover:bg-[hsl(var(--sidebar-accent))] transition-all",
            collapsed && "hidden"
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      </div>

      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          className="flex h-8 items-center justify-center text-[hsl(var(--sidebar-foreground))] opacity-50 hover:opacity-100 hover:bg-[hsl(var(--sidebar-accent))] transition-all border-b border-[hsl(var(--sidebar-border))]"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 scrollbar-hide">
        {navGroups.map((group, groupIdx) => {
          const visibleItems = group.items.filter(item =>
            !item.roles || (user && item.roles.includes(user.role))
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={groupIdx} className="mb-1">
              {group.label && !collapsed && (
                <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[hsl(var(--sidebar-foreground))] opacity-40">
                  {group.label}
                </p>
              )}
              {group.label && collapsed && (
                <div className="mx-3 my-1.5 border-t border-[hsl(var(--sidebar-border))]" />
              )}
              <ul className="space-y-0.5 px-2">
                {visibleItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        title={collapsed ? item.title : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded px-2 py-2 text-sm font-medium transition-colors group",
                          isActive
                            ? "bg-primary text-white"
                            : "text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--sidebar-accent))] hover:text-[hsl(var(--sidebar-accent-foreground))]",
                          collapsed && "justify-center px-2"
                        )}
                      >
                        <item.icon className={cn(
                          "h-4 w-4 shrink-0",
                          isActive ? "text-white" : "opacity-70 group-hover:opacity-100"
                        )} />
                        {!collapsed && (
                          <span className="truncate flex-1">{item.title}</span>
                        )}
                        {!collapsed && item.badge && (
                          <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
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
      <div className="border-t border-[hsl(var(--sidebar-border))] p-2 space-y-1">
        {!collapsed && user && (
          <div className="flex items-center gap-2.5 px-2 py-2 rounded hover:bg-[hsl(var(--sidebar-accent))] transition-colors">
            <div className="h-7 w-7 shrink-0 rounded bg-primary/20 flex items-center justify-center text-primary text-xs font-semibold">
              {user.username.substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate leading-none">{user.username}</p>
              <p className="text-[10px] capitalize text-[hsl(var(--sidebar-foreground))] opacity-50 leading-none mt-0.5 truncate">{user.role}</p>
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
