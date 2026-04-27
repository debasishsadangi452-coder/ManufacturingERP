import { AlertTriangle, CheckCircle, TrendingDown, Package, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface InventoryItem {
  name: string;
  current: number;
  minimum: number;
  unit: string;
  status: "ok" | "low" | "critical";
}

interface InventoryStatusProps {
  items?: InventoryItem[];
}

const defaultItems: InventoryItem[] = [
  { name: "Carbonated Water", current: 15000, minimum: 5000, unit: "L", status: "ok" },
  { name: "Sugar Syrup", current: 800, minimum: 1000, unit: "kg", status: "low" },
  { name: "Packaging Film", current: 250, minimum: 1000, unit: "rolls", status: "critical" },
  { name: "Flavour Concentrate", current: 450, minimum: 200, unit: "L", status: "ok" },
  { name: "CO2 Cylinders", current: 35, minimum: 15, unit: "units", status: "ok" },
  { name: "Cardboard Cases", current: 120, minimum: 100, unit: "units", status: "low" },
];

const statusCfg = {
  ok:       { icon: CheckCircle, color: "text-emerald-600", bar: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  low:      { icon: AlertTriangle, color: "text-amber-600", bar: "bg-amber-500", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  critical: { icon: TrendingDown, color: "text-red-600",   bar: "bg-red-500",   badge: "bg-red-50 text-red-700 border-red-200" },
};

export function InventoryStatus({ items = defaultItems }: InventoryStatusProps) {
  const navigate = useNavigate();
  const alerts = items.filter(i => i.status !== "ok").length;

  return (
    <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm">
      <div className="flex items-center justify-between px-5 py-3 border-b border-border">
        <div>
          <p className="text-sm font-semibold text-foreground">Inventory Status</p>
          <p className="text-xs text-muted-foreground mt-0.5">Stock vs. reorder levels</p>
        </div>
        {alerts > 0 && (
          <span className="text-xs font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
            {alerts} alerts
          </span>
        )}
      </div>

      <div className="divide-y divide-border">
        {items.map((item) => {
          const cfg = statusCfg[item.status] || statusCfg.ok;
          const Icon = cfg.icon;
          const pct = Math.min((item.current / Math.max(item.minimum * 1.5, item.current)) * 100, 100);

          return (
            <div key={item.name} className="px-5 py-3 hover:bg-muted/30 transition-colors">
              <div className="flex items-center gap-3">
                <Icon className={cn("h-4 w-4 shrink-0", cfg.color)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-foreground truncate">{item.name}</span>
                    <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded border ml-2 shrink-0", cfg.badge)}>
                      {item.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className={cn("h-full rounded-full", cfg.bar)} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground shrink-0">
                      {item.current.toLocaleString()} / {item.minimum.toLocaleString()} {item.unit}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-5 py-3 border-t border-border">
        <button
          onClick={() => navigate("/inventory")}
          className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          View inventory <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
