import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  Download,
  Search,
  MoreVertical,
  Cpu,
  GanttChartSquare,
  ShieldAlert,
  ArrowRight,
  Info,
  Package,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getEquipment, 
  createEquipment, 
  getMaintenanceTasks, 
  createMaintenanceTask, 
  updateMaintenanceTask, 
  startMaintenanceTask, 
  completeMaintenanceTask, 
  approveMaintenanceTask, 
  rejectMaintenanceTask,
  deleteMaintenanceTask
} from "@/lib/api";
import { toast } from "sonner";
import { format } from "date-fns";

const statusConfig: Record<string, any> = {
  requested: { label: "Requested", variant: "warning", icon: Clock, color: "bg-amber-500" },
  scheduled: { label: "Scheduled", variant: "secondary", icon: Calendar, color: "bg-blue-500" },
  "in-progress": { label: "In Progress", variant: "info", icon: Wrench, color: "bg-blue-600" },
  completed: { label: "Completed", variant: "success", icon: CheckCircle, color: "bg-emerald-500" },
  rejected: { label: "Rejected", variant: "destructive", icon: X, color: "bg-rose-500" },
  overdue: { label: "Overdue", variant: "destructive", icon: AlertTriangle, color: "bg-rose-600" },
  running: { label: "Running", variant: "success", icon: CheckCircle, color: "bg-emerald-500" },
  idle: { label: "Idle", variant: "warning", icon: Clock, color: "bg-amber-500" },
  maintenance: { label: "Maintenance", variant: "info", icon: Wrench, color: "bg-blue-600" },
  breakdown: { label: "Breakdown", variant: "destructive", icon: AlertTriangle, color: "bg-rose-600" },
  approved: { label: "Approved", variant: "success", icon: CheckCircle, color: "bg-emerald-500" },
};

const getStatusConfig = (status: string) => statusConfig[status] || { label: status, variant: "secondary", icon: Info, color: "bg-slate-400" };

