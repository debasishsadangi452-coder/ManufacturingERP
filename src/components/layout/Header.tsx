import { useState } from "react";
import { Bell, Search, Moon, Sun, ChevronDown, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getNotifications, markNotificationRead } from "@/lib/api";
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
  const user_role = user?.role || 'all';

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user_role],
    queryFn: async () => (await getNotifications(user_role)).data,
    refetchInterval: 15000
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  });

  const unreadCount = notifications.filter((n: any) => !n.is_read).length;

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle("dark");
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-white/95 dark:bg-card/95 backdrop-blur px-6 gap-4">
      {/* Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="min-w-0">
          <h1 className="text-base font-semibold text-foreground leading-none truncate">{title}</h1>
          {subtitle && (
            <p className="text-xs text-muted-foreground leading-none mt-1 truncate">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Search */}
        <div className="hidden md:block mr-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search..."
              className="h-8 w-52 pl-8 text-sm bg-muted border-0 focus-visible:ring-1 focus-visible:ring-primary rounded"
            />
          </div>
        </div>

        {/* Theme */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        {/* Notifications */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-8 w-8 text-muted-foreground hover:text-foreground"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-card" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-80 p-0 rounded-md shadow-lg border border-border"
            align="end"
            sideOffset={8}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="text-sm font-semibold text-foreground">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-xs font-medium text-muted-foreground">{unreadCount} unread</span>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="py-10 text-center">
                  <Bell className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                  <p className="text-sm text-muted-foreground">No notifications</p>
                </div>
              ) : (
                notifications.map((n: any) => (
                  <div
                    key={n.id}
                    className={cn(
                      "flex gap-3 px-4 py-3 border-b border-border last:border-0 cursor-pointer hover:bg-muted/50 transition-colors",
                      !n.is_read && "bg-primary/5"
                    )}
                    onClick={() => !n.is_read && markReadMutation.mutate(n.id)}
                  >
                    {notifIcon(n.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground leading-snug">{n.message}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {format(new Date(n.created_at), "dd MMM, HH:mm")}
                      </p>
                    </div>
                    {!n.is_read && <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                  </div>
                ))
              )}
            </div>
            <div className="px-4 py-2.5 border-t border-border">
              <button className="text-xs font-medium text-primary hover:underline w-full text-center">
                View all notifications
              </button>
            </div>
          </PopoverContent>
        </Popover>

        {/* User */}
        <div className="flex items-center gap-2 ml-1 pl-2 border-l border-border">
          <div className="h-7 w-7 rounded bg-primary/10 flex items-center justify-center text-primary text-xs font-semibold">
            {user?.username?.substring(0, 2).toUpperCase() || "U"}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-foreground leading-none">{user?.username || "User"}</p>
            <p className="text-[10px] capitalize text-muted-foreground leading-none mt-0.5">{user?.role || "—"}</p>
          </div>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </div>
      </div>
    </header>
  );
}
