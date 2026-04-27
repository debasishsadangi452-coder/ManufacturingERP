import { useState } from "react";
import { Bell, Search, Moon, Sun } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getNotifications, markNotificationRead } from "@/lib/api";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  const [isDark, setIsDark] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const user_role = user?.role || 'all';

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user_role],
    queryFn: async () => (await getNotifications(user_role)).data,
    refetchInterval: 10000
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
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-blue-100 dark:border-blue-900/50 bg-white/80 dark:bg-slate-950/80 px-8 backdrop-blur-md transition-colors duration-300">
      {/* Title */}
      <div className="flex flex-col">
        <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight uppercase transition-colors">{title}</h1>
        {subtitle && (
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600/60 dark:text-blue-400/60 transition-colors">{subtitle}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-6">
        {/* Search */}
        <div className="hidden md:block">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-600 transition-colors" />
            <Input
              type="search"
              placeholder="System Search..."
              className="h-10 w-64 pl-10 bg-blue-50/30 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900/50 focus:border-blue-300 dark:focus:border-blue-700 rounded-md transition-all duration-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 text-xs font-semibold text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="h-10 w-10 rounded-md text-slate-500 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 dark:hover:text-blue-400 transition-all duration-200"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        {/* Notifications */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-10 w-10 rounded-md text-slate-500 dark:text-slate-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 dark:hover:text-blue-400 transition-all duration-200"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-rose-500 border-2 border-white dark:border-slate-950" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0 industrial-card border-blue-100 dark:border-blue-900/50 shadow-xl mt-2 overflow-hidden" align="end">
            <div className="flex items-center justify-between border-b border-blue-50 dark:border-blue-900/20 p-4 bg-white dark:bg-slate-900">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-900 dark:text-white">Notifications</span>
              {unreadCount > 0 && (
                <Badge className="bg-blue-600 text-white border-none text-[9px] font-bold h-5 px-1.5 rounded-sm">
                  {unreadCount} NEW
                </Badge>
              )}
            </div>
            <div className="max-h-[350px] overflow-y-auto bg-white dark:bg-slate-900">
              {notifications.length === 0 ? (
                <div className="p-10 text-center text-[10px] font-bold uppercase tracking-widest text-slate-300 dark:text-slate-600">
                  No alerts detected
                </div>
              ) : (
                notifications.map((n: any) => (
                  <div
                    key={n.id}
                    className={cn(
                      "flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-blue-50/50 dark:hover:bg-blue-900/20 cursor-pointer border-b border-blue-50 dark:border-blue-900/10",
                      !n.is_read && "bg-blue-50/30 dark:bg-blue-900/10"
                    )}
                    onClick={() => !n.is_read && markReadMutation.mutate(n.id)}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <p className="text-xs font-semibold leading-snug text-slate-700 dark:text-slate-300">
                        {n.message}
                      </p>
                      {!n.is_read && <div className="h-1.5 w-1.5 rounded-full bg-blue-600 mt-1 shrink-0" />}
                    </div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-300 dark:text-slate-600">
                      {format(new Date(n.created_at), "MMM d, h:mm a")}
                    </p>
                  </div>
                ))
              )}
            </div>
            <div className="p-3 text-center border-t border-blue-50 dark:border-blue-900/20 bg-white dark:bg-slate-900">
              <button className="text-[9px] font-bold uppercase tracking-widest text-blue-600/60 dark:text-blue-400/60 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                View System Logs
              </button>
            </div>
          </PopoverContent>
        </Popover>

        {/* User Profile */}
        <div className="flex items-center gap-3 pl-4 border-l border-blue-100 dark:border-blue-900/50">
          <div className="flex flex-col items-end">
            <span className="text-[11px] font-bold text-slate-900 dark:text-white leading-none transition-colors">{user?.username || "Guest"}</span>
            <span className="text-[9px] font-bold text-blue-600/60 dark:text-blue-400/60 uppercase tracking-widest mt-1 transition-colors">{user?.role || "Operator"}</span>
          </div>
          <div className="h-9 w-9 rounded-md bg-blue-600 flex items-center justify-center text-white text-xs font-bold shadow-sm shadow-blue-200 dark:shadow-none">
            {user?.username?.substring(0, 2).toUpperCase() || "GU"}
          </div>
        </div>
      </div>
    </header>
  );
}
