import { motion } from "framer-motion";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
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

export function MetricCard({
  title,
  value,
  change,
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
      <div className="industrial-card p-5 border-blue-100 bg-white group hover:bg-blue-50/20">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="data-label text-blue-600/60">{title}</span>
              <span className="text-3xl font-bold text-slate-900 font-mono tracking-tighter">
                {value}
              </span>
            </div>
            
            <div className={cn(
              "p-2.5 rounded-lg border transition-all duration-300 group-hover:scale-110",
              variant === "primary" ? "bg-blue-50 border-blue-200 text-blue-600" :
              variant === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-600" :
              variant === "warning" ? "bg-amber-50 border-amber-200 text-amber-600" :
              variant === "info" ? "bg-cyan-50 border-cyan-200 text-cyan-600" :
              "bg-slate-50 border-slate-200 text-slate-500"
            )}>
              <Icon className="h-4 w-4" />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
            {change !== undefined && (
              <div className={cn(
                "flex items-center gap-1 text-[11px] font-bold px-1.5 py-0.5 rounded-sm",
                isPositive ? "bg-emerald-50 text-emerald-600" : 
                isNegative ? "bg-rose-50 text-rose-600" :
                "bg-slate-50 text-slate-500"
              )}>
                {isPositive ? <TrendingUp className="h-3 w-3" /> : isNegative ? <TrendingDown className="h-3 w-3" /> : null}
                <span>{isPositive && "+"}{change}%</span>
              </div>
            )}
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Delta / Shift
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
