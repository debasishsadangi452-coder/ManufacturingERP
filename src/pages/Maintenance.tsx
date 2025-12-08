import { useState } from "react";
import { motion } from "framer-motion";
import {
  Wrench,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock,
  Plus,
  Filter,
  Settings,
  Zap,
  Activity,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface MaintenanceTask {
  id: string;
  equipment: string;
  type: "preventive" | "corrective" | "predictive";
  status: "scheduled" | "in-progress" | "completed" | "overdue";
  priority: "high" | "medium" | "low";
  assignee: string;
  scheduledDate: string;
  estimatedDuration: string;
}

interface Equipment {
  id: string;
  name: string;
  line: string;
  status: "running" | "idle" | "maintenance" | "breakdown";
  health: number;
  lastMaintenance: string;
  nextMaintenance: string;
  uptime: number;
}

const maintenanceTasks: MaintenanceTask[] = [
  { id: "1", equipment: "Filling Line A", type: "preventive", status: "scheduled", priority: "medium", assignee: "Mike Johnson", scheduledDate: "2024-02-20", estimatedDuration: "2 hours" },
  { id: "2", equipment: "Carbonation Unit", type: "corrective", status: "in-progress", priority: "high", assignee: "Sarah Williams", scheduledDate: "2024-02-18", estimatedDuration: "4 hours" },
  { id: "3", equipment: "Labeling Machine B", type: "preventive", status: "completed", priority: "low", assignee: "Tom Davis", scheduledDate: "2024-02-15", estimatedDuration: "1 hour" },
  { id: "4", equipment: "Conveyor Belt C", type: "predictive", status: "overdue", priority: "high", assignee: "John Smith", scheduledDate: "2024-02-10", estimatedDuration: "3 hours" },
  { id: "5", equipment: "Bottle Washer", type: "preventive", status: "scheduled", priority: "medium", assignee: "Lisa Chen", scheduledDate: "2024-02-22", estimatedDuration: "2 hours" },
];

const equipment: Equipment[] = [
  { id: "1", name: "Filling Line A", line: "Line A", status: "running", health: 92, lastMaintenance: "2024-01-15", nextMaintenance: "2024-02-20", uptime: 98.5 },
  { id: "2", name: "Filling Line B", line: "Line B", status: "running", health: 88, lastMaintenance: "2024-01-20", nextMaintenance: "2024-02-25", uptime: 96.2 },
  { id: "3", name: "Carbonation Unit", line: "Shared", status: "maintenance", health: 65, lastMaintenance: "2024-01-10", nextMaintenance: "2024-02-18", uptime: 89.0 },
  { id: "4", name: "Labeling Machine A", line: "Line A", status: "running", health: 95, lastMaintenance: "2024-02-01", nextMaintenance: "2024-03-01", uptime: 99.1 },
  { id: "5", name: "Conveyor Belt C", line: "Line C", status: "breakdown", health: 45, lastMaintenance: "2024-01-05", nextMaintenance: "2024-02-10", uptime: 78.5 },
  { id: "6", name: "Bottle Washer", line: "Shared", status: "idle", health: 85, lastMaintenance: "2024-01-25", nextMaintenance: "2024-02-22", uptime: 94.0 },
];

const statusConfig = {
  scheduled: { label: "Scheduled", variant: "secondary" as const, icon: Calendar },
  "in-progress": { label: "In Progress", variant: "info" as const, icon: Wrench },
  completed: { label: "Completed", variant: "success" as const, icon: CheckCircle },
  overdue: { label: "Overdue", variant: "destructive" as const, icon: AlertTriangle },
  running: { label: "Running", color: "bg-success" },
  idle: { label: "Idle", color: "bg-warning" },
  maintenance: { label: "Maintenance", color: "bg-info" },
  breakdown: { label: "Breakdown", color: "bg-destructive" },
};

const priorityColors = {
  high: "text-destructive",
  medium: "text-warning",
  low: "text-muted-foreground",
};

export default function Maintenance() {
  const stats = {
    totalEquipment: equipment.length,
    running: equipment.filter((e) => e.status === "running").length,
    avgHealth: Math.round(equipment.reduce((sum, e) => sum + e.health, 0) / equipment.length),
    pendingTasks: maintenanceTasks.filter((t) => t.status !== "completed").length,
  };

  return (
    <MainLayout title="Machine & Maintenance" subtitle="Monitor equipment health and maintenance schedules">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Equipment", value: stats.totalEquipment, icon: Settings, variant: "default" as const },
            { label: "Running", value: stats.running, icon: Zap, variant: "success" as const },
            { label: "Avg. Health", value: `${stats.avgHealth}%`, icon: Activity, variant: "primary" as const },
            { label: "Pending Tasks", value: stats.pendingTasks, icon: Wrench, variant: "warning" as const },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                  </div>
                  <div className={cn(
                    "rounded-xl p-3",
                    stat.variant === "default" && "bg-muted/50 text-muted-foreground",
                    stat.variant === "success" && "bg-success/10 text-success",
                    stat.variant === "primary" && "bg-primary/10 text-primary",
                    stat.variant === "warning" && "bg-warning/10 text-warning",
                  )}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Equipment Health */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card variant="glass" className="h-full">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold">Equipment Status</CardTitle>
                  <Button variant="outline" size="sm">
                    <Filter className="mr-2 h-4 w-4" />
                    Filter
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {equipment.map((eq, index) => (
                    <motion.div
                      key={eq.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-center gap-4 rounded-lg border border-border/50 bg-card/50 p-4"
                    >
                      <div className={cn(
                        "h-3 w-3 rounded-full shrink-0",
                        statusConfig[eq.status].color
                      )} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <span className="font-medium text-foreground">{eq.name}</span>
                            <span className="text-xs text-muted-foreground ml-2">({eq.line})</span>
                          </div>
                          <Badge variant="glass" className="capitalize">{eq.status}</Badge>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex-1">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="text-muted-foreground">Health</span>
                              <span className={cn(
                                "font-medium",
                                eq.health >= 80 && "text-success",
                                eq.health >= 60 && eq.health < 80 && "text-warning",
                                eq.health < 60 && "text-destructive"
                              )}>
                                {eq.health}%
                              </span>
                            </div>
                            <Progress
                              value={eq.health}
                              className={cn(
                                "h-1.5",
                                eq.health >= 80 && "[&>div]:bg-success",
                                eq.health >= 60 && eq.health < 80 && "[&>div]:bg-warning",
                                eq.health < 60 && "[&>div]:bg-destructive"
                              )}
                            />
                          </div>
                          <div className="text-right text-xs">
                            <p className="text-muted-foreground">Uptime</p>
                            <p className="font-medium text-foreground">{eq.uptime}%</p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Maintenance Tasks */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card variant="glass" className="h-full">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold">Maintenance Schedule</CardTitle>
                  <Button variant="premium" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Task
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {maintenanceTasks.map((task, index) => {
                    const StatusIcon = statusConfig[task.status].icon;
                    return (
                      <motion.div
                        key={task.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="flex items-start gap-3 rounded-lg border border-border/50 bg-card/50 p-4"
                      >
                        <div className={cn(
                          "rounded-lg p-2 shrink-0",
                          task.status === "scheduled" && "bg-secondary text-muted-foreground",
                          task.status === "in-progress" && "bg-info/10 text-info",
                          task.status === "completed" && "bg-success/10 text-success",
                          task.status === "overdue" && "bg-destructive/10 text-destructive"
                        )}>
                          <StatusIcon className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-foreground">{task.equipment}</span>
                            <Badge variant={statusConfig[task.status].variant}>
                              {statusConfig[task.status].label}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="capitalize">{task.type}</span>
                            <span>•</span>
                            <span className={priorityColors[task.priority]}>{task.priority} priority</span>
                            <span>•</span>
                            <span>{task.scheduledDate}</span>
                            <span>•</span>
                            <span>{task.estimatedDuration}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Assigned to: <span className="text-foreground">{task.assignee}</span>
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </MainLayout>
  );
}
