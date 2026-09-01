import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Bell, Search, Moon, Sun, ChevronDown, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getNotifications, markNotificationRead, markAllNotificationsRead } from "@/lib/api";
import { moduleParamForRoute, modulesForRoute, MODULE_LABELS } from "@/lib/notificationModules";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

const notifIcon = (type: string) => {
  if (type === "error") return <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />;
  if (type === "success") return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />;
  return <Info className="h-3.5 w-3.5 text-blue-500 shrink-0 mt-0.5" />;
};

export function Header({ title, subtitle }: HeaderProps) {
  const [isDark, setIsDark] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { pathname } = useLocation();

  // The page decides which notifications belong here. Overview pages (dashboard,
  // settings) map to nothing and therefore show the full feed.
  const moduleParam = moduleParamForRoute(pathname);
  const modules = modulesForRoute(pathname);
  const scopeLabel = modules?.map((m) => MODULE_LABELS[m] ?? m).join(" or ");

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.role ?? 'all', moduleParam ?? 'all'],
    queryFn: async () => (await getNotifications(moduleParam)).data,
    refetchInterval: 15000
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  });

  const markAllMutation = useMutation({
    // Scoped to this page, so clearing Production leaves Sales alerts unread.
    mutationFn: () => markAllNotificationsRead(moduleParam),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  });

  const unreadCount = notifications.filter((n: any) => !n.is_read).length;

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle("dark");
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-white/95 dark:bg-card/95 backdrop-blur px-6 gap-4">
      {/* Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-foreground leading-tight truncate">{title}</h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground leading-none mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Search */}
        <div className="hidden md:block mr-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search..."
              className="h-9 w-56 pl-9 text-sm bg-muted border-0 focus-visible:ring-1 focus-visible:ring-primary rounded-lg"
            />
          </div>
        </div>

        {/* Theme */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
        >
          {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </Button>

        {/* Notifications */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-card" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-96 max-w-[calc(100vw-2rem)] p-0 rounded-lg shadow-xl border border-border"
            align="end"
            sideOffset={8}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div className="min-w-0">
                <span className="text-base font-semibold text-foreground">Notifications</span>
                {scopeLabel && (
                  <p className="text-xs text-muted-foreground capitalize leading-none mt-0.5">
                    {scopeLabel}
                  </p>
                )}
              </div>
              {unreadCount > 0 && (
                <span className="erp-count-badge">{unreadCount}</span>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="py-10 text-center px-5">
                  <Bell className="h-9 w-9 mx-auto text-muted-foreground/30 mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {scopeLabel ? `No ${scopeLabel} notifications` : "No notifications"}
                  </p>
                </div>
              ) : (
                notifications.map((n: any) => (
                  <div
                    key={n.id}
                    className={cn(
                      "flex gap-3 px-5 py-3.5 border-b border-border last:border-0 cursor-pointer hover:bg-muted/50 transition-colors",
                      !n.is_read && "bg-primary/5"
                    )}
                    onClick={() => !n.is_read && markReadMutation.mutate(n.id)}
                  >
                    {notifIcon(n.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground leading-snug break-words">{n.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(n.created_at), "dd MMM, HH:mm")}
                      </p>
                    </div>
                    {!n.is_read && <div className="h-2.5 w-2.5 rounded-full bg-primary shrink-0 mt-1.5" />}
                  </div>
                ))
              )}
            </div>
            {unreadCount > 0 && (
              <div className="px-5 py-3 border-t border-border">
                <button
                  onClick={() => markAllMutation.mutate()}
                  disabled={markAllMutation.isPending}
                  className="text-sm font-medium text-primary hover:underline w-full text-center disabled:opacity-50"
                >
                  {markAllMutation.isPending
                    ? "Marking…"
                    : scopeLabel
                      ? `Mark ${scopeLabel} as read`
                      : "Mark all as read"}
                </button>
              </div>
            )}
          </PopoverContent>
        </Popover>

        {/* User */}
        <div className="flex items-center gap-2.5 ml-1 pl-3 border-l border-border">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold">
            {user?.username?.substring(0, 2).toUpperCase() || "U"}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-foreground leading-none">{user?.username || "User"}</p>
            <p className="text-xs capitalize text-muted-foreground leading-none mt-0.5">{user?.role || "—"}</p>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
      </div>
    </header>
  );
}
