import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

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
  { name: "Premium Wheat Flour", current: 15000, minimum: 5000, unit: "kg", status: "ok" },
  { name: "Salt / Kansui", current: 800, minimum: 1000, unit: "kg", status: "low" },
  { name: "Packaging Film (Rolls)", current: 2500, minimum: 10000, unit: "units", status: "critical" },
  { name: "Water / MSG", current: 450, minimum: 200, unit: "L/kg", status: "ok" },
  { name: "Seasoning Oil", current: 35000, minimum: 15000, unit: "units", status: "ok" },
  { name: "Cardboard Boxes", current: 120, minimum: 100, unit: "units", status: "low" },
];

const statusConfig = {
  ok: { icon: CheckCircle, color: "text-success", bg: "bg-success/10" },
  low: { icon: AlertTriangle, color: "text-warning", bg: "bg-warning/10" },
  critical: { icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/10" },
};

export function InventoryStatus({ items = defaultItems }: InventoryStatusProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.4 }}
    >
      <Card variant="glass" className="h-full">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">Inventory Alerts</CardTitle>
            <Package className="h-5 w-5 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(items || []).map((item, index) => {
              const config = statusConfig[item.status] || statusConfig.ok;
              const StatusIcon = config.icon || CheckCircle;
              const percentage = item.minimum > 0 ? Math.min(((item.current || 0) / item.minimum) * 100, 100) : 100;
              
              return (
                <motion.div
                  key={item.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="flex items-center gap-3 rounded-lg border border-border/50 bg-card/50 p-3"
                >
                  <div className={cn("rounded-lg p-2", config.bg)}>
                    <StatusIcon className={cn("h-4 w-4", config.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground truncate">{item.name}</span>
                      <span className={cn("text-sm font-semibold", config.color)}>
                        {(item.current || 0).toLocaleString()} {item.unit}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.5, delay: index * 0.05 }}
                        className={cn(
                          "h-full rounded-full",
                          item.status === "ok" && "bg-success",
                          item.status === "low" && "bg-warning",
                          item.status === "critical" && "bg-destructive"
                        )}
                      />
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-xs text-muted-foreground">
                        Min: {(item.minimum || 0).toLocaleString()} {item.unit}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
