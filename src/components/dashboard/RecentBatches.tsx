import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";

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
  { id: "WO-001", product: "Fresh Fizz Classic", quantity: 12000, progress: 78, status: "running", line: "Line A" },
  { id: "WO-002", product: "Diet Sparkle 330ml", quantity: 8000, progress: 100, status: "completed", line: "Line B" },
  { id: "WO-003", product: "Lemon Lime Blast", quantity: 15000, progress: 45, status: "running", line: "Line C" },
  { id: "WO-004", product: "Orange Crush Plus", quantity: 20000, progress: 0, status: "pending", line: "Line A" },
  { id: "WO-005", product: "Berry Fizz Premium", quantity: 10000, progress: 23, status: "issue", line: "Line D" },
];

const statusMap = {
  running:   { label: "In Progress", dot: "bg-blue-500 animate-pulse",  badge: "bg-blue-50 text-blue-700 border-blue-200" },
  completed: { label: "Completed",   dot: "bg-emerald-500",              badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  pending:   { label: "Queued",      dot: "bg-slate-400",                badge: "bg-slate-50 text-slate-600 border-slate-200" },
  issue:     { label: "On Hold",     dot: "bg-red-500 animate-pulse",    badge: "bg-red-50 text-red-700 border-red-200" },
};

export function RecentBatches({ batches = defaultBatches }: RecentBatchesProps) {
  const navigate = useNavigate();

  return (
    <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm">
      <div className="flex items-center justify-between px-5 py-3 border-b border-border">
        <div>
          <p className="text-sm font-semibold text-foreground">Work Orders</p>
          <p className="text-xs text-muted-foreground mt-0.5">Active and recent production runs</p>
        </div>
        <span className="text-xs font-medium px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
          {batches.filter(b => b.status === "running").length} running
        </span>
      </div>

      <div className="divide-y divide-border">
        {batches.map((batch) => {
          const s = statusMap[batch.status] || statusMap.pending;
          const barColor = batch.status === "running" ? "bg-blue-500" :
                           batch.status === "completed" ? "bg-emerald-500" :
                           batch.status === "issue" ? "bg-red-500" : "bg-slate-300";

          return (
            <div key={batch.id} className="px-5 py-3 hover:bg-muted/30 transition-colors">
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-sm font-medium text-foreground truncate">{batch.product}</span>
                    <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded border flex items-center gap-1", s.badge)}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
                      {s.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="font-mono">{batch.id}</span>
                    <span>·</span>
                    <span>{batch.line}</span>
                    <span>·</span>
                    <span>{batch.quantity.toLocaleString()} units</span>
                  </div>
                </div>

                <div className="w-24 shrink-0">
                  <div className="flex justify-between mb-1">
                    <span className="text-[10px] text-muted-foreground">Progress</span>
                    <span className="text-[10px] font-semibold tabular-nums text-foreground">{batch.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div className={cn("h-full rounded-full transition-all", barColor)} style={{ width: `${batch.progress}%` }} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-5 py-3 border-t border-border">
        <button
          onClick={() => navigate("/production")}
          className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          View all work orders <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
