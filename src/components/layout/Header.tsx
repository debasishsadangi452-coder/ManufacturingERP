import { useState } from "react";
import { Bell, Search, Moon, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
<<<<<<< HEAD
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getNotifications, markNotificationRead } from "@/lib/api";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
=======
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
>>>>>>> ca24c845999248e961c9349a9e125e44cb959a8d

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);
<<<<<<< HEAD
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const user_role = user?.role || 'all';

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user_role],
    queryFn: async () => (await getNotifications(user_role)).data,
    refetchInterval: 10000 // Refetch every 10s
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  });

  const unreadCount = notifications.filter((n: any) => !n.is_read).length;
=======
>>>>>>> ca24c845999248e961c9349a9e125e44cb959a8d

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle("light");
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 px-6 backdrop-blur-xl">
      {/* Title */}
      <div className="flex flex-col">
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <AnimatePresence mode="wait">
          {searchOpen ? (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <Input
                type="search"
                placeholder="Search..."
                className="h-9 bg-secondary/50"
                autoFocus
                onBlur={() => setSearchOpen(false)}
              />
            </motion.div>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              className="text-muted-foreground hover:text-foreground"
            >
              <Search className="h-5 w-5" />
            </Button>
          )}
        </AnimatePresence>

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="text-muted-foreground hover:text-foreground"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>

        {/* Notifications */}
<<<<<<< HEAD
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative text-muted-foreground hover:text-foreground"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                  {unreadCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0 bg-card/95 backdrop-blur-xl border-border/50" align="end">
            <div className="flex items-center justify-between border-b border-border/50 p-4">
              <h3 className="font-semibold">Notifications</h3>
              {unreadCount > 0 && <Badge variant="secondary">{unreadCount} New</Badge>}
            </div>
            <div className="max-h-[400px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  No notifications
                </div>
              ) : (
                notifications.map((n: any) => (
                  <div 
                    key={n.id} 
                    className={cn(
                      "flex flex-col gap-1 p-4 transition-colors hover:bg-muted/50 cursor-pointer",
                      !n.is_read && "bg-primary/5"
                    )}
                    onClick={() => !n.is_read && markReadMutation.mutate(n.id)}
                  >
                    <p className="text-sm font-medium leading-none">{n.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(n.created_at), "MMM d, h:mm a")}
                    </p>
                  </div>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>
=======
        <Button
          variant="ghost"
          size="icon"
          className="relative text-muted-foreground hover:text-foreground"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
            5
          </span>
        </Button>
>>>>>>> ca24c845999248e961c9349a9e125e44cb959a8d
      </div>
    </header>
  );
}
