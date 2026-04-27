import { useQuery } from "@tanstack/react-query";
import { Bell, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getNotifications } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

export function WorkflowFeed() {
  const { user } = useAuth();
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', user?.role],
    queryFn: async () => (await getNotifications(user?.role)).data,
    enabled: !!user?.role,
    refetchInterval: 5000 // Poll for new events
  });

  const getIcon = (msg: string) => {
    const text = msg.toLowerCase();
    if (text.includes("rejected") || text.includes("shortage") || text.includes("issue")) 
        return <AlertCircle className="h-4 w-4 text-rose-600" />;
    if (text.includes("approved") || text.includes("completed") || text.includes("success")) 
        return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
    return <Info className="h-4 w-4 text-blue-600" />;
  };

  return (
    <div className="industrial-card p-6 h-full flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <span className="data-label text-slate-400">Activity Stream</span>
          <h2 className="text-lg font-bold text-slate-900">Workflow</h2>
        </div>
        <Badge className="bg-slate-900 text-white border-none text-[9px] font-bold h-5 px-1.5 rounded-sm">
          {notifications.filter((n: any) => !n.is_read).length} NEW
        </Badge>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-10 border-2 border-dashed border-slate-100 rounded-md">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">No system events</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.slice(0, 6).map((notification: any) => (
              <div 
                key={notification.id} 
                className={cn(
                  "flex gap-3 p-4 rounded-md border transition-colors",
                  notification.is_read 
                    ? 'bg-white border-slate-100 opacity-60' 
                    : 'bg-slate-50 border-slate-200 shadow-sm'
                )}
              >
                <div className="mt-0.5 shrink-0">{getIcon(notification.message)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold leading-tight text-slate-900 mb-1">
                    {notification.message}
                  </p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                    {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button className="mt-auto w-full py-2.5 rounded-md border border-slate-200 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all duration-200">
        Review All Activities
      </button>
    </div>
  );
}
