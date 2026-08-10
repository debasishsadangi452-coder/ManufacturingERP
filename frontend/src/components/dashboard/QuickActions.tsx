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
    <div className="flex flex-wrap items-center gap-2">
      {actions.map((action) => (
        <button
          key={action.label}
          onClick={() => navigate(action.path)}
          className={cn(
            "flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
            action.primary
              ? "border-primary bg-primary text-white hover:bg-primary/90"
              : "border-border bg-white text-foreground hover:bg-muted dark:bg-card"
          )}
        >
          <action.icon className="h-3.5 w-3.5" />
          {action.label}
        </button>
      ))}
    </div>
  );
}
