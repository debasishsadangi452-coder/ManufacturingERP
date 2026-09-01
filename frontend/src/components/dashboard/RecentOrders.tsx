import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface Order {
  id: string;
  product: string;
  quantity: number;
  status: "running" | "completed" | "pending" | "issue";
}

interface RecentOrdersProps {
  orders: Order[];
}

const statusStyle: Record<Order["status"], string> = {
  running: "text-blue-600",
  completed: "text-emerald-600",
  pending: "text-amber-600",
  issue: "text-red-600",
};

const statusLabel: Record<Order["status"], string> = {
  running: "In Progress",
  completed: "Completed",
  pending: "Pending",
  issue: "On Hold",
};

export function RecentOrders({ orders }: RecentOrdersProps) {
  const navigate = useNavigate();

  return (
    <div className="rounded-lg border border-border bg-white shadow-sm dark:bg-card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <p className="text-base font-semibold text-foreground">Recent Orders</p>
          <p className="text-sm text-muted-foreground mt-0.5">Latest production work orders</p>
        </div>
        <button
          onClick={() => navigate("/production")}
          className="text-xs font-semibold text-primary hover:underline"
        >
          View all
        </button>
      </div>
      <div className="divide-y divide-border">
        {orders.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">No orders yet</div>
        ) : (
          orders.map((order) => (
            <div key={order.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{order.id}</p>
                <p className="text-xs text-muted-foreground truncate">{order.product}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
                  {order.quantity.toLocaleString()}
                </p>
                <p className={cn("text-xs font-medium", statusStyle[order.status])}>
                  {statusLabel[order.status]}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
