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
  X,
  User as UserIcon,
  DollarSign,
  BadgeIndianRupee,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface MaintenanceTask {
  id: string;
  equipment: string;
  type: "preventive" | "corrective" | "predictive";
  status: "requested" | "scheduled" | "in-progress" | "completed" | "rejected" | "overdue";
  priority: "high" | "medium" | "low";
  assignee: string;
  scheduled_date: string;
  estimated_duration: string;
  is_approved: boolean;
  rejection_reason?: string;
  equipment_name: string;
  started_at?: string;
  completed_at?: string;
}

interface Equipment {
  id: string;
  name: string;
  line: string;
  line_name: string;
  status: "running" | "idle" | "maintenance" | "breakdown";
  health: number;
  lastMaintenance: string;
  nextMaintenance: string;
  uptime: number;
}

const statusConfig = {
  requested: { label: "Requested", variant: "warning" as const, icon: Clock, color: "bg-warning" },
  scheduled: { label: "Scheduled", variant: "secondary" as const, icon: Calendar, color: "bg-secondary" },
  "in-progress": { label: "In Progress", variant: "info" as const, icon: Wrench, color: "bg-info" },
  completed: { label: "Completed", variant: "success" as const, icon: CheckCircle, color: "bg-success" },
  rejected: { label: "Rejected", variant: "destructive" as const, icon: X, color: "bg-destructive" },
  overdue: { label: "Overdue", variant: "destructive" as const, icon: AlertTriangle, color: "bg-destructive" },
  running: { label: "Running", variant: "success" as const, icon: CheckCircle, color: "bg-success" },
  idle: { label: "Idle", variant: "warning" as const, icon: Clock, color: "bg-warning" },
  maintenance: { label: "Maintenance", variant: "info" as const, icon: Wrench, color: "bg-info" },
  breakdown: { label: "Breakdown", variant: "destructive" as const, icon: AlertTriangle, color: "bg-destructive" },
  approved: { label: "Approved", variant: "success" as const, icon: CheckCircle, color: "bg-success" },
};

const priorityColors = {
  high: "text-destructive",
  medium: "text-warning",
  low: "text-muted-foreground",
};

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getEquipment, createEquipment, getMaintenanceTasks, createMaintenanceTask, updateMaintenanceTask, startMaintenanceTask, completeMaintenanceTask, approveMaintenanceTask, rejectMaintenanceTask } from "@/lib/api";
import { toast } from "sonner";
import { format } from "date-fns";

