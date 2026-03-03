import { useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Calendar,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  GripVertical,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAI } from "@/contexts/AIContext";
import { Sparkles, Brain, AlertTriangle, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface ProductionTask {
  id: string;
  product: string;
  batch: string;
  line: string;
  startHour: number;
  duration: number;
  status: "scheduled" | "running" | "completed" | "delayed";
}

const productionLines = ["Line A", "Line B", "Line C", "Line D"];
const hours = Array.from({ length: 24 }, (_, i) => i);

const tasks: ProductionTask[] = [
  { id: "1", product: "Instant Ramen (Chicken)", batch: "BTH-001", line: "Line A", startHour: 6, duration: 4, status: "completed" },
  { id: "2", product: "Yakisoba Noodles 1kg", batch: "BTH-002", line: "Line B", startHour: 7, duration: 6, status: "running" },
  { id: "3", product: "Udon Noodles (Fresh)", batch: "BTH-003", line: "Line A", startHour: 11, duration: 5, status: "running" },
  { id: "4", product: "Buckwheat Soba", batch: "BTH-004", line: "Line C", startHour: 8, duration: 8, status: "running" },
  { id: "5", product: "Ramen (Miso Flavor)", batch: "BTH-005", line: "Line D", startHour: 14, duration: 4, status: "scheduled" },
  { id: "6", product: "Ramen (Tonkotsu Flavor)", batch: "BTH-006", line: "Line B", startHour: 14, duration: 5, status: "scheduled" },
  { id: "7", product: "Ramen (Spicy Seafood)", batch: "BTH-007", line: "Line A", startHour: 18, duration: 4, status: "delayed" },
];

const statusColors = {
  scheduled: "bg-secondary border-border",
  running: "bg-info/20 border-info",
  completed: "bg-success/20 border-success",
  delayed: "bg-warning/20 border-warning",
};

const statusTextColors = {
  scheduled: "text-muted-foreground",
  running: "text-info",
  completed: "text-success",
  delayed: "text-warning",
};

export default function Production() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const { optimizeSchedule, isProcessing } = useAI();
  const [isOptimized, setIsOptimized] = useState(false);
  const [displayTasks, setDisplayTasks] = useState(tasks);
  const [showNewBatchModal, setShowNewBatchModal] = useState(false);
  const [newBatch, setNewBatch] = useState({
    batchId: "",
    productName: "",
    line: "Line A",
  });

  const handleOptimize = () => {
    optimizeSchedule();
    // Simulate reordering
    setTimeout(() => {
      const optimized = [...tasks].map(t => {
        if (t.id === "7") return { ...t, startHour: 16, status: "scheduled" as const }; // Move after BTH-003 (which is 11-16)
        if (t.id === "5") return { ...t, startHour: 18 };
        return t;
      });
      setDisplayTasks(optimized);
      setIsOptimized(true);
    }, 1500);
  };

  const handleCreateBatch = () => {
    if (!newBatch.batchId || !newBatch.productName) {
      toast.error("Please fill in all required fields");
      return;
    }

    const newTask: ProductionTask = {
      id: Math.random().toString(36).substr(2, 9),
      product: newBatch.productName,
      batch: newBatch.batchId,
      line: newBatch.line,
      startHour: 9, // Default start time
      duration: 4,  // Default duration
      status: "scheduled",
    };

    const updatedTasks = [...displayTasks, newTask];
    setDisplayTasks(updatedTasks);
    setShowNewBatchModal(false);
    setNewBatch({
      batchId: "",
      productName: "",
      line: "Line A",
    });
    toast.success("Batch Created", {
      description: `New production run ${newBatch.batchId} scheduled for ${newBatch.line}`,
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <MainLayout title="Production Planning" subtitle="Schedule and monitor production batches">
      <div className="space-y-6">
        {/* Header Actions */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4"
        >
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <Button variant="outline" size="icon" onClick={() => setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() - 1)))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{formatDate(currentDate)}</span>
            </div>
            <Button variant="outline" size="icon" onClick={() => setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() + 1)))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Button variant="outline" size="sm" className="flex-1 sm:flex-none">
              <Filter className="mr-2 h-4 w-4" />
              Filter
            </Button>
            <Button variant="outline" size="sm" className="flex-1 sm:flex-none">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "flex-1 sm:flex-none border-primary/50 text-primary hover:bg-primary/5",
                isOptimized && "bg-primary/10 border-primary"
              )}
              onClick={handleOptimize}
              disabled={isProcessing}
            >
              <Sparkles className={cn("mr-2 h-4 w-4", isProcessing && "animate-pulse")} />
              {isOptimized ? "Optimized" : "AI Optimize"}
            </Button>
            <Button variant="premium" size="sm" className="w-full sm:w-auto" onClick={() => setShowNewBatchModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New Batch
            </Button>
          </div>
        </motion.div>

        {/* Gantt Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="w-full overflow-hidden"
        >
          <Card variant="glass">
            <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <CardTitle className="text-lg font-semibold">Production Schedule</CardTitle>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {Object.entries(statusColors).map(([status]) => (
                    <div key={status} className="flex items-center gap-2">
                      <div className={cn("h-3 w-3 rounded-full", statusColors[status as keyof typeof statusColors].replace("bg-", "bg-").split(" ")[0])} />
                      <span className="text-xs text-muted-foreground capitalize">{status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto cursor-grab active:cursor-grabbing">
                <div className="min-w-[1200px]">
                  {/* Time Header */}
                  <div className="flex border-b border-border">
                    <div className="w-32 shrink-0 border-r border-border p-3">
                      <span className="text-sm font-medium text-muted-foreground">Lines</span>
                    </div>
                    <div className="flex flex-1">
                      {hours.map((hour) => (
                        <div
                          key={hour}
                          className="flex-1 border-r border-border/50 p-2 text-center last:border-r-0"
                        >
                          <span className="text-xs text-muted-foreground">
                            {hour.toString().padStart(2, "0")}:00
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Production Lines */}
                  {productionLines.map((line, lineIndex) => {
                    const lineTasks = displayTasks.filter((t) => t.line === line);
                    return (
                      <motion.div
                        key={line}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: lineIndex * 0.1 }}
                        className="flex border-b border-border/50 last:border-b-0"
                      >
                        <div className="flex w-32 shrink-0 items-center border-r border-border bg-card/50 p-3">
                          <span className="text-sm font-medium text-foreground">{line}</span>
                        </div>
                        <div className="relative flex-1 h-20">
                          {/* Hour grid lines */}
                          <div className="absolute inset-0 flex">
                            {hours.map((hour) => (
                              <div
                                key={hour}
                                className="flex-1 border-r border-border/20 last:border-r-0"
                              />
                            ))}
                          </div>
                          {/* Tasks */}
                          {lineTasks.map((task) => (
                            <motion.div
                              key={task.id}
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              whileHover={{ scale: 1.02, zIndex: 10 }}
                              className={cn(
                                "absolute top-2 bottom-2 rounded-lg border-2 cursor-move transition-shadow hover:shadow-lg",
                                statusColors[task.status]
                              )}
                              style={{
                                left: `${(task.startHour / 24) * 100}%`,
                                width: `${(task.duration / 24) * 100}%`,
                              }}
                            >
                              {isOptimized && task.id === "7" && (
                                <div className="absolute -top-1 -right-1 z-20">
                                  <Badge className="h-4 px-1 bg-primary text-[8px] border-none">AI FIX</Badge>
                                </div>
                              )}
                              <div className="flex h-full items-center gap-2 px-3">
                                <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <div className="flex-1 min-w-0">
                                  <p className={cn("text-xs font-medium truncate", statusTextColors[task.status])}>
                                    {task.product}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground truncate">
                                    {task.batch}
                                  </p>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Bottom Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Scheduled Batches", value: "12", change: "+2 from yesterday" },
            { label: "Line Utilization", value: "78%", change: "Above target" },
            { label: "On-Time Rate", value: "94%", change: "This week" },
            { label: "Changeovers Today", value: "6", change: "Est. 2.5 hrs downtime" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.1 }}
            >
              <Card variant="glass" className="p-4">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{stat.change}</p>
              </Card>
            </motion.div>
          ))}
        </div>

        {isOptimized && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-4 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
                    <Brain className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-primary">AI Optimization Applied</p>
                    <p className="text-muted-foreground text-xs">Delayed batch BTH-007 rescheduled to Line A; downtime reduced by 45 mins.</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => { setIsOptimized(false); setDisplayTasks(tasks); }}>Reset Schedule</Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* New Batch Modal */}
        <Dialog open={showNewBatchModal} onOpenChange={setShowNewBatchModal}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create New Production Batch</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="batch-id">Batch ID *</Label>
                <Input
                  id="batch-id"
                  value={newBatch.batchId}
                  onChange={(e) => setNewBatch({ ...newBatch, batchId: e.target.value })}
                  placeholder="e.g., B001"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="product-name">Product Name *</Label>
                <Input
                  id="product-name"
                  value={newBatch.productName}
                  onChange={(e) => setNewBatch({ ...newBatch, productName: e.target.value })}
                  placeholder="Enter product name"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="line">Production Line *</Label>
                <Select
                  value={newBatch.line}
                  onValueChange={(value) => setNewBatch({ ...newBatch, line: value })}
                >
                  <SelectTrigger id="line">
                    <SelectValue placeholder="Select production line" />
                  </SelectTrigger>
                  <SelectContent>
                    {productionLines.map((line) => (
                      <SelectItem key={line} value={line}>
                        {line}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewBatchModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateBatch}>Create Batch</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
