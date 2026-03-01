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
    ]
  },
  {
    label: "Sales & Fulfillment",
    items: [
      { title: "Sales", icon: ShoppingCart, path: "/sales", roles: ["admin", "sales"] },
      { title: "Logistics", icon: Truck, path: "/logistics", roles: ["admin", "sales", "store"] },
    ]
  },
  {
    label: "Management",
    items: [
      { title: "Workforce", icon: Users, path: "/workforce" },
      { title: "Finance", icon: DollarSign, path: "/finance", roles: ["admin"] },
      { title: "AI & Automation", icon: Brain, path: "/ai", roles: ["admin", "production"] },
      { title: "Audit Logs", icon: ShieldCheck, path: "/audit-logs", roles: ["admin"] },
    ]
  }
];

// Flat list for backward compatibility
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

  const userInitials = user ? (user.first_name && user.last_name ? `${user.first_name[0]}${user.last_name[0]}` : user.username.substring(0, 2).toUpperCase()) : "??";

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 280 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-sidebar-border bg-sidebar"
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
        <AnimatePresence mode="wait">
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-3"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary shadow-glow-sm">
                <Factory className="h-5 w-5 text-primary-foreground" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-foreground">FreshFizz</span>
                <span className="text-xs text-muted-foreground">ERP Hub</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setCollapsed(!collapsed)}
          className="text-muted-foreground hover:text-foreground"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navGroups.map((group, groupIdx) => {
          // Filter items by role
          const visibleItems = group.items.filter(item =>
            !item.roles || (user && item.roles.includes(user.role))
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={groupIdx}>
              {/* Group separator + label */}
              {group.label && (
                <div className={cn("flex items-center gap-2 px-3 pt-3 pb-1", collapsed && "justify-center")}>
                  {!collapsed ? (
                    <>
                      <div className="h-px flex-1 bg-sidebar-border/60" />
                      <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50 whitespace-nowrap">
                        {group.label}
                      </span>
                      <div className="h-px flex-1 bg-sidebar-border/60" />
                    </>
                  ) : (
                    <div className="h-px w-full bg-sidebar-border/60" />
                  )}
                </div>
              )}

              {/* Special card-style grouping for Sales & Fulfillment */}
              {group.label === "Sales & Fulfillment" ? (
                <div className="rounded-xl border border-sidebar-border/60 bg-sidebar-accent/20 p-1 space-y-0.5">
                  {visibleItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    const isSales = item.path === "/sales";
                    return (
                      <li key={item.path} className="list-none">
                        <NavLink
                          to={item.path}
                          className={cn(
                            "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                            isActive
                              ? "bg-sidebar-accent text-sidebar-primary shadow-sm"
                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                          )}
                        >
                          <item.icon
                            className={cn(
                              "h-5 w-5 shrink-0 transition-colors",
                              isActive ? "text-sidebar-primary" : "text-muted-foreground group-hover:text-sidebar-accent-foreground"
                            )}
                          />
                          <AnimatePresence mode="wait">
                            {!collapsed && (
                              <motion.span
                                initial={{ opacity: 0, width: 0 }}
                                animate={{ opacity: 1, width: "auto" }}
                                exit={{ opacity: 0, width: 0 }}
                                className="flex-1 truncate"
                              >
                                {item.title}
                              </motion.span>
                            )}
                          </AnimatePresence>
                          {!collapsed && item.badge && (
                            <Badge variant={item.badgeVariant} className="ml-auto">
                              {item.badge}
                            </Badge>
                          )}
                          {!collapsed && isSales && (
                            <span className="ml-auto text-[9px] font-bold uppercase tracking-wider text-muted-foreground/50 bg-sidebar-border/40 rounded px-1">
                              →
                            </span>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <li key={item.path}>
                        <NavLink
                          to={item.path}
                          className={cn(
                            "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                            isActive
                              ? "bg-sidebar-accent text-sidebar-primary"
                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                          )}
                        >
                          <item.icon
                            className={cn(
                              "h-5 w-5 shrink-0 transition-colors",
                              isActive ? "text-sidebar-primary" : "text-muted-foreground group-hover:text-sidebar-accent-foreground"
                            )}
                          />
                          <AnimatePresence mode="wait">
                            {!collapsed && (
                              <motion.span
                                initial={{ opacity: 0, width: 0 }}
                                animate={{ opacity: 1, width: "auto" }}
                                exit={{ opacity: 0, width: 0 }}
                                className="flex-1 truncate"
                              >
                                {item.title}
                              </motion.span>
                            )}
                          </AnimatePresence>
                          {!collapsed && item.badge && (
                            <Badge variant={item.badgeVariant} className="ml-auto">
                              {item.badge}
                            </Badge>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Navigation */}
      <div className="border-t border-sidebar-border p-3">
        <ul className="space-y-1">
          {filteredBottomNavItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-primary"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      isActive ? "text-sidebar-primary" : "text-muted-foreground group-hover:text-sidebar-accent-foreground"
                    )}
                  />
                  <AnimatePresence mode="wait">
                    {!collapsed && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        className="truncate"
                      >
                        {item.title}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </NavLink>
              </li>
            );
          })}
          <li>
            <button
              onClick={handleLogout}
              className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-200"
            >
              <LogOut className="h-5 w-5 shrink-0 text-muted-foreground group-hover:text-destructive" />
              <AnimatePresence mode="wait">
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    className="truncate"
                  >
                    Logout
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </li>
        </ul>
      </div>

      {/* User Profile */}
      <div className="border-t border-sidebar-border p-3">
        <div
          className={cn(
            "flex items-center gap-3 rounded-lg bg-sidebar-accent/50 p-3",
            collapsed && "justify-center"
          )}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-primary text-sm font-semibold text-primary-foreground">
            {userInitials}
          </div>
          <AnimatePresence mode="wait">
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="flex-1 overflow-hidden"
              >
                <p className="truncate text-sm font-medium text-foreground">{user?.username || "Loading..."}</p>
                <p className="truncate text-xs text-muted-foreground uppercase">{user?.role || "User"}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.aside>
  );
}