export default function Maintenance() {
  const queryClient = useQueryClient();

  // Queries
  const { data: equipment = [], isLoading: equipmentLoading } = useQuery({
    queryKey: ['equipment'],
    queryFn: async () => (await getEquipment()).data
  });

  const { data: maintenanceTasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['maintenance-tasks'],
    queryFn: async () => (await getMaintenanceTasks()).data
  });

  // Mutations
  const addTaskMutation = useMutation({
    mutationFn: createMaintenanceTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      setIsDialogOpen(false);
      toast.success("Task Added");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || "Failed to add task");
    }
  });

  const startTaskMutation = useMutation({
    mutationFn: startMaintenanceTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['equipment'] });
      toast.success("Task Started");
    }
  });

  const completeTaskMutation = useMutation({
    mutationFn: completeMaintenanceTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['equipment'] });
      toast.success("Task Completed. Awaiting Quality Approval.");
    }
  });

  const approveTaskMutation = useMutation({
    mutationFn: (data: {id: number, scheduled_date?: string, assignee?: string, estimated_duration?: string}) => 
      approveMaintenanceTask(data.id, data),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['equipment'] });
      toast.success(data.data.status || "Approved");
      setApprovingTask(null);
    }
  });

  const [approvingTask, setApprovingTask] = useState<any>(null);
  const [approvalData, setApprovalData] = useState({
    scheduled_date: new Date().toISOString().slice(0, 16),
    assignee: "",
    estimated_duration: "1h",
    technician_name: "",
    technician_fee: "",
  });

  const rejectTaskMutation = useMutation({
    mutationFn: (id: string) => rejectMaintenanceTask(parseInt(id), "Request not feasible at this time"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      toast.success("Request Rejected");
    }
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ id, date }: { id: number, date: string }) => updateMaintenanceTask(id, { scheduled_date: date }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      toast.success("Schedule Updated");
      setRescheduleTask(null);
    }
  });

  const { user } = useAuth();
  const isQualityUser = user?.role === 'quality';
  const isProductionUser = user?.role === 'production';
  const isAdmin = user?.role === 'admin';
  const canApprove = isQualityUser || isAdmin;

  const [rescheduleTask, setRescheduleTask] = useState<{id: number, date: string} | null>(null);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    equipment: "",
    task_type: "preventive",
    priority: "medium",
    assignee: "",
    scheduled_date: new Date().toISOString().slice(0, 16),
    estimated_duration: "1h",
    amount: "0",
  });

  const stats = {
    totalEquipment: equipment.length,
    running: equipment.filter((e: any) => e.status === "running").length,
    avgHealth: equipment.length > 0 ? Math.round(equipment.reduce((sum: number, e: any) => sum + (e.health || 0), 0) / equipment.length) : 100,
    pendingTasks: maintenanceTasks.filter((t: any) => t.status !== "completed").length,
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
                            <span className="text-xs text-muted-foreground ml-2">({eq.line_name})</span>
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
            <Card variant="glass" className="h-full min-h-[500px]">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold">Maintenance Center</CardTitle>
                  {!isProductionUser && (
                    <Button variant="premium" size="sm" onClick={() => setIsDialogOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" />
                      {isQualityUser ? "Schedule Maintenance" : "Request Maintenance"}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <Tabs defaultValue="scheduled" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-muted/20 mb-4">
                    <TabsTrigger value="scheduled" className="text-xs">Scheduled Tasks</TabsTrigger>
                    <TabsTrigger value="requested" className="text-xs relative">
                      Requests
                      {maintenanceTasks.filter((t: any) => t.status === 'requested').length > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] text-destructive-foreground font-bold animate-pulse">
                          {maintenanceTasks.filter((t: any) => t.status === 'requested').length}
                        </span>
                      )}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="scheduled" className="mt-0 space-y-3">
                    {maintenanceTasks.filter((t: any) => t.status !== 'requested').length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground text-sm italic">
                        No scheduled maintenance tasks found.
                      </div>
                    ) : (
                      maintenanceTasks
                        .filter((t: any) => t.status !== 'requested')
                        .map((task: any, index: number) => (
                          <TaskItem 
                            key={task.id} 
                            task={task} 
                            index={index}
                            canApprove={canApprove}
                            isProductionUser={isProductionUser}
                            isQualityUser={isQualityUser}
                            isAdmin={isAdmin}
                            setRescheduleTask={setRescheduleTask}
                            setApprovingTask={setApprovingTask}
                            setApprovalData={setApprovalData}
                            rejectTaskMutation={rejectTaskMutation}
                            startTaskMutation={startTaskMutation}
                            completeTaskMutation={completeTaskMutation}
                          />
                        ))
                    )}
                  </TabsContent>

                  <TabsContent value="requested" className="mt-0 space-y-3">
                    {maintenanceTasks.filter((t: any) => t.status === 'requested').length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground text-sm italic">
                        No pending maintenance requests.
                      </div>
                    ) : (
                      maintenanceTasks
                        .filter((t: any) => t.status === 'requested')
                        .map((task: any, index: number) => (
                          <TaskItem 
                            key={task.id} 
                            task={task} 
                            index={index}
                            canApprove={canApprove}
                            isProductionUser={isProductionUser}
                            isQualityUser={isQualityUser}
                            isAdmin={isAdmin}
                            setRescheduleTask={setRescheduleTask}
                            setApprovingTask={setApprovingTask}
                            setApprovalData={setApprovalData}
                            rejectTaskMutation={rejectTaskMutation}
                            startTaskMutation={startTaskMutation}
                            completeTaskMutation={completeTaskMutation}
                          />
                        ))
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-xl border-border/50">
          <DialogHeader>
            <DialogTitle>{isQualityUser ? "Schedule Maintenance" : "Request Maintenance"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Equipment</Label>
              <Select onValueChange={(v) => setNewTask({...newTask, equipment: v})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Equipment" />
                </SelectTrigger>
                <SelectContent>
                  {equipment.map((e: any) => (
                    <SelectItem key={e.id} value={e.id.toString()}>
                      {e.name} ({e.line_name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={newTask.task_type} onValueChange={(v) => setNewTask({...newTask, task_type: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="preventive">Preventive</SelectItem>
                    <SelectItem value="corrective">Corrective</SelectItem>
                    <SelectItem value="predictive">Predictive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={newTask.priority} onValueChange={(v) => setNewTask({...newTask, priority: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Assignee</Label>
                <Input 
                  placeholder="Manager Name" 
                  value={newTask.assignee}
                  onChange={(e) => setNewTask({...newTask, assignee: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Amount</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <Input 
                    type="number"
                    placeholder="0.00" 
                    className="pl-9"
                    value={newTask.amount}
                    onChange={(e) => setNewTask({...newTask, amount: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
              <Label>Date & Time</Label>
              <div className="relative">
                <Input 
                  type="datetime-local" 
                  value={newTask.scheduled_date}
                  onChange={(e) => setNewTask({...newTask, scheduled_date: e.target.value})}
                  onClick={(e) => e.currentTarget.showPicker()}
                  className="pl-10 text-white cursor-pointer"
                />
                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              </div>
              </div>
              <div className="space-y-2">
                <Label>Duration</Label>
                <Input 
                  placeholder="e.g. 1h 30m" 
                  value={newTask.estimated_duration}
                  onChange={(e) => setNewTask({...newTask, estimated_duration: e.target.value})}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button variant="premium" onClick={() => addTaskMutation.mutate(newTask)}>Add Task</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!rescheduleTask} onOpenChange={(open) => !open && setRescheduleTask(null)}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-xl border-border/50">
          <DialogHeader>
            <DialogTitle>Update Schedule</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label>New Date & Time</Label>
              <div className="relative">
                <Input 
                  type="datetime-local" 
                  value={rescheduleTask?.date || ""}
                  onChange={(e) => setRescheduleTask(prev => prev ? {...prev, date: e.target.value} : null)}
                  onClick={(e) => e.currentTarget.showPicker()}
                  className="pl-10 cursor-pointer"
                />
                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRescheduleTask(null)}>Cancel</Button>
            <Button variant="premium" onClick={() => rescheduleTask && rescheduleMutation.mutate(rescheduleTask)}>
              Update Time
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!approvingTask} onOpenChange={(open) => !open && setApprovingTask(null)}>
        <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto bg-card/95 backdrop-blur-xl border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-success" />
              Approve & Schedule Maintenance
            </DialogTitle>
          </DialogHeader>

          {/* Equipment summary */}
          {approvingTask && (
            <div className="p-3 rounded-lg bg-muted/40 border border-border/40 text-sm">
              <span className="text-muted-foreground">Equipment: </span>
              <span className="font-semibold text-foreground">{approvingTask.equipment_name}</span>
              <span className="mx-2 text-muted-foreground">•</span>
              <span className="capitalize text-muted-foreground">{approvingTask.task_type}</span>
              <span className={`ml-2 text-xs font-semibold px-1.5 py-0.5 rounded ${
                approvingTask.priority === 'high' ? 'bg-destructive/10 text-destructive' :
                approvingTask.priority === 'medium' ? 'bg-warning/10 text-warning' :
                'bg-muted text-muted-foreground'
              }`}>
                {approvingTask.priority}
              </span>
            </div>
          )}

          <div className="space-y-3 pt-1">
            {/* Row 1: Date + Duration side by side */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Scheduled Date & Time *</Label>
                <div className="relative">
                  <Input
                    type="datetime-local"
                    value={approvalData.scheduled_date}
                    onChange={(e) => setApprovalData({...approvalData, scheduled_date: e.target.value})}
                    onClick={(e) => e.currentTarget.showPicker()}
                    className="pl-9 text-sm cursor-pointer"
                  />
                  <Calendar className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Estimated Duration</Label>
                <Input
                  placeholder="e.g. 2h 30m"
                  value={approvalData.estimated_duration}
                  onChange={(e) => setApprovalData({...approvalData, estimated_duration: e.target.value})}
                  className="text-sm"
                />
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-border/50 pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
                <UserIcon className="h-3.5 w-3.5" />
                Technician Assignment
              </p>

              {/* Assignee */}
              <div className="space-y-1.5 mb-3">
                <Label className="text-xs">Assignee (internal username / ref)</Label>
                <Input
                  placeholder="e.g. maint_team_lead"
                  value={approvalData.assignee}
                  onChange={(e) => setApprovalData({...approvalData, assignee: e.target.value})}
                  className="text-sm"
                />
              </div>

              {/* Technician Name + Fee side by side */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Technician Full Name</Label>
                  <div className="relative">
                    <UserIcon className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="e.g. John Smith"
                      className="pl-8 text-sm"
                      value={approvalData.technician_name}
                      onChange={(e) => setApprovalData({...approvalData, technician_name: e.target.value})}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Technician Fee ($)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      className="pl-8 text-sm"
                      value={approvalData.technician_fee}
                      onChange={(e) => setApprovalData({...approvalData, technician_fee: e.target.value})}
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground">Agreed fee for this job</p>
                </div>
              </div>
            </div>

            {/* Live preview */}
            {(approvalData.technician_name || approvalData.technician_fee) && (
              <div className="p-3 rounded-lg bg-success/10 border border-success/20 text-sm flex items-center gap-3">
                <CheckCircle className="h-4 w-4 text-success shrink-0" />
                <span className="text-foreground">
                  {approvalData.technician_name && <strong>{approvalData.technician_name}</strong>}
                  {approvalData.technician_name && approvalData.technician_fee && <span className="text-muted-foreground mx-1.5">—</span>}
                  {approvalData.technician_fee && (
                    <strong className="text-success">${parseFloat(approvalData.technician_fee || '0').toFixed(2)} fee</strong>
                  )}
                </span>
              </div>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button variant="ghost" onClick={() => setApprovingTask(null)}>Cancel</Button>
            <Button variant="premium" onClick={() => approveTaskMutation.mutate({ id: approvingTask.id, ...approvalData })}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Approve & Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}

const TaskItem = ({ 
  task, 
  index, 
  canApprove, 
  isProductionUser, 
  isQualityUser,
  isAdmin, 
  setRescheduleTask, 
  setApprovingTask, 
  setApprovalData, 
  rejectTaskMutation, 
  startTaskMutation, 
  completeTaskMutation 
}: any) => {
  const StatusIcon = statusConfig[task.status as keyof typeof statusConfig]?.icon || Wrench;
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
        task.status === "overdue" && "bg-destructive/10 text-destructive",
        task.status === "requested" && "bg-warning/10 text-warning"
      )}>
        <StatusIcon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="font-medium text-foreground">{task.equipment_name}</span>
          <Badge variant={statusConfig[task.status as keyof typeof statusConfig]?.variant || "secondary"}>
            {statusConfig[task.status as keyof typeof statusConfig]?.label || task.status}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="capitalize">{task.task_type}</span>
          <span>•</span>
          <span className={priorityColors[task.priority as keyof typeof priorityColors]}>{task.priority} priority</span>
           {task.scheduled_date && (
             <>
               <span>•</span>
               <span>{format(new Date(task.scheduled_date), "MMM d, h:mm a")}</span>
             </>
           )}
           {task.estimated_duration && (
             <>
               <span>•</span>
               <span>{task.estimated_duration}</span>
             </>
           )}
        </div>
        {task.assignee && (
          <p className="text-xs text-muted-foreground mt-1">
            Assigned to: <span className="text-foreground">{task.assignee}</span>
          </p>
        )}
        {(task.technician_name || task.technician_fee || (task.amount && task.amount > 0)) && (
          <div className="flex items-center gap-3 mt-1.5 p-2 rounded-md bg-primary/5 border border-primary/15">
            {task.technician_name ? (
              <span className="text-xs text-foreground flex items-center gap-1">
                <UserIcon className="h-3 w-3 text-primary" />
                {task.technician_name}
              </span>
            ) : task.amount && task.amount > 0 ? (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                Est. Cost
              </span>
            ) : null}
            
            {(task.technician_fee || (task.amount && task.amount > 0)) && (
              <span className="text-xs font-semibold text-success flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                {task.technician_fee_display || (task.amount ? `$${parseFloat(task.amount).toFixed(2)}` : "0.00")}
              </span>
            )}
          </div>
        )}
        {task.description && (
          <p className="text-xs text-muted-foreground mt-1 italic">
            "{task.description}"
          </p>
        )}
        <div className="flex flex-wrap gap-2 mt-3">
          {task.status === "scheduled" && canApprove && (
            <Button 
              size="sm" 
              variant="outline" 
              className="h-7 text-xs" 
              onClick={() => setRescheduleTask({ id: parseInt(task.id), date: task.scheduled_date.slice(0, 16) })}
            >
              Edit Time
            </Button>
          )}
          {task.status === "requested" && canApprove && (
            <>
              <Button 
                size="sm" 
                variant="success" 
                className="h-7 text-xs" 
                onClick={() => {
                  setApprovingTask(task);
                  setApprovalData({
                    scheduled_date: new Date().toISOString().slice(0, 16),
                    assignee: task.assignee || "",
                    estimated_duration: task.estimated_duration || "1h",
                    technician_name: task.technician_name || "",
                    technician_fee: task.technician_fee ? String(task.technician_fee) : "",
                  });
                }}
              >
                Approve & Schedule
              </Button>
              <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => rejectTaskMutation.mutate(task.id)}>Reject</Button>
            </>
          )}
          {task.status === "scheduled" && (isProductionUser || isQualityUser || isAdmin) && (
            <Button size="sm" className="h-7 text-xs" onClick={() => startTaskMutation.mutate(task.id)}>Start Work</Button>
          )}
          {task.status === "in-progress" && (isProductionUser || isQualityUser || isAdmin) && (
            <Button size="sm" variant="success" className="h-7 text-xs" onClick={() => completeTaskMutation.mutate(task.id)}>Complete</Button>
          )}
          {task.status === "completed" && !task.is_approved && (
            <span className="text-[10px] text-warning italic">Pending Quality Approval</span>
          )}
          {(task.status === "completed" || task.is_approved) && task.started_at && task.completed_at && (
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>Duration: {Math.floor((new Date(task.completed_at).getTime() - new Date(task.started_at).getTime()) / 60000)} mins</span>
            </div>
          )}
          {task.status === "rejected" && (
            <p className="text-[10px] text-destructive italic">Reason: {task.rejection_reason}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
};
