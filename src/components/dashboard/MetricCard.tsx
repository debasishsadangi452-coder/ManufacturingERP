import { motion } from "framer-motion";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: LucideIcon;
  variant?: "default" | "primary" | "success" | "warning" | "info";
  delay?: number;
}

const variantStyles = {
  default: "text-muted-foreground bg-muted/50",
  primary: "text-primary bg-primary/10",
  success: "text-success bg-success/10",
  warning: "text-warning bg-warning/10",
  info: "text-info bg-info/10",
};

export function MetricCard({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  variant = "default",
  delay = 0,
}: MetricCardProps) {
  const isPositive = change && change > 0;
  const isNegative = change && change < 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.3, delay }}
    >
      <div className="industrial-card p-5">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="data-label">{title}</span>
              <span className="data-value">{value}</span>
              {changeLabel && (
                <span className="text-[10px] text-muted-foreground font-medium italic">
                  {changeLabel}
                </span>
              )}
            </div>
            
            <div className={cn(
              "p-2 rounded-md border",
              variant === "primary" ? "bg-slate-50 border-slate-200 text-slate-900" :
              variant === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
              variant === "warning" ? "bg-amber-50 border-amber-200 text-amber-700" :
              variant === "info" ? "bg-blue-50 border-blue-200 text-blue-700" :
              "bg-slate-50 border-slate-200 text-slate-600"
            )}>
              <Icon className="h-4 w-4" />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2 border-t border-border/50">
            {change !== undefined && (
              <div className={cn(
                "flex items-center gap-1 text-[11px] font-bold",
                isPositive ? "text-emerald-600" : 
                isNegative ? "text-rose-600" :
                "text-slate-500"
              )}>
                {isPositive ? <TrendingUp className="h-3 w-3" /> : isNegative ? <TrendingDown className="h-3 w-3" /> : null}
                <span>{isPositive && "+"}{change}%</span>
              </div>
            )}
            <span className="text-[10px] text-muted-foreground/60 uppercase tracking-tighter">vs last shift</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
