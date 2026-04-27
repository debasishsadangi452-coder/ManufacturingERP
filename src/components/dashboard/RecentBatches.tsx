import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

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
  { id: "BTH-2024-001", product: "Fresh Fizz Classic", quantity: 12000, progress: 78, status: "running", line: "Line A" },
  { id: "BTH-2024-002", product: "Diet Sparkle", quantity: 8000, progress: 100, status: "completed", line: "Line B" },
  { id: "BTH-2024-003", product: "Lemon Lime Blast", quantity: 15000, progress: 45, status: "running", line: "Line C" },
  { id: "BTH-2024-004", product: "Orange Crush Plus", quantity: 20000, progress: 0, status: "pending", line: "Line A" },
  { id: "BTH-2024-005", product: "Berry Fizz Premium", quantity: 10000, progress: 23, status: "issue", line: "Line D" },
];

const statusLabels = {
  running: "Processing",
  completed: "Ready",
  pending: "Queued",
  issue: "Interrupted",
};

export function RecentBatches({ batches = defaultBatches }: RecentBatchesProps) {
  const navigate = useNavigate();

  const handleLogClick = () => {
    toast.success("Loading full production history...");
    navigate("/production");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="h-full"
    >
      <div className="industrial-card p-6 h-full flex flex-col gap-6 border-blue-100">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="data-label text-blue-600/60">Live Stream</span>
            <h2 className="text-lg font-bold text-slate-900">Active Batches</h2>
          </div>
          <Badge className="bg-blue-600 text-white border-none rounded-sm text-[9px] font-bold h-5 px-1.5">
            {batches.filter(b => b.status === 'running').length} ACTIVE
          </Badge>
        </div>

        <div className="space-y-3">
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
                className="flex items-center gap-4 rounded-lg border border-slate-100 bg-white p-4 transition-all duration-200 hover:border-blue-200 hover:shadow-sm"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-sm font-bold text-slate-900 truncate tracking-tight">
                      {batch.product}
                    </span>
                    <div className={cn(
                      "flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[9px] font-bold uppercase tracking-wider",
                      status === "running" && "bg-blue-50 text-blue-700 border-blue-200",
                      status === "completed" && "bg-emerald-50 text-emerald-700 border-emerald-200",
                      status === "pending" && "bg-slate-50 text-slate-500 border-slate-200",
                      status === "issue" && "bg-rose-50 text-rose-700 border-rose-200"
                    )}>
                      <div className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        status === "running" && "bg-blue-600 animate-pulse",
                        status === "completed" && "bg-emerald-600",
                        status === "pending" && "bg-slate-400",
                        status === "issue" && "bg-rose-600 animate-pulse"
                      )} />
                      {label}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[9px] font-bold uppercase tracking-[0.1em] text-slate-400">
                    <span className="font-mono text-slate-500">{batch.id}</span>
                    <span className="text-slate-200">•</span>
                    <span className="bg-slate-50 px-1.5 py-0.5 rounded-sm">{batch.line}</span>
                    <span className="text-slate-200">•</span>
                    <span>{batch.quantity.toLocaleString()} units</span>
                  </div>
                </div>
                
                <div className="w-32 shrink-0 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Yield</span>
                    <span className="text-[10px] font-bold text-blue-600 font-mono">{batch.progress}%</span>
                  </div>
                  <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      whileInView={{ width: `${batch.progress}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className={cn(
                        "h-full transition-all duration-500",
                        status === "running" ? "bg-blue-600" :
                        status === "completed" ? "bg-emerald-600" :
                        status === "issue" ? "bg-rose-600" :
                        "bg-slate-300"
                      )}
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <button 
          onClick={handleLogClick}
          className="mt-auto w-full py-3 rounded-md bg-white border border-blue-200 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all duration-200 shadow-sm"
        >
          Access Operations Log
        </button>
      </div>
    </motion.div>
  );
}
