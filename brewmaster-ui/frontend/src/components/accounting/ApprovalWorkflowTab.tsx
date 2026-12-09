import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ShieldAlert,
  SlidersHorizontal,
  RefreshCw,
  Search,
  Filter,
  DollarSign,
  FileText,
  AlertOctagon,
  ArrowRight,
  UserCheck,
  Building,
  Check,
  X,
  Zap,
  Lock,
  Layers,
  Sparkles,
  ChevronRight,
  Eye,
  History,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  getApprovalQueue,
  getApprovalPolicies,
  updateApprovalPolicy,
  approveApprovalItem,
  rejectApprovalItem,
  emergencyOverridePosting,
  getApprovalAuditHistory,
  getApprovalSummaryMetrics,
  ApprovalQueueItem,
  ApprovalPolicy,
  ApprovalAuditRecord,
  ApprovalSummaryMetrics,
} from "@/lib/api";

interface ApprovalWorkflowTabProps {
  onRefreshSummary?: () => void;
}

export const ApprovalWorkflowTab: React.FC<ApprovalWorkflowTabProps> = ({ onRefreshSummary }) => {
  const [activeSubTab, setActiveSubTab] = useState<"queue" | "policies" | "history" | "architecture">("queue");
  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState<ApprovalQueueItem[]>([]);
  const [policies, setPolicies] = useState<ApprovalPolicy[]>([]);
  const [history, setHistory] = useState<ApprovalAuditRecord[]>([]);
  const [metrics, setMetrics] = useState<ApprovalSummaryMetrics | null>(null);

  // Filters
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Action Modals
  const [selectedItem, setSelectedItem] = useState<ApprovalQueueItem | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | "emergency" | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [actionNotes, setActionNotes] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  // Policy Editing
  const [editingPolicy, setEditingPolicy] = useState<ApprovalPolicy | null>(null);
  const [savingPolicy, setSavingPolicy] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [queueRes, policiesRes, historyRes, summaryRes] = await Promise.all([
        getApprovalQueue(moduleFilter === "all" ? undefined : moduleFilter),
        getApprovalPolicies(),
        getApprovalAuditHistory(),
        getApprovalSummaryMetrics(),
      ]);

      setQueue(queueRes.data || []);
      setPolicies(policiesRes.data || []);
      setHistory(historyRes.data || []);
      setMetrics(summaryRes.data || null);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to load approval workflow data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [moduleFilter]);

  const handleApprove = async () => {
    if (!selectedItem) return;
    setSubmittingAction(true);
    try {
      await approveApprovalItem(selectedItem.document_type, selectedItem.id, actionNotes);
      toast.success(`${selectedItem.document_type.replace('_', ' ').toUpperCase()} #${selectedItem.document_number} successfully approved!`);
      setActionType(null);
      setSelectedItem(null);
      setActionNotes("");
      loadData();
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to approve transaction");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleReject = async () => {
    if (!selectedItem) return;
    if (!actionReason || actionReason.trim().length < 3) {
      toast.error("Please provide a rejection reason of at least 3 characters.");
      return;
    }
    setSubmittingAction(true);
    try {
      await rejectApprovalItem(selectedItem.document_type, selectedItem.id, actionReason);
      toast.success(`${selectedItem.document_type.replace('_', ' ').toUpperCase()} #${selectedItem.document_number} rejected.`);
      setActionType(null);
      setSelectedItem(null);
      setActionReason("");
      loadData();
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to reject transaction");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleEmergencyOverride = async () => {
    if (!selectedItem) return;
    if (!actionReason || actionReason.trim().length < 10) {
      toast.error("Emergency override requires a documented business justification of at least 10 characters.");
      return;
    }
    setSubmittingAction(true);
    try {
      await emergencyOverridePosting(selectedItem.document_type, selectedItem.id, actionReason);
      toast.success(`EMERGENCY OVERRIDE POSTED: ${selectedItem.document_number} posted directly to General Ledger.`);
      setActionType(null);
      setSelectedItem(null);
      setActionReason("");
      loadData();
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to execute emergency override");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleSavePolicy = async () => {
    if (!editingPolicy) return;
    setSavingPolicy(true);
    try {
      await updateApprovalPolicy(editingPolicy);
      toast.success(`Approval thresholds updated for ${editingPolicy.module_display}`);
      setEditingPolicy(null);
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update approval policy");
    } finally {
      setSavingPolicy(false);
    }
  };

  const filteredQueue = queue.filter((item) => {
    if (tierFilter !== "all" && item.routing_tier !== tierFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        item.document_number.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.requester.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-border/40">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Approval Workflow & Authority Matrix
            </h2>
            <Badge variant="outline" className="border-emerald-500/30 text-emerald-500 bg-emerald-500/5 text-xs font-mono">
              Blueprint #28
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Enforce multi-tier approval thresholds, segregation of duties (4-eyes principle), rejection controls, and emergency manual journal overrides.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="gap-2 h-9 border-border/60 hover:bg-muted/60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Overview Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Pending Queue</span>
              <Clock className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="text-2xl font-bold tracking-tight text-amber-500">
              {metrics ? metrics.pending_count : 0}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Awaiting sign-off</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Pending Value</span>
              <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              ${metrics ? metrics.pending_amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0.00"}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Total pending exposure</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>High-Value Tier</span>
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            </div>
            <div className="text-2xl font-bold tracking-tight text-rose-500">
              {metrics ? metrics.high_value_count : 0}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Requires Admin/CFO</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Approved (30d)</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {metrics ? metrics.approved_last_30d : 0}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Completed postings</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Rejected (30d)</span>
              <XCircle className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {metrics ? metrics.rejected_last_30d : 0}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Sent for revision</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Emergency (30d)</span>
              <Zap className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {metrics ? metrics.emergency_overrides_last_30d : 0}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Audit-flagged bypass</p>
          </CardContent>
        </Card>
      </div>

      {/* Sub Tabs Navigation */}
      <div className="flex items-center gap-1 p-1 bg-muted/40 rounded-xl border border-border/50 w-fit">
        <button
          onClick={() => setActiveSubTab("queue")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeSubTab === "queue"
              ? "bg-background text-foreground shadow-sm font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-background/50"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Pending Approvals Queue
          {queue.length > 0 && (
            <Badge className="bg-amber-500/20 text-amber-500 hover:bg-amber-500/30 text-[10px] px-1.5 py-0 border-0">
              {queue.length}
            </Badge>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab("policies")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeSubTab === "policies"
              ? "bg-background text-foreground shadow-sm font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-background/50"
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Thresholds & Routing Policies
        </button>

        <button
          onClick={() => setActiveSubTab("history")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeSubTab === "history"
              ? "bg-background text-foreground shadow-sm font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-background/50"
          }`}
        >
          <History className="w-3.5 h-3.5" />
          Approval Audit Trail
        </button>

        <button
          onClick={() => setActiveSubTab("architecture")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeSubTab === "architecture"
              ? "bg-background text-foreground shadow-sm font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-background/50"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Lifecycle Architecture
        </button>
      </div>

      {/* SUB-TAB 1: PENDING APPROVALS QUEUE */}
      {activeSubTab === "queue" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/20 border border-border/40 rounded-xl">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative w-full max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by reference, description, or submitter..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-8 text-xs bg-background/80"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Select value={moduleFilter} onValueChange={setModuleFilter}>
                <SelectTrigger className="h-8 text-xs w-[140px] bg-background">
                  <SelectValue placeholder="All Modules" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Modules</SelectItem>
                  <SelectItem value="journal_entry">Journal Entries</SelectItem>
                  <SelectItem value="expense">Expenses</SelectItem>
                </SelectContent>
              </Select>

              <Select value={tierFilter} onValueChange={setTierFilter}>
                <SelectTrigger className="h-8 text-xs w-[140px] bg-background">
                  <SelectValue placeholder="All Tiers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tiers</SelectItem>
                  <SelectItem value="standard">Standard Tier</SelectItem>
                  <SelectItem value="high_value">High-Value Tier</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Queue Items */}
          {filteredQueue.length === 0 ? (
            <Card className="border-dashed border-border/60 bg-card/30">
              <CardContent className="p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-foreground">Zero Pending Approvals</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  All submitted accounting transactions, manual journal vouchers, and expense reimbursements have been reviewed or auto-routed.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {filteredQueue.map((item) => (
                <Card
                  key={`${item.document_type}-${item.id}`}
                  className="bg-card/70 border-border/60 hover:border-border transition-all shadow-sm"
                >
                  <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="font-mono text-xs uppercase bg-muted/40">
                          {item.document_type.replace('_', ' ')}
                        </Badge>
                        <span className="font-semibold text-sm text-foreground">
                          {item.document_number}
                        </span>
                        {item.routing_tier === "high_value" ? (
                          <Badge className="bg-rose-500/15 text-rose-400 border-rose-500/30 text-[10px]">
                            High-Value (Require Admin)
                          </Badge>
                        ) : (
                          <Badge className="bg-blue-500/15 text-blue-400 border-blue-500/30 text-[10px]">
                            Standard Tier (Finance Mgr)
                          </Badge>
                        )}
                        {item.segregation_blocked && (
                          <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 text-[10px] gap-1">
                            <Lock className="w-2.5 h-2.5" />
                            Requester Cannot Self-Approve
                          </Badge>
                        )}
                      </div>

                      <div className="text-xs text-foreground font-medium">
                        {item.title}
                      </div>

                      <div className="flex items-center gap-4 text-[11px] text-muted-foreground flex-wrap">
                        <span>Submitted by: <strong className="text-foreground">{item.requester}</strong></span>
                        <span>Date: {new Date(item.submitted_at).toLocaleDateString()}</span>
                        {item.days_waiting > 0 && (
                          <span className="text-amber-500 font-medium">
                            Waiting {item.days_waiting} day{item.days_waiting > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-border/40">
                      <div className="text-right">
                        <div className="text-xs text-muted-foreground">Total Amount</div>
                        <div className="text-lg font-bold text-foreground">
                          ${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!item.can_approve}
                          onClick={() => {
                            setSelectedItem(item);
                            setActionType("approve");
                          }}
                          className="h-8 gap-1.5 text-xs text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10 border-emerald-500/30"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedItem(item);
                            setActionType("reject");
                          }}
                          className="h-8 gap-1.5 text-xs text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 border-rose-500/30"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          title="Executive Emergency Manual Override"
                          onClick={() => {
                            setSelectedItem(item);
                            setActionType("emergency");
                          }}
                          className="h-8 px-2 text-xs text-amber-500 hover:text-amber-400 hover:bg-amber-500/10"
                        >
                          <Zap className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: THRESHOLDS & ROUTING POLICIES */}
      {activeSubTab === "policies" && (
        <div className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            {policies.map((pol) => (
              <Card key={pol.id} className="bg-card/70 border-border/60 flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="font-mono text-xs">
                      {pol.module_display}
                    </Badge>
                    <Badge className={pol.is_active ? "bg-emerald-500/15 text-emerald-500" : "bg-muted text-muted-foreground"}>
                      {pol.is_active ? "Enforced" : "Disabled"}
                    </Badge>
                  </div>
                  <CardTitle className="text-base mt-2">
                    {pol.module === "all" ? "Default ERP Policy" : `${pol.module_display} Thresholds`}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Multi-tier approval boundaries for {pol.module_display.toLowerCase()} transactions.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-muted/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Standard Threshold:</span>
                      <strong className="text-foreground font-semibold">
                        ${pol.standard_threshold.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">High-Value Threshold:</span>
                      <strong className="text-rose-400 font-semibold">
                        ${pol.high_value_threshold.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Standard Approver:</span>
                      <span className="font-mono text-[11px] text-foreground">{pol.approver_role}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">High-Value Approver:</span>
                      <span className="font-mono text-[11px] text-foreground">{pol.high_value_approver_role}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1 text-[11px]">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      {pol.enforce_segregation_of_duties ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      <span>Segregation of Duties (Maker != Checker)</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      {pol.allow_emergency_override ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      <span>Emergency Posting Controls Supported</span>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingPolicy({ ...pol })}
                    className="w-full mt-2 h-8 text-xs gap-1.5"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Configure Thresholds
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Edit Policy Drawer / Modal */}
          {editingPolicy && (
            <Card className="border-emerald-500/30 bg-card/90 shadow-lg mt-4">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Configure Approval Policy: {editingPolicy.module_display}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Tune routing thresholds and four-eyes authorization constraints.
                    </CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingPolicy(null)}
                    className="h-7 w-7 p-0"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">Standard Approval Threshold ($)</label>
                    <Input
                      type="number"
                      value={editingPolicy.standard_threshold}
                      onChange={(e) =>
                        setEditingPolicy({ ...editingPolicy, standard_threshold: parseFloat(e.target.value) || 0 })
                      }
                      className="h-8 text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground">Transactions exceeding this value require manager approval.</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">High-Value Threshold ($)</label>
                    <Input
                      type="number"
                      value={editingPolicy.high_value_threshold}
                      onChange={(e) =>
                        setEditingPolicy({ ...editingPolicy, high_value_threshold: parseFloat(e.target.value) || 0 })
                      }
                      className="h-8 text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground">Transactions exceeding this value require senior executive approval.</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">Standard Approver Role</label>
                    <Select
                      value={editingPolicy.approver_role}
                      onValueChange={(val) => setEditingPolicy({ ...editingPolicy, approver_role: val })}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="finance_manager">Finance Manager</SelectItem>
                        <SelectItem value="accounting_admin">Accounting Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">High-Value Approver Role</label>
                    <Select
                      value={editingPolicy.high_value_approver_role}
                      onValueChange={(val) => setEditingPolicy({ ...editingPolicy, high_value_approver_role: val })}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="accounting_admin">Accounting Admin / CFO</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-border/40">
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={editingPolicy.enforce_segregation_of_duties}
                      onChange={(e) =>
                        setEditingPolicy({ ...editingPolicy, enforce_segregation_of_duties: e.target.checked })
                      }
                      className="rounded border-border"
                    />
                    <span>Enforce Segregation of Duties (Requester cannot approve)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={editingPolicy.allow_emergency_override}
                      onChange={(e) =>
                        setEditingPolicy({ ...editingPolicy, allow_emergency_override: e.target.checked })
                      }
                      className="rounded border-border"
                    />
                    <span>Allow Emergency Manual Override</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={editingPolicy.is_active}
                      onChange={(e) =>
                        setEditingPolicy({ ...editingPolicy, is_active: e.target.checked })
                      }
                      className="rounded border-border"
                    />
                    <span>Policy Active</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={() => setEditingPolicy(null)} className="h-8 text-xs">
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSavePolicy} disabled={savingPolicy} className="h-8 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700">
                    <Check className="w-3.5 h-3.5" />
                    {savingPolicy ? "Saving..." : "Save Policy"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* SUB-TAB 3: IMMUTABLE AUDIT TRAIL */}
      {activeSubTab === "history" && (
        <Card className="bg-card/70 border-border/60">
          <CardHeader className="pb-3 border-b border-border/40">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-500" />
                  Approval Decision Log & Audit Trail
                </CardTitle>
                <CardDescription className="text-xs">
                  Immutable chronological record of submissions, approvals, rejections, and emergency overrides.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {history.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                No approval events recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/40 text-muted-foreground border-b border-border/40 uppercase tracking-wider font-mono text-[10px]">
                    <tr>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Document</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Actor / Role</th>
                      <th className="p-3">Tier</th>
                      <th className="p-3">Justification / Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {history.map((record) => (
                      <tr key={record.id} className="hover:bg-muted/20 transition-colors">
                        <td className="p-3 font-mono text-muted-foreground text-[11px]">
                          {new Date(record.timestamp).toLocaleString()}
                        </td>
                        <td className="p-3 font-semibold">
                          {record.action === "APPROVED" && (
                            <Badge className="bg-emerald-500/15 text-emerald-500 border-0 text-[10px] gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Approved
                            </Badge>
                          )}
                          {record.action === "REJECTED" && (
                            <Badge className="bg-rose-500/15 text-rose-500 border-0 text-[10px] gap-1">
                              <XCircle className="w-3 h-3" /> Rejected
                            </Badge>
                          )}
                          {record.action === "SUBMITTED" && (
                            <Badge className="bg-blue-500/15 text-blue-400 border-0 text-[10px] gap-1">
                              <Clock className="w-3 h-3" /> Submitted
                            </Badge>
                          )}
                          {record.action === "EMERGENCY_OVERRIDE" && (
                            <Badge className="bg-amber-500/20 text-amber-400 border-0 text-[10px] gap-1">
                              <Zap className="w-3 h-3" /> Emergency Override
                            </Badge>
                          )}
                        </td>
                        <td className="p-3">
                          <span className="font-mono text-foreground font-medium">
                            {record.document_number}
                          </span>
                          <span className="text-[10px] text-muted-foreground block">
                            {record.document_type}
                          </span>
                        </td>
                        <td className="p-3 font-semibold text-foreground">
                          ${record.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3">
                          <span className="text-foreground">{record.actor}</span>
                          <span className="text-[10px] font-mono text-muted-foreground block">{record.actor_role}</span>
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {record.routing_tier}
                          </Badge>
                        </td>
                        <td className="p-3 text-muted-foreground max-w-xs truncate">
                          {record.rejection_reason || record.emergency_reason || record.notes || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* SUB-TAB 4: ARCHITECTURE & LIFECYCLE GUIDE */}
      {activeSubTab === "architecture" && (
        <Card className="bg-card/70 border-border/60">
          <CardHeader className="pb-3 border-b border-border/40">
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-500" />
              Blueprint Section #28: Approval Lifecycle Pipeline
            </CardTitle>
            <CardDescription className="text-xs">
              Specification of transaction progression, control gates, and ERP ledger posting guarantees.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="grid md:grid-cols-6 gap-3">
              {[
                { step: "1. Draft", desc: "Operational or manual creation with balanced lines", icon: FileText, color: "text-muted-foreground" },
                { step: "2. Submitted", desc: "Submitted for review; period & balance validated", icon: Clock, color: "text-blue-400" },
                { step: "3. Validation", desc: "System checks threshold, tier & maker-checker", icon: ShieldCheck, color: "text-amber-400" },
                { step: "4. Approver", desc: "Routed to Finance Mgr or Accounting Admin", icon: UserCheck, color: "text-purple-400" },
                { step: "5. Approved/Reject", desc: "Decision recorded with audit reason & timestamps", icon: CheckCircle2, color: "text-emerald-400" },
                { step: "6. Posted", desc: "Committed to General Ledger and subledgers", icon: Zap, color: "text-emerald-500" },
              ].map((item, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-muted/30 border border-border/40 flex flex-col justify-between">
                  <div>
                    <item.icon className={`w-5 h-5 ${item.color} mb-2`} />
                    <h4 className="font-semibold text-xs text-foreground">{item.step}</h4>
                    <p className="text-[11px] text-muted-foreground mt-1">{item.desc}</p>
                  </div>
                  {idx < 5 && (
                    <div className="flex justify-end pt-2 text-muted-foreground/40">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-muted/20 border border-border/40 space-y-2 text-xs">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Key Governance Controls & Rules:
              </h4>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground text-[11px]">
                <li><strong>Pre-Posting Lock:</strong> Transactions exceeding the configured approval threshold are strictly blocked from posting until signed off.</li>
                <li><strong>4-Eyes Principle:</strong> The creator/requester of a high-value entry cannot approve their own item (Segregation of Duties).</li>
                <li><strong>Rejection Transparency:</strong> Every rejection requires a recorded explanation, returning the item to draft for revisions.</li>
                <li><strong>Emergency Bypass Audit:</strong> Emergency posting is restricted to executive roles and creates an indelible heightened audit log.</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ACTION DIALOG MODALS */}
      {actionType && selectedItem && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-card border-border/60 shadow-xl">
            <CardHeader className="pb-3 border-b border-border/40">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  {actionType === "approve" && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  {actionType === "reject" && <XCircle className="w-4 h-4 text-rose-500" />}
                  {actionType === "emergency" && <Zap className="w-4 h-4 text-amber-500" />}
                  {actionType === "approve" && "Confirm Approval"}
                  {actionType === "reject" && "Reject Transaction"}
                  {actionType === "emergency" && "Emergency Manual Posting"}
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setActionType(null)} className="h-7 w-7 p-0">
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <CardDescription className="text-xs">
                {selectedItem.document_type.replace('_', ' ').toUpperCase()} #{selectedItem.document_number} — ${selectedItem.amount.toFixed(2)}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {actionType === "approve" && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    You are approving this transaction for General Ledger posting.
                  </p>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">Approval Notes (Optional)</label>
                    <Input
                      placeholder="e.g. Verified against invoice and packing slip"
                      value={actionNotes}
                      onChange={(e) => setActionNotes(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => setActionType(null)} className="h-8 text-xs">
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleApprove}
                      disabled={submittingAction}
                      className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {submittingAction ? "Approving..." : "Confirm Approval"}
                    </Button>
                  </div>
                </div>
              )}

              {actionType === "reject" && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Please provide an explicit business reason for rejecting this transaction. The requester will be notified to revise the draft.
                  </p>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">
                      Rejection Reason <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      placeholder="e.g. Missing cost-center allocation or supporting invoice"
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => setActionType(null)} className="h-8 text-xs">
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleReject}
                      disabled={submittingAction || !actionReason}
                      className="h-8 text-xs bg-rose-600 hover:bg-rose-700 text-white"
                    >
                      {submittingAction ? "Rejecting..." : "Reject Document"}
                    </Button>
                  </div>
                </div>
              )}

              {actionType === "emergency" && (
                <div className="space-y-3">
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-500 space-y-1">
                    <strong>Caution: Emergency Posting Control</strong>
                    <p className="text-[11px] text-muted-foreground">
                      Bypasses normal approval queues and posts directly to the General Ledger. A permanent heightened audit log will be generated.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">
                      Documented Justification <span className="text-rose-500">* (Min 10 chars)</span>
                    </label>
                    <Input
                      placeholder="e.g. Critical plant outage requiring urgent supplier part dispatch"
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => setActionType(null)} className="h-8 text-xs">
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleEmergencyOverride}
                      disabled={submittingAction || actionReason.trim().length < 10}
                      className="h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white"
                    >
                      {submittingAction ? "Posting..." : "Authorize Emergency Post"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ApprovalWorkflowTab;
