import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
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
  Zap,
  Info,
  MoreVertical,
  Activity,
  ArrowRight,
  GanttChartSquare,
  FlaskConical,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getQualityChecks, 
  createQualityCheck, 
  approveQualityCheck, waiveIncomingQc, 
  rejectQualityCheck, 
  getProductionOrders, 
  getMaintenanceTasks, 
  approveMaintenanceTask, 
  rejectMaintenanceTask 
} from "@/lib/api";

const statusConfig = {
  pass: { label: "Pass", color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20", icon: CheckCircle },
  fail: { label: "Fail", color: "bg-rose-500/10 text-rose-500 border-rose-500/20", icon: XCircle },
  pending: { label: "Pending", color: "bg-amber-500/10 text-amber-500 border-amber-500/20", icon: Clock },
};

import QaDecisionDialog from "@/components/quality/QaDecisionDialog";
import QaLotsPanel from "@/components/quality/QaLotsPanel";
import { openDocument } from "@/lib/trackB";

export default function Quality() {
  const [decidingCheck, setDecidingCheck] = useState<any | null>(null);
  const { user } = useAuth();
  const isQualityOrAdmin = user?.role === "admin" || user?.role === "quality";
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("tests");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [approvingCheckId, setApprovingCheckId] = useState<number | null>(null);
  const [rejectingCheckId, setRejectingCheckId] = useState<number | null>(null);
  const [schedulingTask, setSchedulingTask] = useState<any>(null);
  const [scheduleData, setScheduleData] = useState({
    scheduled_date: new Date().toISOString().slice(0, 16),
    assignee: "",
    estimated_duration: "1h"
  });

  const [newCheck, setNewCheck] = useState({
    production_order: "",
    test_type: "System Check",
    parameter: "General Inspection",
    result: "",
    target: "Standard Approval",
    remarks: "",
  });

  // Queries
  const { data: qualityChecks = [], isLoading: checksLoading } = useQuery({
    queryKey: ['quality-checks'],
    queryFn: async () => (await getQualityChecks()).data
  });

  const { data: productionOrders = [] } = useQuery({
    queryKey: ['production-orders'],
    queryFn: async () => (await getProductionOrders()).data
  });

  const { data: maintenanceTasks = [] } = useQuery({
    queryKey: ['maintenance-tasks'],
    queryFn: async () => (await getMaintenanceTasks()).data
  });

  // Waive incoming QC for raw-material receipts: release them all to stock.
  const pendingIncoming = qualityChecks.filter((q: any) => q.inspection_type === "incoming" && q.status === "pending");
  const waiveMutation = useMutation({
    mutationFn: () => waiveIncomingQc(),
    onSuccess: (res: any) => {
      ["quality-checks", "items", "stock", "purchase-orders"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
      const failed = res?.data?.failed || [];
      if (failed.length) toast.warning(`Released ${res.data.released}; ${failed.length} could not be released`, { description: failed.slice(0, 2).map((f: any) => f.error).join(" · ") });
      else toast.success(`Released ${res?.data?.released ?? 0} raw-material receipt(s) to inventory`, { description: "Incoming QC waived — the stock is now usable." });
    },
    onError: (e: any) => toast.error("Could not waive incoming QC", { description: e?.response?.data?.error || e?.response?.data?.detail || "Please try again." }),
  });

  // Mutations
  const approveMutation = useMutation({
    mutationFn: (id: number) => approveQualityCheck(id),
    onMutate: (id) => { setApprovingCheckId(id); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-checks'] });
      toast.success("Check Approved & Sealed");
    },
    onError: (error: any) => {
      const data = error.response?.data;
      const msg = typeof data === "object"
        ? Object.values(data).flat().join(" ")
        : data?.detail || data?.error || "Failed to approve check.";
      toast.error("Seal failed", { description: msg });
      console.error("Approve error:", data);
    },
    onSettled: () => { setApprovingCheckId(null); },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: number) => rejectQualityCheck(id),
    onMutate: (id) => { setRejectingCheckId(id); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-checks'] });
      toast.error("Check Flagged as Non-Compliant");
    },
    onError: (error: any) => {
      const data = error.response?.data;
      const msg = typeof data === "object"
        ? Object.values(data).flat().join(" ")
        : data?.detail || data?.error || "Failed to reject check.";
      toast.error("Flag failed", { description: msg });
      console.error("Reject error:", data);
    },
    onSettled: () => { setRejectingCheckId(null); },
  });

  const createMutation = useMutation({
    mutationFn: createQualityCheck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-checks'] });
      setIsDialogOpen(false);
      toast.success("Telemetry Record Created");
    }
  });

  const approveMaintenanceMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number, scheduled_date?: string, assignee?: string, estimated_duration?: string }) => 
      approveMaintenanceTask(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      toast.success("Maintenance Sequence Scheduled");
      setSchedulingTask(null);
    }
  });

  const stats = {
    testsToday: qualityChecks.length,
    passRate: (qualityChecks.filter((c: any) => c.status === 'approved').length / (qualityChecks.length || 1) * 100).toFixed(1),
    pendingTests: qualityChecks.filter((c: any) => c.status === 'pending').length,
    criticalAlerts: maintenanceTasks.filter((t: any) => t.priority === 'urgent' && t.status === 'requested').length,
  };

  const handleExport = () => {
    const rows = [
      ["Test ID", "Production Order", "Operational Parameter", "Result", "Target", "Status"],
      ...qualityChecks.map((q: any) => [
        `QTC-${q.id}`, `PO-${q.production_order}`, q.parameter || 'System Check', q.remarks || 'Pending', q.target || 'Standard', q.status,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "quality_ledger_export.csv"; a.click();
    toast.success("Quality Ledger Exported");
  };

  return (
    <MainLayout 
      title="Quality Matrix" 
      subtitle="Neural quality assurance and compliance telemetry"
      isLoading={checksLoading}
    >
      <div className="space-y-8 pb-20">
        {isQualityOrAdmin && pendingIncoming.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            <div>
              <p className="font-semibold">{pendingIncoming.length} raw-material receipt{pendingIncoming.length === 1 ? "" : "s"} waiting for incoming inspection</p>
              <p className="text-xs">They are not in inventory until approved. Approve them one by one below, or waive QC to release them all to stock now.</p>
            </div>
            <Button
              size="sm"
              className="bg-amber-600 text-white hover:bg-amber-700"
              disabled={waiveMutation.isPending}
              onClick={() => {
                if (window.confirm(`Waive incoming QC and release all ${pendingIncoming.length} pending raw-material receipt(s) to inventory without inspection?`)) waiveMutation.mutate();
              }}
            >
              {waiveMutation.isPending ? "Releasing…" : "Waive QC & release to stock"}
            </Button>
          </div>
        )}

        {/* Quality Stats */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Tests Conducted", value: stats.testsToday, icon: FlaskConical, trend: "Normal", trendColor: "text-emerald-500" },
            { label: "Global Pass Rate", value: `${stats.passRate}%`, icon: ShieldCheck, trend: "Optimal", trendColor: "text-blue-500" },
            { label: "Pending Verification", value: stats.pendingTests, icon: Clock, trend: "Requires Action", trendColor: "text-amber-500" },
            { label: "Critical Flags", value: stats.criticalAlerts, icon: AlertTriangle, trend: "Immediate Attention", trendColor: "text-rose-500" },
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
                        {stat.trend}
                      </p>
                    </div>
                    <div className="h-12 w-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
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
                  placeholder="Search Batch or Parameter..." 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                  className="pl-12 h-11 bg-slate-100 dark:bg-slate-950 border-transparent rounded-xl text-xs font-bold"
                />
              </div>

              <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
                {[
                  { id: "tests", label: "Inspections", icon: Beaker },
                  { id: "lots", label: "QA Lots", icon: AlertTriangle },
                  { id: "compliance", label: "Compliance", icon: ShieldCheck },
                  { id: "maintenance", label: "Approvals", icon: Wrench },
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
                <Download className="mr-2 h-4 w-4" /> Ledger
             </Button>
             <Button 
              className="h-11 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm font-semibold text-[10px] uppercase tracking-[0.2em] disabled:opacity-50"
              onClick={() => setIsDialogOpen(true)}
              disabled={!isQualityOrAdmin}
             >
                <Plus className="mr-2 h-4 w-4" /> New Test
             </Button>
          </div>
        </div>

        {/* Content Area */}
        {activeTab === "lots" && <QaLotsPanel canAct={!!isQualityOrAdmin} />}
        <AnimatePresence mode="wait">
          {activeTab === "tests" && (
            <motion.div 
              key="tests-grid"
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
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Batch Identifier</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Operational Parameter</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-center">Measured Result</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-center">Target Range</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Verification</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Sequence</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {qualityChecks.filter((q: any) => 
                          q.production_order?.toString().includes(searchQuery) ||
                          q.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          q.product_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          q.lot_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          q.parameter?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          q.remarks?.toLowerCase().includes(searchQuery.toLowerCase())
                        ).map((test: any) => {
                          const status = test.status === 'approved' ? 'pass' : test.status === 'rejected' ? 'fail' : 'pending';
                          const config = statusConfig[status as keyof typeof statusConfig];
                          const StatusIcon = config.icon;
                          
                          const linkedPO = productionOrders.find((po: any) => po.id === test.production_order);
                          // Track B: each reported output (and incoming material) is decidable on its own.
                          const poCompleted = linkedPO?.status === 'completed' || !!test.output || test.inspection_type === 'incoming';

                          return (
                            <motion.tr key={test.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors group">
                               <td className="px-6 py-5">
                                  <div className="flex flex-col">
                                    <span className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">
                                      {test.inspection_type === 'incoming'
                                        ? `GRN #${test.goods_receipt} · ${test.vendor_name || 'Supplier'}`
                                        : (test.order_number || `PO-${test.production_order || 'N/A'}`)}
                                    </span>
                                    <span className="text-[9px] font-bold text-blue-600/60 uppercase tracking-widest">
                                      ID: QTC-{test.id}{test.customer_order ? ` · ${test.customer_order}` : ''}{test.lot_code ? ` · ${test.lot_code}` : ''}
                                    </span>
                                  </div>
                               </td>
                               <td className="px-6 py-5">
                                  <div className="flex flex-col">
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">{test.product_name || 'System Check'}</span>
                                    <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest">
                                      {test.inspection_type === 'incoming' ? 'Incoming Inspection' : (test.test_type || 'General Inspection')}
                                      {test.inspected_quantity != null ? ` · ${test.inspected_quantity} inspected` : ''}
                                      {test.accepted_quantity != null ? ` · ${test.accepted_quantity} accepted` : ''}
                                    </span>
                                  </div>
                               </td>
                               <td className="px-6 py-5 text-center">
                                  <span className={cn(
                                    "text-xs font-semibold uppercase tracking-widest",
                                    status === 'pass' ? "text-emerald-500" : status === 'fail' ? "text-rose-500" : "text-amber-500"
                                  )}>
                                    {/* Remarks when the inspector left any; otherwise
                                        report the outcome. "Pending Analysis" is only
                                        true while the check is genuinely undecided —
                                        a sealed batch has been analysed. */}
                                    {test.remarks
                                      || (status === 'pass' ? 'Analysis Completed'
                                        : status === 'fail' ? 'Analysis Completed — Rejected'
                                        : 'Pending Analysis')}
                                  </span>
                               </td>
                               <td className="px-6 py-5 text-center">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Standard Approval</span>
                               </td>
                               <td className="px-6 py-5">
                                  <div className={cn(
                                    "inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border",
                                    config.color
                                  )}>
                                    <StatusIcon className="mr-1.5 h-3 w-3" />
                                    {config.label}
                                  </div>
                               </td>
                               <td className="px-6 py-5 text-right">
                                  <div className="flex flex-col items-end gap-1">
                                     {test.status === 'pending' && (
                                       <div className="flex items-center gap-2">
                                         <Button
                                          variant="ghost"
                                          size="sm"
                                          title={!poCompleted ? "Production order must be completed first" : "Approve this check"}
                                          className="h-8 rounded-lg text-emerald-600 hover:bg-emerald-50 font-semibold text-[9px] uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed"
                                          disabled={approvingCheckId === test.id || !poCompleted || !isQualityOrAdmin}
                                          onClick={() => approveMutation.mutate(Number(test.id))}
                                         >
                                           Seal
                                         </Button>
                                         <Button
                                          variant="ghost"
                                          size="sm"
                                          title={!poCompleted ? "Production order must be completed first" : "Reject this check"}
                                          className="h-8 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold text-[9px] uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed"
                                          disabled={rejectingCheckId === test.id || !poCompleted || !isQualityOrAdmin}
                                          onClick={() => rejectMutation.mutate(Number(test.id))}
                                         >
                                           Flag
                                         </Button>
                                         <Button
                                          variant="ghost"
                                          size="sm"
                                          title="Pass part, reject, quarantine or send to rework"
                                          className="h-8 rounded-lg text-blue-600 hover:bg-blue-50 font-semibold text-[9px] uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed"
                                          disabled={!poCompleted || !isQualityOrAdmin}
                                          onClick={() => setDecidingCheck(test)}
                                         >
                                           Decide
                                         </Button>
                                       </div>
                                     )}
                                     {test.status === 'approved' && test.accepted_quantity > 0 && (
                                       <Button variant="ghost" size="sm" className="h-7 text-[9px] uppercase tracking-widest"
                                         onClick={() => openDocument('qa_certificate', Number(test.id)).catch(() => toast.error('Could not open certificate'))}>
                                         Certificate
                                       </Button>
                                     )}
                                     {test.status === 'pending' && !poCompleted && (
                                       <span className="text-[9px] text-amber-500 font-semibold uppercase tracking-wider">Awaiting PO completion</span>
                                     )}
                                     <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600">
                                       <Info className="h-4 w-4" />
                                     </Button>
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

          {activeTab === "compliance" && (
            <motion.div
              key="compliance-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              {/* Compliance Summary Cards */}
              <div className="grid gap-4 sm:grid-cols-3">
                {(() => {
                  const decided = qualityChecks.filter((c: any) => c.status !== 'pending');
                  const approved = qualityChecks.filter((c: any) => c.status === 'approved').length;
                  const rejected = qualityChecks.filter((c: any) => c.status === 'rejected').length;
                  const rate = decided.length > 0 ? ((approved / decided.length) * 100).toFixed(1) : '—';
                  return [
                    { label: "Batches Approved", value: approved, color: "text-emerald-500", bg: "bg-emerald-500/10" },
                    { label: "Batches Rejected", value: rejected, color: "text-rose-500", bg: "bg-rose-500/10" },
                    { label: "Compliance Rate", value: rate === '—' ? '—' : `${rate}%`, color: "text-blue-500", bg: "bg-blue-500/10" },
                  ].map((s) => (
                    <Card key={s.label} variant="glass" className="p-5">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{s.label}</p>
                      <p className={cn("text-3xl font-black mt-2", s.color)}>{s.value}</p>
                    </Card>
                  ));
                })()}
              </div>

              {/* Compliance History Table */}
              <Card variant="glass" className="overflow-hidden border-none shadow-none">
                <CardContent className="p-0 overflow-x-auto">
                  <div className="min-w-[800px]">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Check ID</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Production Order</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Remarks</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Inspected At</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400 text-center">Verdict</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {qualityChecks
                          .filter((q: any) => q.status !== 'pending')
                          .filter((q: any) =>
                            q.production_order?.toString().includes(searchQuery) ||
                            q.remarks?.toLowerCase().includes(searchQuery.toLowerCase())
                          )
                          .map((q: any) => (
                            <tr key={q.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                              <td className="px-6 py-4 text-xs font-bold text-blue-600 uppercase">QTC-{q.id}</td>
                              <td className="px-6 py-4 text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">PO-{q.production_order}</td>
                              <td className="px-6 py-4 text-xs text-slate-500 max-w-[240px] truncate">{q.remarks || '—'}</td>
                              <td className="px-6 py-4 text-xs text-slate-400">
                                {q.inspected_at ? format(new Date(q.inspected_at), "MMM d, yyyy HH:mm") : '—'}
                              </td>
                              <td className="px-6 py-4 text-center">
                                <span className={cn(
                                  "inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                                  q.status === 'approved'
                                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                                )}>
                                  {q.status === 'approved' ? <CheckCircle className="mr-1 h-3 w-3" /> : <XCircle className="mr-1 h-3 w-3" />}
                                  {q.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                    {qualityChecks.filter((q: any) => q.status !== 'pending').length === 0 && (
                      <div className="py-20 text-center">
                        <ShieldCheck className="h-10 w-10 mx-auto mb-4 text-slate-200 dark:text-slate-800" />
                        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">No compliance records yet</p>
                        <p className="text-[10px] text-slate-400 mt-1">Approve or reject checks in the Inspections tab first</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeTab === "maintenance" && (
            <motion.div 
              key="maintenance-approvals"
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
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Critical Asset</th>
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Sequence Type</th>
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Operational Status</th>
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Scheduling</th>
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Intervention</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                          {maintenanceTasks.filter((t: any) => (t.status === 'completed' && !t.is_approved) || t.status === 'requested').map((task: any) => (
                             <motion.tr key={task.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors group">
                                <td className="px-6 py-5">
                                   <div className="flex flex-col">
                                      <span className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{task.equipment_name}</span>
                                      <span className="text-[9px] font-bold text-blue-600/60 uppercase tracking-widest">ID: ASSET-{task.id}</span>
                                   </div>
                                </td>
                                <td className="px-6 py-5">
                                   <Badge variant="glass" className="h-5 px-2 text-[9px] font-semibold uppercase">{task.task_type}</Badge>
                                </td>
                                <td className="px-6 py-5">
                                   <div className={cn(
                                     "inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider",
                                     task.status === 'requested' ? "bg-amber-500/10 text-amber-500" : "bg-emerald-500/10 text-emerald-500"
                                   )}>
                                      {task.status === 'requested' ? "Requisitioned" : "Execution Finished"}
                                   </div>
                                </td>
                                <td className="px-6 py-5">
                                   <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                      <Clock className="h-3.5 w-3.5" />
                                      {task.scheduled_date ? format(new Date(task.scheduled_date), "MMM d, HH:mm") : "IMMEDIATE"}
                                   </div>
                                </td>
                                <td className="px-6 py-5 text-right">
                                   <div className="flex items-center justify-end gap-2">
                                      <Button 
                                        size="sm" 
                                        className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                        onClick={() => {
                                          if (task.status === 'requested') setSchedulingTask(task);
                                          else approveMaintenanceMutation.mutate({ id: task.id });
                                        }}
                                      >
                                        Authorize
                                      </Button>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600">
                                        <XCircle className="h-4 w-4" />
                                      </Button>
                                   </div>
                                </td>
                             </motion.tr>
                          ))}
                        </tbody>
                      </table>
                   </div>
                </CardContent>
               </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Re-styled Modals */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[440px] bg-white dark:bg-card border border-border shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">New Quality Check</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">Record a quality inspection for a production batch</DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 py-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-foreground">Target Batch</Label>
              <Select value={newCheck.production_order} onValueChange={(v) => setNewCheck({ ...newCheck, production_order: v })}>
                <SelectTrigger className="h-10 bg-background border-border text-foreground">
                  <SelectValue placeholder="Select production order..." />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                  {productionOrders.map((po: any) => (
                    <SelectItem
                      key={po.id}
                      value={po.id.toString()}
                      className="text-sm text-foreground hover:bg-muted focus:bg-muted"
                    >
                      PO #{po.id} — {po.recipe_name || "Unnamed"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-foreground">Measured Value</Label>
                <Input
                  placeholder="e.g. 11.2%"
                  className="h-10 bg-background border-border text-foreground"
                  value={newCheck.result}
                  onChange={(e) => setNewCheck({ ...newCheck, result: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-foreground">Target Spec</Label>
                <Input
                  className="h-10 bg-background border-border text-foreground"
                  value={newCheck.target}
                  onChange={(e) => setNewCheck({ ...newCheck, target: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-foreground">Observations / Notes</Label>
              <Textarea
                className="bg-background border-border text-foreground min-h-[90px] resize-none"
                placeholder="Record deviations or inspection notes..."
                value={newCheck.remarks}
                onChange={(e) => setNewCheck({ ...newCheck, remarks: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="h-10 text-sm">Cancel</Button>
            <Button
              className="h-10 flex-1 text-sm bg-primary hover:bg-primary/90 text-white"
              disabled={!newCheck.production_order || createMutation.isPending}
              onClick={() => createMutation.mutate(newCheck)}
            >
              {createMutation.isPending ? "Submitting..." : "Submit Check"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!schedulingTask} onOpenChange={(open) => !open && setSchedulingTask(null)}>
        <DialogContent className="sm:max-w-[425px] bg-white dark:bg-card border border-border shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">Schedule Maintenance</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">Assign a date and technician for this maintenance task</DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 py-4">
             <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">Scheduled Date</Label>
                <Input
                  type="datetime-local"
                  className="h-10 bg-background border-border text-foreground"
                  value={scheduleData.scheduled_date}
                  onChange={(e) => setScheduleData({...scheduleData, scheduled_date: e.target.value})}
                />
             </div>
             <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">Assigned Technician</Label>
                <Input
                  placeholder="Technician name"
                  className="h-10 bg-background border-border text-foreground"
                  value={scheduleData.assignee}
                  onChange={(e) => setScheduleData({...scheduleData, assignee: e.target.value})}
                />
             </div>
          </div>
          <DialogFooter className="gap-2">
             <Button variant="outline" onClick={() => setSchedulingTask(null)} className="h-10 rounded-lg">Cancel</Button>
             <Button
              className="h-10 flex-1 rounded-lg bg-primary hover:bg-primary/90 text-white"
              onClick={() => approveMaintenanceMutation.mutate({ id: schedulingTask.id, ...scheduleData })}
             >
               Authorize
             </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <QaDecisionDialog check={decidingCheck} onClose={() => setDecidingCheck(null)} />
    </MainLayout>
  );
}
