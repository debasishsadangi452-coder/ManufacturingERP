import { useQuery } from "@tanstack/react-query";
import { Bell, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getNotifications } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";

export function WorkflowFeed() {
  const { user } = useAuth();
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', user?.role],
    queryFn: async () => (await getNotifications(user?.role)).data,
    enabled: !!user?.role,
    refetchInterval: 5000 // Poll for new events
  });

  const getIcon = (msg: string) => {
    if (msg.toLowerCase().includes("rejected") || msg.toLowerCase().includes("shortage")) 
        return <AlertCircle className="h-4 w-4 text-destructive" />;
    if (msg.toLowerCase().includes("approved") || msg.toLowerCase().includes("completed")) 
        return <CheckCircle2 className="h-4 w-4 text-success" />;
    return <Info className="h-4 w-4 text-info" />;
  };

  return (
    <Card variant="glass" className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          Workflow Notifications
        </CardTitle>
        <Badge variant="outline">{notifications.filter((n: any) => !n.is_read).length} New</Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-4">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : notifications.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">No recent activities</p>
        ) : (
          <div className="space-y-3">
            {notifications.slice(0, 8).map((notification: any) => (
              <div 
                key={notification.id} 
                className={`flex gap-3 p-3 rounded-lg border transition-colors ${notification.is_read ? 'bg-background/50 border-border/50' : 'bg-primary/5 border-primary/20 shadow-sm'}`}
              >
                <div className="mt-0.5">{getIcon(notification.message)}</div>
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none text-foreground">
                    {notification.message}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
