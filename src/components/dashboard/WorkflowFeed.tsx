import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Info, Bell } from "lucide-react";
import { getNotifications } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

function notifIcon(msg: string) {
  const t = msg.toLowerCase();
  if (t.includes("reject") || t.includes("shortage") || t.includes("issue") || t.includes("failure"))
    return <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />;
  if (t.includes("approved") || t.includes("completed") || t.includes("success"))
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />;
  return <Info className="h-3.5 w-3.5 text-blue-500 shrink-0 mt-0.5" />;
}

export function WorkflowFeed() {
  const { user } = useAuth();
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', user?.role],
    queryFn: async () => (await getNotifications(user?.role)).data,
    enabled: !!user?.role,
    refetchInterval: 10000,
  });

  const unread = notifications.filter((n: any) => !n.is_read).length;

  return (
    <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm flex flex-col h-full">
      <div className="flex items-center justify-between px-5 py-3 border-b border-border">
        <div>
          <p className="text-sm font-semibold text-foreground">Activity Feed</p>
          <p className="text-xs text-muted-foreground mt-0.5">System notifications</p>
        </div>
        {unread > 0 && (
          <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary/10 text-primary">
            {unread} new
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-border scrollbar-thin">
        {isLoading ? (
          <div className="py-8 text-center">
            <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Loading...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-10 text-center">
            <Bell className="h-6 w-6 mx-auto text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No activity</p>
          </div>
        ) : (
          notifications.slice(0, 10).map((n: any) => (
            <div
              key={n.id}
              className={cn(
                "flex gap-2.5 px-5 py-3 hover:bg-muted/30 transition-colors",
                !n.is_read && "bg-primary/5"
              )}
            >
              {notifIcon(n.message)}
              <div className="flex-1 min-w-0">
                <p className="text-xs text-foreground leading-snug line-clamp-2">{n.message}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                </p>
              </div>
              {!n.is_read && <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1.5" />}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
