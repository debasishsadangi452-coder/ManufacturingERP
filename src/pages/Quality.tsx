import { useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Filter,
  Plus,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  FileText,
  Beaker,
  Shield,
  ClipboardCheck,
  Wrench,
  Calendar,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface QualityTest {
  id: string;
  batchId: string;
  product: string;
  testType: string;
  parameter: string;
  result: string;
  target: string;
  status: "pass" | "fail" | "pending";
  testedBy: string;
  testedAt: string;
}

interface ComplianceCheck {
  id: string;
  standard: string;
  category: string;
  status: "compliant" | "non-compliant" | "pending-review";
  lastAudit: string;
  nextAudit: string;
  score: number;
}

const qualityTests: QualityTest[] = [
  { id: "1", batchId: "BTH-001", product: "Instant Ramen (Chicken)", testType: "Physical", parameter: "Moisture Content", result: "11.2%", target: "10-12%", status: "pass", testedBy: "Sarah M.", testedAt: "10:30 AM" },
  { id: "2", batchId: "BTH-001", product: "Instant Ramen (Chicken)", testType: "Physical", parameter: "Texture (Firmness)", result: "4.2 N", target: "4.0-4.5 N", status: "pass", testedBy: "Sarah M.", testedAt: "10:35 AM" },
  { id: "3", batchId: "BTH-002", product: "Yakisoba Noodles 1kg", testType: "Microbiological", parameter: "Total Plate Count", result: "45 CFU/g", target: "<100 CFU/g", status: "pass", testedBy: "John D.", testedAt: "11:00 AM" },
  { id: "4", batchId: "BTH-003", product: "Udon Noodles (Fresh)", testType: "Chemical", parameter: "Salt Content", result: "1.8%", target: "1.2-1.5%", status: "fail", testedBy: "Mike R.", testedAt: "11:15 AM" },
  { id: "5", batchId: "BTH-004", product: "Buckwheat Soba", testType: "Physical", parameter: "Ash Content", result: "Pending", target: "<1.5%", status: "pending", testedBy: "-", testedAt: "-" },
];

const complianceChecks: ComplianceCheck[] = [
  { id: "1", standard: "HACCP", category: "Food Safety", status: "compliant", lastAudit: "2024-01-15", nextAudit: "2024-07-15", score: 98 },
  { id: "2", standard: "GMP", category: "Manufacturing", status: "compliant", lastAudit: "2024-02-01", nextAudit: "2024-08-01", score: 95 },
  { id: "3", standard: "FSMA", category: "Food Safety", status: "pending-review", lastAudit: "2023-12-10", nextAudit: "2024-06-10", score: 92 },
  { id: "4", standard: "ISO 22000", category: "Quality Management", status: "compliant", lastAudit: "2024-01-20", nextAudit: "2025-01-20", score: 96 },
  { id: "5", standard: "FDA 21 CFR", category: "Regulatory", status: "non-compliant", lastAudit: "2024-02-15", nextAudit: "2024-03-15", score: 78 },
];

const statusConfig = {
  pass: { label: "Pass", variant: "success" as const, icon: CheckCircle },
  fail: { label: "Fail", variant: "destructive" as const, icon: XCircle },
  pending: { label: "Pending", variant: "secondary" as const, icon: Clock },
  compliant: { label: "Compliant", variant: "success" as const },
  "non-compliant": { label: "Non-Compliant", variant: "destructive" as const },
  "pending-review": { label: "Pending Review", variant: "warning" as const },
};

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getQualityChecks, createQualityCheck, approveQualityCheck, rejectQualityCheck, getProductionOrders, getMaintenanceTasks, approveMaintenanceTask, rejectMaintenanceTask } from "@/lib/api";

