import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface Batch {
  id: string;
  product: string;
  quantity: number;
  progress: number;
  status: "running" | "completed" | "pending" | "issue";
  line: string;
}

interface RecentBatchesProps {
  batches?: Batch[];
}

const defaultBatches: Batch[] = [
  { id: "BTH-2024-001", product: "Ramen (Chicken Flavor)", quantity: 12000, progress: 78, status: "running", line: "Line A" },
  { id: "BTH-2024-002", product: "Yakisoba Fizzs", quantity: 8000, progress: 100, status: "completed", line: "Line B" },
  { id: "BTH-2024-003", product: "Udon (Fresh)", quantity: 15000, progress: 45, status: "running", line: "Line C" },
  { id: "BTH-2024-004", product: "Buckwheat Soba", quantity: 20000, progress: 0, status: "pending", line: "Line A" },
  { id: "BTH-2024-005", product: "Ramen (Miso Flavor)", quantity: 10000, progress: 23, status: "issue", line: "Line D" },
];

const statusVariants = {
  running: "info",
  completed: "success",
  pending: "secondary",
  issue: "warning",
} as const;

const statusLabels = {
  running: "In Progress",
  completed: "Completed",
  pending: "Pending",
  issue: "Issue",
};

export function RecentBatches({ batches = defaultBatches }: RecentBatchesProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      <div className="industrial-card p-6 h-full flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="data-label text-slate-400">Production Queue</span>
          <h2 className="text-lg font-bold text-slate-900">Active Batches</h2>
        </div>

        <div className="space-y-2">
          {(batches || []).map((batch, index) => {
            const status = batch.status || "pending";
            const label = statusLabels[status] || "Unknown";
            
            return (
              <motion.div
                key={batch.id}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="flex items-center gap-4 rounded-md border border-slate-100 bg-slate-50/50 p-4 transition-colors hover:bg-slate-50"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1.5">
                    <span className="text-sm font-bold text-slate-900 truncate tracking-tight">
                      {batch.product}
                    </span>
                    <div className={cn(
                      "flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[10px] font-bold uppercase tracking-wider",
                      status === "running" && "bg-blue-50 text-blue-700 border-blue-200",
                      status === "completed" && "bg-emerald-50 text-emerald-700 border-emerald-200",
                      status === "pending" && "bg-slate-50 text-slate-500 border-slate-200",
                      status === "issue" && "bg-rose-50 text-rose-700 border-rose-200"
                    )}>
                      <div className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        status === "running" && "bg-blue-600",
                        status === "completed" && "bg-emerald-600",
                        status === "pending" && "bg-slate-400",
                        status === "issue" && "bg-rose-600 animate-pulse"
                      )} />
                      {label}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                    <span>{batch.id}</span>
                    <span>•</span>
                    <span>{batch.line || 'Line 1'}</span>
                    <span>•</span>
                    <span>{(batch.quantity || 0).toLocaleString()} units</span>
                  </div>
                </div>
                
                <div className="w-36 shrink-0 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Yield</span>
                    <span className="text-xs font-bold text-slate-900 font-mono">{batch.progress || 0}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      whileInView={{ width: `${batch.progress || 0}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className={cn(
                        "h-full transition-all duration-500",
                        status === "running" ? "bg-blue-600" :
                        status === "completed" ? "bg-emerald-600" :
                        status === "issue" ? "bg-rose-600" :
                        "bg-slate-400"
                      )}
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <button className="mt-2 w-full py-2.5 rounded-md border border-slate-200 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all duration-200">
          Open Operations Log
        </button>
      </div>
    </motion.div>
  );
}
