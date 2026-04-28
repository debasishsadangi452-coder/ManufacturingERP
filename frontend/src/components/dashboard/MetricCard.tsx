import { LucideIcon, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: LucideIcon;
  variant?: "default" | "primary" | "success" | "warning" | "danger" | "info";
  unit?: string;
  delay?: number;
}

const variantStyles = {
  default:  { icon: "bg-slate-100 text-slate-500", accent: "border-l-slate-300" },
  primary:  { icon: "bg-primary/10 text-primary", accent: "border-l-primary" },
  success:  { icon: "bg-emerald-50 text-emerald-600", accent: "border-l-emerald-500" },
  warning:  { icon: "bg-amber-50 text-amber-600", accent: "border-l-amber-500" },
  danger:   { icon: "bg-red-50 text-red-600", accent: "border-l-red-500" },
  info:     { icon: "bg-blue-50 text-blue-600", accent: "border-l-blue-500" },
};

export function MetricCard({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  variant = "default",
  unit,
  delay = 0,
}: MetricCardProps) {
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const styles = variantStyles[variant];

  return (
    <div className={cn(
      "bg-white dark:bg-card border border-border rounded-lg shadow-sm p-5 flex items-start gap-4 border-l-[3px]",
      styles.accent
    )}>
      <div className={cn("h-11 w-11 shrink-0 rounded-lg flex items-center justify-center", styles.icon)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-muted-foreground font-medium truncate">{title}</p>
        <p className="kpi-value mt-1 text-foreground">
          {value}{unit && <span className="text-base font-normal text-muted-foreground ml-1">{unit}</span>}
        </p>
        {change !== undefined && (
          <div className={cn(
            "flex items-center gap-1 mt-1.5 text-sm font-medium",
            isPositive ? "text-emerald-600" : isNegative ? "text-red-500" : "text-muted-foreground"
          )}>
            {isPositive ? <TrendingUp className="h-3.5 w-3.5" /> : isNegative ? <TrendingDown className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
            <span>{isPositive && "+"}{change}%</span>
            {changeLabel && <span className="text-muted-foreground font-normal">{changeLabel}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
