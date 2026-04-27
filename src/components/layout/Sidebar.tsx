import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Factory,
  Package,
  ShoppingCart,
  ClipboardCheck,
  Wrench,
  Truck,
  Users,
  Brain,
  TrendingUp,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Settings,
  HelpCircle,
  Bell,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";

interface NavItem {
  title: string;
  icon: React.ElementType;
  path: string;
  badge?: string;
  badgeVariant?: "default" | "warning" | "success" | "destructive";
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
      { title: "Production", icon: Factory, path: "/production", badge: "Live", badgeVariant: "warning", roles: ["admin", "production"] },
      { title: "Inventory", icon: Package, path: "/inventory", roles: ["admin", "store", "production"] },
      { title: "Procurement", icon: ShoppingCart, path: "/procurement", roles: ["admin", "store"] },
      { title: "Quality Control", icon: ClipboardCheck, path: "/quality", roles: ["admin", "quality"] },
      { title: "Maintenance", icon: Wrench, path: "/maintenance", roles: ["admin", "production", "quality"] },
      { title: "Projection", icon: TrendingUp, path: "/projection", roles: ["admin", "production", "quality"] },
    ]
  },

  {
    label: "Management",
    items: [
      { title: "Workforce", icon: Users, path: "/workforce" },
      { title: "Finance", icon: DollarSign, path: "/finance", roles: ["admin", "finance"] },
      { title: "AI & Automation", icon: Brain, path: "/ai", roles: ["admin", "production"] },
      { title: "Audit Logs", icon: ShieldCheck, path: "/audit-logs", roles: ["admin"] },
    ]
  }
];

const mainNavItems: NavItem[] = navGroups.flatMap(g => g.items);

const bottomNavItems: NavItem[] = [
  { title: "Settings", icon: Settings, path: "/settings", roles: ["admin"] },
  { title: "Help & Support", icon: HelpCircle, path: "/help" },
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

  const filteredMainNavItems = mainNavItems.filter(item =>
    !item.roles || (user && item.roles.includes(user.role))
  );

  const filteredBottomNavItems = bottomNavItems.filter(item =>
    !item.roles || (user && item.roles.includes(user.role))
  );

  const userInitials = user
    ? (user.first_name && user.last_name
        ? `${user.first_name[0]}${user.last_name[0]}`
        : user.username.substring(0, 2).toUpperCase())
    : "??";

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 280 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-slate-200 bg-white"
    >
      {/* Logo */}
      <div className="flex h-20 items-center justify-between px-6 border-b border-slate-100">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-900 text-white shadow-sm">
              <Factory className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-slate-900 uppercase">FreshFizz</span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Industrial ERP</span>
            </div>
          </div>
        )}

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "h-8 w-8 text-slate-400 hover:bg-slate-100 transition-colors",
            collapsed && "mx-auto"
          )}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-6">
        {navGroups.map((group, groupIdx) => {
          const visibleItems = group.items.filter(item =>
            !item.roles || (user && item.roles.includes(user.role))
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={groupIdx} className="space-y-1">
              {group.label && !collapsed && (
                <span className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-300 block">
                  {group.label}
                </span>
              )}
              
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-bold transition-all duration-200",
                          isActive
                            ? "bg-slate-900 text-white shadow-md shadow-slate-900/10"
                            : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                        )}
                      >
                        <item.icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive ? "text-white" : "text-slate-400 group-hover:text-slate-900"
                          )}
                        />
                        {!collapsed && (
                          <span className="truncate flex-1 tracking-tight">{item.title}</span>
                        )}
                        {!collapsed && item.badge && (
                          <Badge 
                            className="ml-auto h-4 px-1 text-[9px] font-bold uppercase border-none bg-blue-600 text-white"
                          >
                            {item.badge}
                          </Badge>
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

      {/* Logout */}
      <div className="p-4 border-t border-slate-100">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-[13px] font-bold text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-all duration-200"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="tracking-tight">Logout System</span>}
        </button>
      </div>
    </motion.aside>
  );
}
