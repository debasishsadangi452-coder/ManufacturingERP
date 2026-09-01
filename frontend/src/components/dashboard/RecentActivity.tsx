import { Info, AlertCircle, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Activity {
  id: string | number;
  type: string;
  message: string;
  created_at: string;
  is_read: boolean;
}

interface RecentActivityProps {
  notifications: Activity[];
}

const notifIcon = (type: string) => {
  if (type === "error") return <AlertCircle className="h-4 w-4 text-red-500" />;
  if (type === "success") return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  return <Info className="h-4 w-4 text-blue-500" />;
};

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;

export function RecentActivity({ notifications }: RecentActivityProps) {
  const cutoff = Date.now() - FOUR_HOURS_MS;
  const recent = notifications.filter((n) => new Date(n.created_at).getTime() >= cutoff);
  const unread = recent.filter((n) => !n.is_read).length;

  return (
    <div className="rounded-lg border border-border bg-white shadow-sm dark:bg-card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <p className="text-base font-semibold text-foreground">Recent Activity</p>
          <p className="text-sm text-muted-foreground mt-0.5">Last 4 hours</p>
        </div>
        {unread > 0 && <span className="erp-count-badge">{unread}</span>}
      </div>
      <div className="divide-y divide-border">
        {recent.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">No activity in the last 4 hours</div>
        ) : (
          recent.map((n) => (
            <div key={n.id} className={cn("flex gap-3 px-5 py-3", !n.is_read && "bg-primary/5")}>
              <div className="mt-0.5 shrink-0">{notifIcon(n.type)}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-foreground leading-snug break-words">{n.message}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {format(new Date(n.created_at), "dd MMM, HH:mm")}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
