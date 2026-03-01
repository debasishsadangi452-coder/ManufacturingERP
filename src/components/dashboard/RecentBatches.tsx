import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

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
  { id: "BTH-2024-001", product: "Premium Cola 500ml", quantity: 12000, progress: 78, status: "running", line: "Line A" },
  { id: "BTH-2024-002", product: "Orange Juice 1L", quantity: 8000, progress: 100, status: "completed", line: "Line B" },
  { id: "BTH-2024-003", product: "Sparkling Water 330ml", quantity: 15000, progress: 45, status: "running", line: "Line C" },
  { id: "BTH-2024-004", product: "Energy Drink 250ml", quantity: 20000, progress: 0, status: "pending", line: "Line A" },
  { id: "BTH-2024-005", product: "Lemon Soda 500ml", quantity: 10000, progress: 23, status: "issue", line: "Line D" },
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
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      <Card variant="glass" className="h-full">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold">Active Production Batches</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {(batches || []).map((batch, index) => {
              const status = batch.status || "pending";
              const label = statusLabels[status] || "Unknown";
              const variant = statusVariants[status] || "secondary";
              
              return (
                <motion.div
                  key={batch.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="flex items-center gap-4 rounded-lg border border-border/50 bg-card/50 p-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-foreground truncate">{batch.product}</span>
                      <Badge variant={variant} className="shrink-0">
                        {label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{batch.id}</span>
                      <span>•</span>
                      <span>{batch.line || 'Line 1'}</span>
                      <span>•</span>
                      <span>{(batch.quantity || 0).toLocaleString()} units</span>
                    </div>
                  </div>
                  <div className="w-32 shrink-0">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>Progress</span>
                      <span className="font-medium text-foreground">{batch.progress || 0}%</span>
                    </div>
                    <Progress value={batch.progress || 0} className="h-2" />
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
