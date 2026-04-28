import { Plus, AlertCircle, BarChart3, ClipboardList, Truck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

const actions = [
  { label: "New Work Order",  icon: Plus,          path: "/production", primary: true },
  { label: "Maintenance Log", icon: AlertCircle,   path: "/maintenance" },
  { label: "Demand Forecast", icon: BarChart3,     path: "/projection" },
  { label: "Quality Audit",   icon: ClipboardList, path: "/quality" },
  { label: "Logistics",       icon: Truck,         path: "/logistics" },
];

export function QuickActions() {
  const navigate = useNavigate();

  return (
    <div className="bg-white dark:bg-card border border-border rounded-lg shadow-sm">
      <div className="px-5 py-4 border-b border-border">
        <p className="text-base font-semibold text-foreground">Quick Actions</p>
        <p className="text-sm text-muted-foreground mt-0.5">Frequently used operations</p>
      </div>
      <div className="p-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {actions.map((action) => (
            <button
              key={action.label}
              onClick={() => navigate(action.path)}
              className={cn(
                "flex flex-col items-center gap-3 p-5 rounded-lg border-2 transition-all hover:scale-[1.03] active:scale-[0.98]",
                action.primary
                  ? "bg-primary text-white border-primary hover:bg-primary/90 shadow-lg shadow-primary/25"
                  : "bg-muted/30 border-border text-foreground hover:bg-muted hover:border-primary/30 hover:shadow-sm"
              )}
            >
              <div className={cn(
                "h-10 w-10 rounded-lg flex items-center justify-center",
                action.primary ? "bg-white/20" : "bg-background shadow-sm"
              )}>
                <action.icon className="h-5 w-5" />
              </div>
              <span className="text-sm font-semibold text-center leading-snug">{action.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