export default function Maintenance() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("assets");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [approvingTask, setApprovingTask] = useState<any>(null);
  
  const [approvalData, setApprovalData] = useState({
    scheduled_date: new Date().toISOString().slice(0, 16),
    assignee: "",
    estimated_duration: "1h",
    technician_name: "",
    technician_fee: "",
  });

  const [newTask, setNewTask] = useState({
    equipment: "",
    task_type: "preventive",
    priority: "medium",
    assignee: "",
    scheduled_date: new Date().toISOString().slice(0, 16),
    estimated_duration: "1h",
    amount: "0",
  });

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
      toast.success("Maintenance Sequence Requisitioned");
    }
  });

  const startTaskMutation = useMutation({
    mutationFn: startMaintenanceTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['equipment'] });
      toast.success("Intervention Cycle Started");
    }
  });

  const completeTaskMutation = useMutation({
    mutationFn: completeMaintenanceTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['equipment'] });
      toast.success("Work Logged. Awaiting Verification.");
    }
  });

  const rejectTaskMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => rejectMaintenanceTask(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance-tasks"] });
      toast.success("Intervention rejected");
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: number) => deleteMaintenanceTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenance-tasks"] });
      toast.success("Sequence terminated");
    },
    onError: () => toast.error("Deployment protected - cannot delete"),
  });

  const approveTaskMutation = useMutation({
    mutationFn: (data: any) => approveMaintenanceTask(data.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['equipment'] });
      toast.success("Intervention Authorized");
      setApprovingTask(null);
    }
  });

  const stats = {
    totalAssets: equipment.length,
    activeRuntime: equipment.filter((e: any) => e.status === "running").length,
    fleetHealth: equipment.length > 0 ? Math.round(equipment.reduce((sum: number, e: any) => sum + (e.health || 0), 0) / equipment.length) : 100,
    criticalRequests: maintenanceTasks.filter((t: any) => t.status === "requested" && t.priority === "high").length,
  };

  const handleExport = () => {
    const rows = [
      ["ID", "Asset Name", "Operational Line", "Status", "Health (%)", "Uptime (%)"],
      ...equipment.map((eq: any) => [
        eq.id, eq.name, eq.line_name, eq.status, eq.health, eq.uptime,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "asset_telemetry_export.csv"; a.click();
    toast.success("Asset Telemetry Exported");
  };

  const filteredEquipment = equipment.filter((eq: any) =>
    eq.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (eq.line_name || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <MainLayout title="Maintenance" subtitle="Equipment health, service schedules, and work orders">
      <div className="space-y-8 pb-20">
        
        {/* Asset Stats */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Critical Assets", value: stats.totalAssets, icon: Cpu, trend: "Stable", trendColor: "text-blue-500" },
            { label: "Active Runtime", value: `${stats.activeRuntime}/${stats.totalAssets}`, icon: Zap, trend: "Optimal", trendColor: "text-emerald-500" },
            { label: "Fleet Health", value: `${stats.fleetHealth}%`, icon: Activity, trend: "-0.4%", trendColor: "text-rose-500" },
            { label: "Open Requisitions", value: stats.criticalRequests, icon: AlertTriangle, trend: "Priority", trendColor: "text-amber-500" },
          ].map((stat, index) => (
            <motion.div 
              key={stat.label} 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="relative group overflow-hidden hover:border-blue-500/50 transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground text-slate-400">{stat.label}</p>
                      <h3 className="kpi-value text-slate-900 dark:text-white">{stat.value}</h3>
                      <p className={cn("text-[10px] font-bold uppercase", stat.trendColor)}>
                        {stat.trend} <span className="text-slate-400">indicator</span>
                      </p>
                    </div>
                    <div className="h-12 w-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center group-hover:rotate-12 transition-transform duration-500">
                      <stat.icon className="h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Operational Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
           <div className="flex flex-wrap items-center gap-4">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  placeholder="Search Asset or Line..." 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                  className="pl-12 h-11 bg-slate-100 dark:bg-slate-950 border-transparent rounded-xl text-xs font-bold"
                />
              </div>

              <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
                {[
                  { id: "assets", label: "Assets", icon: Settings },
                  { id: "tasks", label: "Schedule", icon: Calendar },
                  { id: "requests", label: "Requests", icon: Clock },
                ].map((tab) => (
                  <Button 
                    key={tab.id} 
                    variant={activeTab === tab.id ? "default" : "ghost"} 
                    size="sm" 
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "rounded-lg px-4 h-9 text-[11px] font-semibold uppercase tracking-wider transition-all",
                      activeTab === tab.id ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-500"
                    )}
                  >
                    <tab.icon className="h-3.5 w-3.5 mr-2" />
                    {tab.label}
                    {tab.id === "requests" && stats.criticalRequests > 0 && (
                      <span className="ml-2 bg-rose-500 text-white text-[8px] px-1.5 py-0.5 rounded-full font-semibold animate-pulse">
                        {maintenanceTasks.filter((t: any) => t.status === 'requested').length}
                      </span>
                    )}
                  </Button>
                ))}
              </div>
           </div>

           <div className="flex items-center gap-3">
             <Button 
              variant="outline" 
              className="h-11 px-6 rounded-xl border-blue-100 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 font-semibold text-[10px] uppercase tracking-[0.2em] hover:bg-blue-50 dark:hover:bg-blue-900/20"
              onClick={handleExport}
             >
                <Download className="mr-2 h-4 w-4" /> Export
             </Button>
             <Button 
              className="h-11 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm font-semibold text-[10px] uppercase tracking-[0.2em]"
              onClick={() => setIsDialogOpen(true)}
             >
                <Plus className="mr-2 h-4 w-4" /> Requisition
             </Button>
          </div>
        </div>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {activeTab === "assets" && (
            <motion.div 
              key="assets-grid"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
            >
              {filteredEquipment.map((eq: any) => {
                const config = getStatusConfig(eq.status);
                return (
                  <Card key={eq.id} variant="glass" className="group overflow-hidden hover:border-blue-500/30 transition-all duration-300">
                    <CardHeader className="p-6 bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-2xl bg-white dark:bg-slate-950 border border-blue-50 dark:border-blue-900/30 flex items-center justify-center text-blue-600 shadow-sm">
                            <Settings className="h-6 w-6" />
                          </div>
                          <div className="space-y-0.5">
                            <CardTitle className="text-base font-semibold tracking-tight text-slate-900 dark:text-white uppercase">{eq.name}</CardTitle>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{eq.line_name}</p>
                          </div>
                        </div>
                        <div className={cn("px-2 py-1 rounded-lg text-[9px] font-semibold uppercase border", config.color.replace('bg-', 'text-').replace('500', '600'), config.color.replace('bg-', 'bg-').replace('500', '500/10'), config.color.replace('bg-', 'border-').replace('500', '500/20'))}>
                          {config.label}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                       <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs font-medium text-muted-foreground">
                             <span className="text-slate-400">Mechanical Health</span>
                             <span className={cn(
                               eq.health >= 80 ? "text-emerald-500" : eq.health >= 60 ? "text-amber-500" : "text-rose-500"
                             )}>{eq.health}%</span>
                          </div>
                          <Progress value={eq.health} className={cn("h-1.5", eq.health >= 80 ? "[&>div]:bg-emerald-500" : eq.health >= 60 ? "[&>div]:bg-amber-500" : "[&>div]:bg-rose-500")} />
                       </div>

                       <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                             <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest">Global Uptime</p>
                             <p className="text-lg font-semibold text-slate-900 dark:text-white">{eq.uptime}%</p>
                          </div>
                          <div className="space-y-1">
                             <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest">Next Service</p>
                             <p className="text-sm font-semibold text-blue-600 uppercase">{eq.nextMaintenance ? format(new Date(eq.nextMaintenance), "MMM d") : "Pending"}</p>
                          </div>
                       </div>
                    </CardContent>
                    <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-900/50 border-t border-blue-50 dark:border-blue-900/10 gap-2">
                       <Button variant="ghost" className="flex-1 h-9 rounded-xl font-semibold text-[10px] uppercase tracking-widest text-slate-500 hover:text-blue-600">
                          Telemetry
                       </Button>
                       <Button variant="ghost" className="flex-1 h-9 rounded-xl font-semibold text-[10px] uppercase tracking-widest text-slate-500 hover:text-blue-600">
                          History
                       </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </motion.div>
          )}

          {activeTab !== "assets" && (
            <motion.div 
              key="tasks-grid"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              <Card variant="glass" className="overflow-hidden border-none shadow-none">
                <CardContent className="p-0 overflow-x-auto">
                   <div className="min-w-[1000px]">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Sequence Target</th>
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Intervention Type</th>
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-center">Priority</th>
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Operational State</th>
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Execution Window</th>
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                          {maintenanceTasks
                            .filter(t => activeTab === 'tasks' ? t.status !== 'requested' : t.status === 'requested')
                            .map((task: any) => {
                              const config = getStatusConfig(task.status);
                              return (
                                <motion.tr key={task.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors group">
                                   <td className="px-6 py-5">
                                      <div className="flex flex-col">
                                        <span className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{task.equipment_name}</span>
                                        <span className="text-[9px] font-bold text-blue-600/60 uppercase tracking-widest">REF: MAINT-{task.id}</span>
                                      </div>
                                   </td>
                                   <td className="px-6 py-5">
                                      <Badge variant="glass" className="h-5 px-2 text-[9px] font-semibold uppercase">{task.task_type}</Badge>
                                   </td>
                                   <td className="px-6 py-5 text-center">
                                      <Badge variant={task.priority === 'high' ? 'destructive' : 'glass'} className="h-4 px-1.5 text-[8px] font-semibold">
                                        {task.priority}
                                      </Badge>
                                   </td>
                                   <td className="px-6 py-5">
                                      <div className={cn(
                                        "inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border",
                                        config.color.replace('bg-', 'text-').replace('500', '600'), config.color.replace('bg-', 'bg-').replace('500', '500/10'), config.color.replace('bg-', 'border-').replace('500', '500/20')
                                      )}>
                                        <config.icon className="mr-1.5 h-3 w-3" />
                                        {config.label}
                                      </div>
                                   </td>
                                   <td className="px-6 py-5">
                                      <div className="flex flex-col">
                                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-tight">
                                          {task.scheduled_date ? format(new Date(task.scheduled_date), "MMM d, HH:mm") : "ASAP"}
                                        </span>
                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Duration: {task.estimated_duration}</span>
                                      </div>
                                   </td>
                                   <td className="px-6 py-5 text-right">
                                      <div className="flex items-center justify-end gap-2">
                                         {task.status === 'requested' && (
                                           <Button 
                                            size="sm" 
                                            className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                            onClick={() => {
                                              setApprovingTask(task);
                                              setApprovalData({
                                                scheduled_date: new Date().toISOString().slice(0, 16),
                                                assignee: task.assignee || "",
                                                estimated_duration: task.estimated_duration || "1h",
                                                technician_name: "",
                                                technician_fee: "",
                                              });
                                            }}
                                           >
                                             Authorize
                                           </Button>
                                         )}
                                         {task.status === 'scheduled' && (
                                           <Button 
                                            size="sm" 
                                            className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                            onClick={() => startTaskMutation.mutate(task.id)}
                                           >
                                             Initiate
                                           </Button>
                                         )}
                                         {task.status === 'in-progress' && (
                                           <Button 
                                            size="sm" 
                                            className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                            onClick={() => completeTaskMutation.mutate(task.id)}
                                           >
                                             Finish
                                           </Button>
                                         )}
                                         <DropdownMenu>
                                           <DropdownMenuTrigger asChild>
                                             <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600 transition-colors">
                                               <MoreVertical className="h-4 w-4" />
                                             </Button>
                                           </DropdownMenuTrigger>
                                           <DropdownMenuContent align="end" className="w-48 bg-slate-900 border-blue-900/20 text-white">
                                             <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-widest text-blue-400">Sequence Controls</DropdownMenuLabel>
                                             <DropdownMenuSeparator className="bg-blue-900/20" />
                                             <DropdownMenuItem className="text-xs font-semibold uppercase hover:bg-white/5 transition-colors cursor-pointer" onClick={() => toast.info("Full technical history coming soon")}>
                                               View History
                                             </DropdownMenuItem>
                                             <DropdownMenuItem className="text-xs font-semibold uppercase hover:bg-white/5 transition-colors cursor-pointer" onClick={() => toast.info("Diagnostic report pending")}>
                                               Technical Specs
                                             </DropdownMenuItem>
                                             <DropdownMenuSeparator className="bg-blue-900/20" />
                                             <DropdownMenuItem 
                                               className="text-xs font-bold uppercase text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                               onClick={() => {
                                                 if (confirm("Terminate this sequence permanently?")) {
                                                   deleteTaskMutation.mutate(task.id);
                                                 }
                                               }}
                                             >
                                               Terminate Sequence
                                             </DropdownMenuItem>
                                           </DropdownMenuContent>
                                         </DropdownMenu>
                                      </div>
                                   </td>
                                </motion.tr>
                              );
                            })}
                        </tbody>
                      </table>
                   </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Re-styled Dialogs */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-slate-900/95 backdrop-blur-xl border-blue-900/20 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold uppercase tracking-tight text-foreground">Intervention Requisition</DialogTitle>
            <DialogDescription className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Initialize technical maintenance sequence</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-6">
             <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-500 dark:text-slate-200 uppercase tracking-wider">Target Asset</Label>
                <Select onValueChange={(v) => setNewTask({...newTask, equipment: v})}>
                  <SelectTrigger className="h-12 bg-slate-950 border-blue-900/30 rounded-xl font-bold">
                    <SelectValue placeholder="Select Critical Equipment" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-blue-900/30 text-white">
                    {equipment.map((e: any) => (
                      <SelectItem key={e.id} value={e.id.toString()} className="text-xs font-bold uppercase text-slate-200 hover:text-white focus:text-slate-900">{e.name} ({e.line_name})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-500 dark:text-slate-200 uppercase tracking-wider">Intervention Type</Label>
                  <Select value={newTask.task_type} onValueChange={(v) => setNewTask({...newTask, task_type: v})}>
                    <SelectTrigger className="h-12 bg-slate-950 border-blue-900/30 rounded-xl font-bold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-blue-900/30">
                      <SelectItem value="preventive" className="text-xs font-bold uppercase">Preventive</SelectItem>
                      <SelectItem value="corrective" className="text-xs font-bold uppercase">Corrective</SelectItem>
                      <SelectItem value="predictive" className="text-xs font-bold uppercase">Predictive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Operational Priority</Label>
                  <Select value={newTask.priority} onValueChange={(v) => setNewTask({...newTask, priority: v})}>
                    <SelectTrigger className="h-12 bg-slate-950 border-blue-900/30 rounded-xl font-bold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-blue-900/30">
                      <SelectItem value="low" className="text-xs font-bold uppercase">Low</SelectItem>
                      <SelectItem value="medium" className="text-xs font-bold uppercase">Medium</SelectItem>
                      <SelectItem value="high" className="text-xs font-bold uppercase">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
             </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)} className="h-12 rounded-xl font-semibold uppercase text-xs text-slate-600 dark:text-slate-300 hover:text-foreground dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors">Abort</Button>
            <Button 
              className="h-12 flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-xs"
              onClick={() => addTaskMutation.mutate(newTask)}
            >
              Dispatch Requisition
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!approvingTask} onOpenChange={(open) => !open && setApprovingTask(null)}>
        <DialogContent className="sm:max-w-[500px] bg-slate-900/95 backdrop-blur-xl border-blue-900/20 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold uppercase tracking-tight text-foreground">Technical Authorization</DialogTitle>
            <DialogDescription className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Assign deployment parameters for intervention</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-6">
             <div className="p-4 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-between">
                <div className="space-y-1">
                   <p className="text-[9px] font-semibold uppercase text-blue-400 tracking-widest">Sequence Target</p>
                   <p className="text-sm font-semibold uppercase tracking-tight">{approvingTask?.equipment_name}</p>
                </div>
                <Badge variant="glass" className="font-semibold text-[9px] h-5">{approvingTask?.priority}</Badge>
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Scheduled Start</Label>
                  <Input 
                    type="datetime-local" 
                    className="h-12 bg-slate-950 border-blue-900/30 rounded-xl font-bold"
                    value={approvalData.scheduled_date}
                    onChange={(e) => setApprovalData({...approvalData, scheduled_date: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Est. Duration</Label>
                  <Input 
                    placeholder="e.g. 2h" 
                    className="h-12 bg-slate-950 border-blue-900/30 rounded-xl font-bold"
                    value={approvalData.estimated_duration}
                    onChange={(e) => setApprovalData({...approvalData, estimated_duration: e.target.value})}
                  />
                </div>
             </div>

             <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground text-slate-400">Deployment Assignee</Label>
                <Input 
                  placeholder="Technician Reference" 
                  className="h-12 bg-slate-950 border-blue-900/30 rounded-xl font-bold"
                  value={approvalData.assignee}
                  onChange={(e) => setApprovalData({...approvalData, assignee: e.target.value})}
                />
             </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setApprovingTask(null)} className="h-12 rounded-xl font-semibold uppercase text-xs text-slate-600 dark:text-slate-300 hover:text-foreground dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors">Abort</Button>
            <Button 
              className="h-12 flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-xs"
              onClick={() => approveTaskMutation.mutate({ id: approvingTask.id, ...approvalData })}
            >
              Authorize Deployment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