export default function Quality() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");

  // Queries
  const { data: qualityChecks = [], isLoading: checksLoading } = useQuery({
    queryKey: ['quality-checks'],
    queryFn: async () => (await getQualityChecks()).data
  });

  const { data: productionOrders = [] } = useQuery({
    queryKey: ['production-orders'],
    queryFn: async () => (await getProductionOrders()).data
  });

  // Mutations
  const approveMutation = useMutation({
    mutationFn: approveQualityCheck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-checks'] });
      toast.success("Check Approved");
    }
  });

  const rejectMutation = useMutation({
    mutationFn: rejectQualityCheck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-checks'] });
      toast.error("Check Rejected");
    }
  });

  const createMutation = useMutation({
    mutationFn: createQualityCheck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-checks'] });
      setIsDialogOpen(false);
      toast.success("Quality Check Created");
    }
  });

  const { data: maintenanceTasks = [] } = useQuery({
    queryKey: ['maintenance-tasks'],
    queryFn: async () => (await getMaintenanceTasks()).data
  });

  const approveMaintenanceMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number, scheduled_date?: string, assignee?: string, estimated_duration?: string }) => 
      approveMaintenanceTask(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      toast.success("Maintenance Approved and Scheduled");
      setSchedulingTask(null);
    },
    onError: (error: any) => {
      toast.error("Approval Failed", { description: error.response?.data?.error || "Check your scheduling details" });
    }
  });

  const [schedulingTask, setSchedulingTask] = useState<any>(null);
  const [scheduleData, setScheduleData] = useState({
    scheduled_date: new Date().toISOString().slice(0, 16),
    assignee: "",
    estimated_duration: "1h"
  });

  const rejectMaintenanceMutation = useMutation({
    mutationFn: (id: string) => rejectMaintenanceTask(parseInt(id), "Request rejected by quality"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      toast.error("Maintenance Rejected");
    }
  });

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newCheck, setNewCheck] = useState({
    production_order: "",
    test_type: "System Check",
    parameter: "General Inspection",
    result: "",
    target: "Standard Approval",
    remarks: "",
  });

  const stats = {
    testsToday: qualityChecks.length,
    passRate: (qualityChecks.filter((c: any) => c.status === 'approved').length / (qualityChecks.length || 1) * 100).toFixed(1),
    pendingTests: qualityChecks.filter((c: any) => c.status === 'pending').length,
    failedTests: qualityChecks.filter((c: any) => c.status === 'rejected').length,
    pendingMaintenance: maintenanceTasks.filter((t: any) => (t.status === 'completed' && !t.is_approved) || t.status === 'requested').length,
  };

  return (
    <MainLayout title="Quality Control" subtitle="Monitor quality tests and compliance standards">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Tests Today", value: stats.testsToday, icon: Beaker, variant: "default" as const },
            { label: "Pass Rate", value: `${stats.passRate}%`, icon: CheckCircle, variant: "success" as const },
            { label: "Pending Tests", value: stats.pendingTests, icon: Clock, variant: "warning" as const },
            { label: "Failed Tests", value: stats.failedTests, icon: XCircle, variant: "destructive" as const },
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
                    stat.variant === "warning" && "bg-warning/10 text-warning",
                    stat.variant === "destructive" && "bg-destructive/10 text-destructive",
                  )}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="tests" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <TabsList className="bg-card/50">
              <TabsTrigger value="tests" className="gap-2">
                <Beaker className="h-4 w-4" />
                Quality Tests
              </TabsTrigger>
              <TabsTrigger value="compliance" className="gap-2">
                <Shield className="h-4 w-4" />
                Compliance
              </TabsTrigger>
              <TabsTrigger value="traceability" className="gap-2">
                <ClipboardCheck className="h-4 w-4" />
                Traceability
              </TabsTrigger>
              <TabsTrigger value="maintenance" className="gap-2">
                <Wrench className="h-4 w-4" />
                Maintenance
                {stats.pendingMaintenance > 0 && (
                  <Badge variant="destructive" className="ml-1 px-1.5 py-0 h-4 min-w-4 flex items-center justify-center text-[10px]">
                    {stats.pendingMaintenance}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-3">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-card/50"
                />
              </div>
              <Button variant="premium" size="sm" onClick={() => setIsDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                New Test
              </Button>
            </div>
          </div>

          <TabsContent value="tests">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card variant="glass">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">Recent Quality Tests</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Batch / Product</th>
                          <th>Test Type</th>
                          <th>Parameter</th>
                          <th>Result</th>
                          <th>Target</th>
                          <th>Status</th>
                          <th>Tested By</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(qualityChecks || []).map((test: any, index: number) => {
                          const status = test.status === 'approved' ? 'pass' : test.status === 'rejected' ? 'fail' : 'pending';
                          const config = (statusConfig as any)[status] || statusConfig.pending;
                          const StatusIcon = config.icon || Clock;
                          
                          return (
                            <motion.tr
                              key={test.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                            >
                              <td>
                                <div className="flex flex-col">
                                  <span className="font-medium text-foreground">PO #{test.production_order || 'N/A'}</span>
                                  <span className="text-xs text-muted-foreground">ID: {test.id}</span>
                                </div>
                              </td>
                              <td>
                                <Badge variant="glass">System Check</Badge>
                              </td>
                              <td>
                                <span className="text-sm text-foreground">General Inspection</span>
                              </td>
                              <td>
                                <span className={cn(
                                  "text-sm font-medium",
                                  status === "pass" && "text-success",
                                  status === "fail" && "text-destructive",
                                  status === "pending" && "text-muted-foreground"
                                )}>
                                  {test.remarks || 'No remarks'}
                                </span>
                              </td>
                              <td>
                                <span className="text-sm text-muted-foreground">Standard Approval</span>
                              </td>
                              <td>
                                <Badge variant={config.variant}>
                                  <StatusIcon className="mr-1 h-3 w-3" />
                                  {config.label}
                                </Badge>
                              </td>
                              <td>
                                <div className="flex flex-col">
                                  <span className="text-sm text-foreground">Inspector</span>
                                  <span className="text-xs text-muted-foreground">
                                    {test.inspected_at ? new Date(test.inspected_at).toLocaleTimeString() : 'N/A'}
                                  </span>
                                </div>
                              </td>
                              <td>
                                {test.status === 'pending' && (
                                  <div className="flex gap-1">
                                    <Button size="sm" variant="success" onClick={() => approveMutation.mutate(test.id)}>Approve</Button>
                                    <Button size="sm" variant="destructive" onClick={() => rejectMutation.mutate(test.id)}>Reject</Button>
                                  </div>
                                )}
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
          </TabsContent>

          <TabsContent value="compliance">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card variant="glass">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">Compliance Standards</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {complianceChecks.map((check, index) => (
                      <motion.div
                        key={check.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.1 }}
                        className="rounded-xl border border-border/50 bg-card/50 p-4"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-foreground">{check.standard}</h3>
                            <p className="text-sm text-muted-foreground">{check.category}</p>
                          </div>
                          <Badge variant={statusConfig[check.status].variant}>
                            {statusConfig[check.status].label}
                          </Badge>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span className="text-muted-foreground">Compliance Score</span>
                              <span className={cn(
                                "font-semibold",
                                check.score >= 90 && "text-success",
                                check.score >= 80 && check.score < 90 && "text-warning",
                                check.score < 80 && "text-destructive"
                              )}>
                                {check.score}%
                              </span>
                            </div>
                            <Progress
                              value={check.score}
                              className={cn(
                                "h-2",
                                check.score >= 90 && "[&>div]:bg-success",
                                check.score >= 80 && check.score < 90 && "[&>div]:bg-warning",
                                check.score < 80 && "[&>div]:bg-destructive"
                              )}
                            />
                          </div>
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Last: {check.lastAudit}</span>
                            <span>Next: {check.nextAudit}</span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="traceability">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card variant="glass" className="p-12 text-center">
                <ClipboardCheck className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Batch Traceability</h3>
                <p className="text-muted-foreground mb-4">Track the complete journey of any batch from raw materials to finished product</p>
                <Button variant="premium">
                  <Search className="mr-2 h-4 w-4" />
                  Search Batch
                </Button>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="maintenance">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card variant="glass">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">Maintenance Approvals</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Equipment</th>
                          <th>Type</th>
                          <th>Status</th>
                          <th>Duration / Date</th>
                          <th>Initiated By</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {maintenanceTasks.filter((t: any) => (t.status === 'completed' && !t.is_approved) || t.status === 'requested').length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-8 text-muted-foreground">
                              No pending maintenance approvals
                            </td>
                          </tr>
                        ) : (
                          maintenanceTasks.filter((t: any) => (t.status === 'completed' && !t.is_approved) || t.status === 'requested').map((task: any, index: number) => (
                            <motion.tr
                              key={task.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                            >
                              <td>
                                <div className="flex flex-col">
                                  <span className="font-medium text-foreground">{task.equipment_name}</span>
                                  <span className="text-xs text-muted-foreground">ID: {task.id}</span>
                                </div>
                              </td>
                              <td className="capitalize">
                                <div>{task.task_type}</div>
                                {task.description && <div className="text-[10px] text-muted-foreground italic truncate max-w-[150px]" title={task.description}>"{task.description}"</div>}
                              </td>
                              <td>
                                <Badge variant={task.status === 'requested' ? "warning" : "success"}>
                                  {task.status === 'requested' ? "Requested" : "Work Completed"}
                                </Badge>
                              </td>
                              <td>
                                <div className="flex flex-col text-sm">
                                  {task.status === 'completed' && task.completed_at ? (
                                    <span className="text-foreground">Completed: {format(new Date(task.completed_at), "HH:mm")}</span>
                                  ) : task.scheduled_date ? (
                                    <span className="text-foreground">Scheduled: {format(new Date(task.scheduled_date), "MMM d, HH:mm")}</span>
                                  ) : (
                                    <span className="text-warning italic">ASAP / Unscheduled</span>
                                  )}
                                </div>
                              </td>
                               <td>{task.initiated_by_name || task.assignee || 'Production'}</td>
                              <td>
                                <div className="flex gap-2">
                                    <Button 
                                      size="sm" 
                                      variant="success" 
                                      className="h-7 text-xs" 
                                      onClick={() => {
                                        if (task.status === 'requested') {
                                          setSchedulingTask(task);
                                        } else {
                                          approveMaintenanceMutation.mutate({ id: task.id });
                                        }
                                      }}
                                    >
                                      {task.status === 'requested' ? "Schedule & Approve" : "Final Approve"}
                                    </Button>
                                  <Button 
                                    size="sm" 
                                    variant="destructive" 
                                    onClick={() => rejectMaintenanceMutation.mutate(task.id)}
                                  >
                                    Reject
                                  </Button>
                                </div>
                              </td>
                            </motion.tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Scheduling Dialog for Maintenance Requests */}
      <Dialog open={!!schedulingTask} onOpenChange={(open) => !open && setSchedulingTask(null)}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-xl border-border/50">
          <DialogHeader>
            <DialogTitle>Assign Maintenance Time</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label>Scheduled Date & Time</Label>
              <div className="relative">
                <Input 
                  type="datetime-local" 
                  value={scheduleData.scheduled_date}
                  onChange={(e) => setScheduleData({...scheduleData, scheduled_date: e.target.value})}
                  onClick={(e) => e.currentTarget.showPicker()}
                  className="pl-10 text-white cursor-pointer"
                />
                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Assignee (Technician)</Label>
              <Input 
                placeholder="Manager Name" 
                value={scheduleData.assignee}
                onChange={(e) => setScheduleData({...scheduleData, assignee: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Estimated Duration</Label>
              <Input 
                placeholder="e.g. 1h 30m" 
                value={scheduleData.estimated_duration}
                onChange={(e) => setScheduleData({...scheduleData, estimated_duration: e.target.value})}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSchedulingTask(null)}>Cancel</Button>
            <Button 
              variant="premium" 
              onClick={() => approveMaintenanceMutation.mutate({ 
                id: schedulingTask.id, 
                ...scheduleData 
              })}
              disabled={approveMaintenanceMutation.isPending}
            >
              {approveMaintenanceMutation.isPending && <Clock className="h-4 w-4 animate-spin mr-2" />}
              Confirm & Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-card/95 backdrop-blur-xl border-border/50">
          <DialogHeader>
            <DialogTitle>New Quality Check</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Production Order</Label>
              <Select onValueChange={(v) => setNewCheck({...newCheck, production_order: v})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Order" />
                </SelectTrigger>
                <SelectContent>
                  {productionOrders.map((po: any) => (
                    <SelectItem key={po.id} value={po.id.toString()}>PO #{po.id} - {po.recipe_name || 'Generic'}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Test Type</Label>
                <Input 
                  value={newCheck.test_type}
                  onChange={(e) => setNewCheck({...newCheck, test_type: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Parameter</Label>
                <Input 
                  value={newCheck.parameter}
                  onChange={(e) => setNewCheck({...newCheck, parameter: e.target.value})}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Target Value</Label>
              <Input 
                value={newCheck.target}
                onChange={(e) => setNewCheck({...newCheck, target: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Remarks</Label>
              <Textarea 
                placeholder="Observed results or comments..."
                value={newCheck.remarks}
                onChange={(e) => setNewCheck({...newCheck, remarks: e.target.value})}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button variant="premium" onClick={() => createMutation.mutate(newCheck)}>Submit Test</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
