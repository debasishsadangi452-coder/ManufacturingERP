import { LucideIcon, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: LucideIcon;
  variant?: "default" | "primary" | "success" | "warning" | "danger" | "info";
  unit?: string;
  delay?: number;
}

const variantStyles = {
  default: { icon: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300" },
  primary: { icon: "bg-primary/10 text-primary" },
  success: { icon: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400" },
  warning: { icon: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" },
  danger: { icon: "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400" },
  info: { icon: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400" },
};

export function MetricCard({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  variant = "default",
  unit,
}: MetricCardProps) {
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const styles = variantStyles[variant];

  return (
    <div className="rounded-lg border border-border bg-white p-4 shadow-sm dark:bg-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-muted-foreground">{title}</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground">
            {value}
            {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
          </p>
          {change !== undefined && (
            <div
              className={cn(
                "mt-1.5 flex items-center gap-1 text-xs font-medium",
                isPositive ? "text-emerald-600" : isNegative ? "text-red-500" : "text-muted-foreground"
              )}
            >
              {isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : isNegative ? (
                <TrendingDown className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
              <span>
                {isPositive && "+"}
                {change}%
              </span>
              {changeLabel && <span className="font-normal text-muted-foreground">{changeLabel}</span>}
            </div>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
              styles.icon
            )}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
    </div>
  );
}
