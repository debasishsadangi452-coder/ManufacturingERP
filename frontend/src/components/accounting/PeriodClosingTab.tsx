import React, { useState, useEffect } from "react";
import {
  Calendar,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  History,
  Scale,
  FileText,
  Search,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  Building2,
  RotateCcw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import {
  getFiscalYears,
  generateFiscalYearPeriods,
  closeFiscalYear,
  reopenFiscalYear,
  getAccountingPeriods,
  lockAccountingPeriod,
  unlockAccountingPeriod,
  closeAccountingPeriod,
  reopenAccountingPeriod,
  getPeriodClosingChecks,
  getPeriodTrialBalance,
  getPeriodAdjustments,
  getPeriodAuditTrail,
  PeriodClosingChecksResponse,
  TrialBalanceResponse,
  PeriodAuditLogItem,
} from "@/lib/api";

interface PeriodClosingTabProps {
  currency?: string;
  onRefreshSummary?: () => void;
}

export const PeriodClosingTab: React.FC<PeriodClosingTabProps> = ({
  currency = "USD",
  onRefreshSummary,
}) => {
  const { user } = useAuth();

  // Fiscal Years & Periods State
  const [fiscalYears, setFiscalYears] = useState<any[]>([]);
  const [selectedFyId, setSelectedFyId] = useState<string>("");
  const [periods, setPeriods] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state
  const [activePeriod, setActivePeriod] = useState<any | null>(null);

  // Closing Checks Modal
  const [checksOpen, setChecksOpen] = useState(false);
  const [checksLoading, setChecksLoading] = useState(false);
  const [closingChecks, setClosingChecks] = useState<PeriodClosingChecksResponse | null>(null);

  // Trial Balance Modal
  const [tbOpen, setTbOpen] = useState(false);
  const [tbLoading, setTbLoading] = useState(false);
  const [trialBalance, setTrialBalance] = useState<TrialBalanceResponse | null>(null);
  const [tbSearch, setTbSearch] = useState("");
  const [tbCategory, setTbCategory] = useState("all");

  // Adjustments Modal
  const [adjOpen, setAdjOpen] = useState(false);
  const [adjLoading, setAdjLoading] = useState(false);
  const [adjustments, setAdjustments] = useState<any[]>([]);

  // Reopen Modal
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState("");
  const [reopening, setReopening] = useState(false);

  // Close Period Modal (confirmation & notes)
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [closingNotes, setClosingNotes] = useState("");
  const [closingSubmitting, setClosingSubmitting] = useState(false);

  // Reopen Fiscal Year Modal
  const [reopenFyOpen, setReopenFyOpen] = useState(false);
  const [reopenFyReason, setReopenFyReason] = useState("");
  const [reopeningFy, setReopeningFy] = useState(false);

  // Close Fiscal Year Modal
  const [closeFyOpen, setCloseFyOpen] = useState(false);
  const [genClosingEntry, setGenClosingEntry] = useState(true);
  const [closingFySubmitting, setClosingFySubmitting] = useState(false);

  // Audit Trail Modal
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState<PeriodAuditLogItem[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Fetch Fiscal Years
  const fetchFiscalYears = async () => {
    try {
      const res = await getFiscalYears();
      const years = res.data || [];
      setFiscalYears(years);
      if (years.length > 0 && !selectedFyId) {
        setSelectedFyId(String(years[0].id));
      }
    } catch (err: any) {
      toast.error("Failed to fetch fiscal years: " + err.message);
    }
  };

  useEffect(() => {
    fetchFiscalYears();
  }, []);

  // Fetch periods when selected FY changes
  const fetchPeriods = async (fyId: string) => {
    if (!fyId) return;
    setLoading(true);
    try {
      const res = await getAccountingPeriods({ fiscal_year: Number(fyId) });
      setPeriods(res.data || []);
    } catch (err: any) {
      toast.error("Failed to fetch accounting periods: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedFyId) {
      fetchPeriods(selectedFyId);
    }
  }, [selectedFyId]);

  const selectedFy = fiscalYears.find((fy) => String(fy.id) === selectedFyId);

  // Generate 12 Periods
  const handleGeneratePeriods = async () => {
    if (!selectedFyId) return;
    try {
      await generateFiscalYearPeriods(Number(selectedFyId));
      toast.success("Generated 12 monthly accounting periods.");
      fetchPeriods(selectedFyId);
      fetchFiscalYears();
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      toast.error("Failed to generate periods: " + err.message);
    }
  };

  // Lock / Unlock Period
  const handleLockToggle = async (period: any) => {
    try {
      if (period.status === "open") {
        await lockAccountingPeriod(period.id);
        toast.success(`Period ${period.name} locked.`);
      } else if (period.status === "locked") {
        await unlockAccountingPeriod(period.id);
        toast.success(`Period ${period.name} unlocked.`);
      }
      fetchPeriods(selectedFyId);
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      toast.error("Action failed: " + err.message);
    }
  };

  // Open Closing Checks
  const handleOpenChecks = async (period: any) => {
    setActivePeriod(period);
    setChecksOpen(true);
    setChecksLoading(true);
    try {
      const res = await getPeriodClosingChecks(period.id);
      setClosingChecks(res.data);
    } catch (err: any) {
      toast.error("Failed to run closing checks: " + err.message);
    } finally {
      setChecksLoading(false);
    }
  };

  // Open Trial Balance
  const handleOpenTrialBalance = async (period: any) => {
    setActivePeriod(period);
    setTbOpen(true);
    setTbLoading(true);
    try {
      const res = await getPeriodTrialBalance(period.id);
      setTrialBalance(res.data);
    } catch (err: any) {
      toast.error("Failed to fetch Trial Balance: " + err.message);
    } finally {
      setTbLoading(false);
    }
  };

  // Open Adjustments
  const handleOpenAdjustments = async (period: any) => {
    setActivePeriod(period);
    setAdjOpen(true);
    setAdjLoading(true);
    try {
      const res = await getPeriodAdjustments(period.id);
      setAdjustments(res.data || []);
    } catch (err: any) {
      toast.error("Failed to fetch period adjustments: " + err.message);
    } finally {
      setAdjLoading(false);
    }
  };

  // Open Reopen Dialog
  const handleOpenReopen = (period: any) => {
    setActivePeriod(period);
    setReopenReason("");
    setReopenOpen(true);
  };

  // Execute Reopen
  const handleConfirmReopen = async () => {
    if (!activePeriod) return;
    if (!reopenReason.trim() || reopenReason.trim().length < 5) {
      toast.error("Please provide a specific reason of at least 5 characters.");
      return;
    }
    setReopening(true);
    try {
      await reopenAccountingPeriod(activePeriod.id, { reason: reopenReason.trim() });
      toast.success(`Period ${activePeriod.name} has been reopened.`);
      setReopenOpen(false);
      fetchPeriods(selectedFyId);
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Failed to reopen period: " + msg);
    } finally {
      setReopening(false);
    }
  };

  // Close Period Execution
  const handleOpenCloseConfirm = (period: any) => {
    setActivePeriod(period);
    setClosingNotes("");
    setCloseConfirmOpen(true);
  };

  const handleConfirmClose = async (force: boolean = false) => {
    if (!activePeriod) return;
    setClosingSubmitting(true);
    try {
      await closeAccountingPeriod(activePeriod.id, { force, reason: closingNotes });
      toast.success(`Period ${activePeriod.name} closed successfully.`);
      setCloseConfirmOpen(false);
      setChecksOpen(false);
      fetchPeriods(selectedFyId);
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Failed to close period: " + msg);
    } finally {
      setClosingSubmitting(false);
    }
  };

  // Audit Trail
  const handleOpenAudit = async (period: any) => {
    setActivePeriod(period);
    setAuditOpen(true);
    setAuditLoading(true);
    try {
      const res = await getPeriodAuditTrail(period.id);
      setAuditLogs(res.data || []);
    } catch (err: any) {
      toast.error("Failed to fetch audit trail: " + err.message);
    } finally {
      setAuditLoading(false);
    }
  };

  // Fiscal Year Close
  const handleConfirmCloseFy = async () => {
    if (!selectedFyId) return;
    setClosingFySubmitting(true);
    try {
      const res = await closeFiscalYear(Number(selectedFyId), { generate_closing_entry: genClosingEntry });
      const entryNum = res.data?.closing_entry_number;
      toast.success(`Fiscal year closed.${entryNum ? ` Closing entry ${entryNum} posted.` : ""}`);
      setCloseFyOpen(false);
      fetchFiscalYears();
      fetchPeriods(selectedFyId);
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Failed to close fiscal year: " + msg);
    } finally {
      setClosingFySubmitting(false);
    }
  };

  // Fiscal Year Reopen
  const handleConfirmReopenFy = async () => {
    if (!selectedFyId) return;
    if (!reopenFyReason.trim() || reopenFyReason.trim().length < 5) {
      toast.error("Please provide a reason of at least 5 characters.");
      return;
    }
    setReopeningFy(true);
    try {
      await reopenFiscalYear(Number(selectedFyId), { reason: reopenFyReason.trim() });
      toast.success("Fiscal year reopened.");
      setReopenFyOpen(false);
      fetchFiscalYears();
      fetchPeriods(selectedFyId);
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Failed to reopen fiscal year: " + msg);
    } finally {
      setReopeningFy(false);
    }
  };

  // KPIs
  const totalPeriods = periods.length;
  const openCount = periods.filter((p) => p.status === "open").length;
  const lockedCount = periods.filter((p) => p.status === "locked").length;
  const closedCount = periods.filter((p) => p.status === "closed").length;

  // Filtered periods
  const filteredPeriods = periods.filter((p) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return p.name.toLowerCase().includes(q) || String(p.period_number).includes(q) || p.status.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Top Header & Fiscal Year Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Period Closing & Fiscal Calendar
            </h2>
            <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5 text-xs">
              Blueprint #21 Active
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage accounting period lifecycles, run pre-closing checks, generate trial balance, and enforce posting boundaries.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Select value={selectedFyId} onValueChange={setSelectedFyId}>
            <SelectTrigger className="w-[190px] h-9 text-xs">
              <SelectValue placeholder="Select Fiscal Year" />
            </SelectTrigger>
            <SelectContent>
              {fiscalYears.map((fy) => (
                <SelectItem key={fy.id} value={String(fy.id)}>
                  {fy.name} ({fy.is_closed ? "Closed" : "Open"})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedFy && (
            <Badge
              variant="outline"
              className={
                selectedFy.is_closed
                  ? "border-rose-500/30 text-rose-600 bg-rose-500/10 text-xs"
                  : "border-emerald-500/30 text-emerald-600 bg-emerald-500/10 text-xs"
              }
            >
              {selectedFy.is_closed ? "FY CLOSED" : "FY OPEN"}
            </Badge>
          )}

          {selectedFy && periods.length === 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleGeneratePeriods}
              className="gap-1.5 text-xs h-9"
            >
              <Calendar className="h-3.5 w-3.5" />
              Generate 12 Periods
            </Button>
          )}

          {selectedFy && !selectedFy.is_closed && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCloseFyOpen(true)}
              className="gap-1.5 text-xs h-9 border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
              disabled={openCount > 0 || lockedCount > 0 || totalPeriods === 0}
              title={openCount > 0 ? "All periods must be closed before closing fiscal year" : ""}
            >
              <Lock className="h-3.5 w-3.5" />
              Close Fiscal Year
            </Button>
          )}

          {selectedFy && selectedFy.is_closed && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setReopenFyReason("");
                setReopenFyOpen(true);
              }}
              className="gap-1.5 text-xs h-9 border-amber-500/30 text-amber-600 hover:bg-amber-500/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reopen Fiscal Year
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() => fetchPeriods(selectedFyId)}
            className="h-9 w-9 p-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Periods</p>
              <p className="text-2xl font-bold text-foreground mt-0.5">{totalPeriods}</p>
              <p className="text-[10px] text-muted-foreground">Defined in {selectedFy?.name || "year"}</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <Calendar className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Open Periods</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{openCount}</p>
              <p className="text-[10px] text-muted-foreground">Accepting active postings</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Locked Periods</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">{lockedCount}</p>
              <p className="text-[10px] text-muted-foreground">Temporary posting freeze</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Lock className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Closed Periods</p>
              <p className="text-2xl font-bold text-slate-600 dark:text-slate-400 mt-0.5">{closedCount}</p>
              <p className="text-[10px] text-muted-foreground">Finalized accounting periods</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-slate-500/10 flex items-center justify-center text-slate-600 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Periods Table Card */}
      <Card className="border border-border/60">
        <CardHeader className="p-4 border-b border-border/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold">Accounting Periods Schedule</CardTitle>
            <CardDescription className="text-xs">
              Sequential periods for {selectedFy?.name}. Locked or closed periods enforce rigid posting lock-dates.
            </CardDescription>
          </div>

          <div className="w-full md:w-64">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search periods..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="text-xs bg-muted/30">
                <TableHead className="w-[60px] font-mono">#</TableHead>
                <TableHead>Period Name</TableHead>
                <TableHead>Date Range</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead>Governance Details</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground text-xs">
                    Loading accounting periods...
                  </TableCell>
                </TableRow>
              ) : filteredPeriods.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground text-xs">
                    {periods.length === 0
                      ? 'No periods found. Click "Generate 12 Periods" above to set up the fiscal calendar.'
                      : "No periods matching search criteria."}
                  </TableCell>
                </TableRow>
              ) : (
                filteredPeriods.map((p) => {
                  return (
                    <TableRow key={p.id} className="text-xs hover:bg-muted/20">
                      <TableCell className="font-mono text-muted-foreground font-semibold">
                        P{String(p.period_number).padStart(2, "0")}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {p.name}
                      </TableCell>
                      <TableCell className="font-mono text-muted-foreground">
                        {p.start_date} → {p.end_date}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={
                            p.status === "open"
                              ? "border-emerald-500/30 text-emerald-600 bg-emerald-500/10 text-[10px]"
                              : p.status === "locked"
                              ? "border-amber-500/30 text-amber-600 bg-amber-500/10 text-[10px]"
                              : "border-slate-500/30 text-slate-600 bg-slate-500/10 text-[10px]"
                          }
                        >
                          {p.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-[11px]">
                        {p.status === "closed" && (
                          <span>
                            Closed by {p.closed_by_email || "Finance"}
                            {p.closed_at ? ` on ${p.closed_at.slice(0, 10)}` : ""}
                          </span>
                        )}
                        {p.status === "locked" && (
                          <span>
                            Locked by {p.locked_by_email || "Finance"}
                            {p.locked_at ? ` on ${p.locked_at.slice(0, 10)}` : ""}
                          </span>
                        )}
                        {p.status === "open" && p.reopened_at && (
                          <span className="text-amber-600">
                            Reopened: "{p.reopen_reason?.slice(0, 30)}..."
                          </span>
                        )}
                        {p.status === "open" && !p.reopened_at && (
                          <span className="text-emerald-600">Active / Posting Allowed</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {/* Closing Checks */}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs gap-1 text-slate-700 dark:text-slate-300"
                            onClick={() => handleOpenChecks(p)}
                            title="Run 7 pre-closing verification checks"
                          >
                            <ShieldCheck className="h-3 w-3 text-primary" />
                            Checks
                          </Button>

                          {/* Trial Balance */}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs gap-1 text-slate-700 dark:text-slate-300"
                            onClick={() => handleOpenTrialBalance(p)}
                            title="Generate Period Trial Balance"
                          >
                            <Scale className="h-3 w-3 text-emerald-600" />
                            TB
                          </Button>

                          {/* Adjustments */}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs gap-1"
                            onClick={() => handleOpenAdjustments(p)}
                            title="View Adjusting & Closing Journal Entries"
                          >
                            <FileText className="h-3 w-3 text-purple-600" />
                            Adj
                          </Button>

                          {/* Lock / Unlock Toggle */}
                          {p.status === "open" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs gap-1 text-amber-600 hover:bg-amber-500/10"
                              onClick={() => handleLockToggle(p)}
                            >
                              <Lock className="h-3 w-3" />
                              Lock
                            </Button>
                          )}
                          {p.status === "locked" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs gap-1 text-emerald-600 hover:bg-emerald-500/10"
                              onClick={() => handleLockToggle(p)}
                            >
                              <Unlock className="h-3 w-3" />
                              Unlock
                            </Button>
                          )}

                          {/* Close Period */}
                          {p.status !== "closed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs gap-1 border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                              onClick={() => handleOpenCloseConfirm(p)}
                            >
                              Close
                            </Button>
                          )}

                          {/* Reopen Period */}
                          {p.status === "closed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs gap-1 border-amber-500/30 text-amber-600 hover:bg-amber-500/10"
                              onClick={() => handleOpenReopen(p)}
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reopen
                            </Button>
                          )}

                          {/* Audit Trail */}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            onClick={() => handleOpenAudit(p)}
                            title="Period Lifecycle History"
                          >
                            <History className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ========================================================================= */}
      {/* MODAL 1: CLOSING CHECKS                                                  */}
      {/* ========================================================================= */}
      <Dialog open={checksOpen} onOpenChange={setChecksOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <DialogTitle>Pre-Closing Verification Checklist</DialogTitle>
            </div>
            <DialogDescription>
              Review open items, trial balance equilibrium, and subledger reconciliation for{" "}
              <span className="font-semibold text-foreground">{activePeriod?.name}</span>.
            </DialogDescription>
          </DialogHeader>

          {checksLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Running 7 closing integrity checks...
            </div>
          ) : closingChecks ? (
            <div className="space-y-4 my-2">
              {/* Overall status banner */}
              <div
                className={`p-3 rounded-lg border flex items-center justify-between ${
                  closingChecks.can_close
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {closingChecks.can_close ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-rose-600" />
                  )}
                  <div>
                    <p className="text-xs font-bold">
                      {closingChecks.can_close
                        ? "Period is Ready for Closing"
                        : "Closing Blocked by Critical Issues"}
                    </p>
                    <p className="text-[11px] opacity-90">
                      {closingChecks.pass_count} Passed • {closingChecks.warning_count} Warnings •{" "}
                      {closingChecks.blocker_count} Blockers
                    </p>
                  </div>
                </div>

                <Badge variant="outline" className="text-xs">
                  {closingChecks.can_close ? "ELIGIBLE" : "BLOCKED"}
                </Badge>
              </div>

              {/* Checklist items */}
              <div className="space-y-2">
                {closingChecks.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className="p-3 rounded-md border border-border/60 bg-muted/20 flex items-start gap-3"
                  >
                    <div className="mt-0.5">
                      {chk.status === "pass" && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                      {chk.status === "warning" && (
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                      )}
                      {chk.status === "blocker" && (
                        <AlertCircle className="h-4 w-4 text-rose-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-foreground">{chk.name}</p>
                        <Badge
                          variant="outline"
                          className={
                            chk.status === "pass"
                              ? "text-[10px] text-emerald-600 border-emerald-500/30 bg-emerald-500/5"
                              : chk.status === "warning"
                              ? "text-[10px] text-amber-600 border-amber-500/30 bg-amber-500/5"
                              : "text-[10px] text-rose-600 border-rose-500/30 bg-rose-500/5"
                          }
                        >
                          {chk.status.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-xs text-foreground mt-0.5">{chk.message}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{chk.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setChecksOpen(false)}>
              Close
            </Button>
            {activePeriod?.status !== "closed" && (
              <Button
                size="sm"
                variant="destructive"
                disabled={checksLoading || (closingChecks && !closingChecks.can_close)}
                onClick={() => {
                  setChecksOpen(false);
                  handleOpenCloseConfirm(activePeriod);
                }}
              >
                Proceed to Close Period
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 2: TRIAL BALANCE                                                    */}
      {/* ========================================================================= */}
      <Dialog open={tbOpen} onOpenChange={setTbOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-emerald-600" />
                <DialogTitle>Period Trial Balance — {activePeriod?.name}</DialogTitle>
              </div>
              {trialBalance && (
                <Badge
                  variant="outline"
                  className={
                    trialBalance.totals.is_balanced
                      ? "border-emerald-500/30 text-emerald-600 bg-emerald-500/10 text-xs"
                      : "border-rose-500/30 text-rose-600 bg-rose-500/10 text-xs"
                  }
                >
                  {trialBalance.totals.is_balanced
                    ? "BALANCED (DR = CR)"
                    : `OUT OF BALANCE (${trialBalance.totals.difference})`}
                </Badge>
              )}
            </div>
            <DialogDescription>
              Cumulative general ledger trial balance verification for period {activePeriod?.start_date} →{" "}
              {activePeriod?.end_date}.
            </DialogDescription>
          </DialogHeader>

          {tbLoading ? (
            <div className="py-16 text-center text-xs text-muted-foreground">
              Computing trial balance accounts...
            </div>
          ) : trialBalance ? (
            <div className="space-y-3">
              {/* Search & Category Filter */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search accounts by code or name..."
                    value={tbSearch}
                    onChange={(e) => setTbSearch(e.target.value)}
                    className="pl-8 h-8 text-xs"
                  />
                </div>
                <Select value={tbCategory} onValueChange={setTbCategory}>
                  <SelectTrigger className="w-[140px] h-8 text-xs">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="asset">Assets</SelectItem>
                    <SelectItem value="liability">Liabilities</SelectItem>
                    <SelectItem value="equity">Equity</SelectItem>
                    <SelectItem value="revenue">Revenue</SelectItem>
                    <SelectItem value="expense">Expenses</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Table */}
              <div className="rounded-md border border-border/60 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs bg-muted/40">
                      <TableHead className="w-[70px]">Code</TableHead>
                      <TableHead>Account Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Period DR</TableHead>
                      <TableHead className="text-right">Period CR</TableHead>
                      <TableHead className="text-right font-semibold">Closing DR</TableHead>
                      <TableHead className="text-right font-semibold">Closing CR</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {trialBalance.accounts
                      .filter((acc) => {
                        if (tbCategory !== "all" && acc.category !== tbCategory) return false;
                        if (!tbSearch) return true;
                        const s = tbSearch.toLowerCase();
                        return acc.code.toLowerCase().includes(s) || acc.name.toLowerCase().includes(s);
                      })
                      .map((acc) => (
                        <TableRow key={acc.account_id} className="text-xs hover:bg-muted/20">
                          <TableCell className="font-mono font-medium">{acc.code}</TableCell>
                          <TableCell className="font-medium">{acc.name}</TableCell>
                          <TableCell className="capitalize text-muted-foreground">{acc.category}</TableCell>
                          <TableCell className="text-right font-mono">
                            {DecimalValue(acc.period_debit)}
                          </TableCell>
                          <TableCell className="text-right font-mono">
                            {DecimalValue(acc.period_credit)}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-emerald-600">
                            {acc.closing_debit !== "0.00" ? DecimalValue(acc.closing_debit) : "-"}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-blue-600">
                            {acc.closing_credit !== "0.00" ? DecimalValue(acc.closing_credit) : "-"}
                          </TableCell>
                        </TableRow>
                      ))}

                    {/* Totals Row */}
                    <TableRow className="text-xs font-bold bg-muted/60 border-t-2 border-border">
                      <TableCell colSpan={3} className="uppercase tracking-wider">
                        Grand Totals ({trialBalance.totals.total_accounts} accounts)
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {DecimalValue(trialBalance.totals.total_period_debit)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {DecimalValue(trialBalance.totals.total_period_credit)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-emerald-600">
                        {DecimalValue(trialBalance.totals.total_closing_debit)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-blue-600">
                        {DecimalValue(trialBalance.totals.total_closing_credit)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button size="sm" variant="outline" onClick={() => setTbOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 3: PERIOD ADJUSTMENTS                                               */}
      {/* ========================================================================= */}
      <Dialog open={adjOpen} onOpenChange={setAdjOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-purple-600" />
              <DialogTitle>Period Adjustments — {activePeriod?.name}</DialogTitle>
            </div>
            <DialogDescription>
              All adjusting and closing journal entries posted or drafted for this period.
            </DialogDescription>
          </DialogHeader>

          {adjLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Loading adjusting entries...
            </div>
          ) : adjustments.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground border rounded-md">
              No adjusting or closing journal entries recorded for {activePeriod?.name}.
            </div>
          ) : (
            <div className="space-y-2">
              <Table>
                <TableHeader>
                  <TableRow className="text-xs bg-muted/30">
                    <TableHead>Entry #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Narration</TableHead>
                    <TableHead className="text-right">Total Debit</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {adjustments.map((entry) => (
                    <TableRow key={entry.id} className="text-xs">
                      <TableCell className="font-mono font-medium">{entry.entry_number}</TableCell>
                      <TableCell className="font-mono text-muted-foreground">{entry.transaction_date}</TableCell>
                      <TableCell className="capitalize">{entry.entry_type}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{entry.description}</TableCell>
                      <TableCell className="text-right font-mono font-semibold">
                        {DecimalValue(entry.total_debit)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="text-[10px]">
                          {entry.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <DialogFooter>
            <Button size="sm" variant="outline" onClick={() => setAdjOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 4: REOPEN PERIOD CONFIRMATION                                       */}
      {/* ========================================================================= */}
      <Dialog open={reopenOpen} onOpenChange={setReopenOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-amber-600" />
              <DialogTitle>Reopen Accounting Period</DialogTitle>
            </div>
            <DialogDescription>
              Reopening <span className="font-semibold text-foreground">{activePeriod?.name}</span> will allow new transactions and postings to be entered for this date range.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-md text-xs text-amber-800 dark:text-amber-300">
              <p className="font-semibold">Governance & Audit Requirement:</p>
              <p className="text-[11px] mt-0.5">
                All period reopenings are immutably logged with your user credentials, timestamp, and justification.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Reason for Reopening <span className="text-rose-500">*</span>
              </Label>
              <Textarea
                placeholder="e.g. Late vendor bill adjustment or auditor requested reclassification..."
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                className="text-xs min-h-[80px]"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setReopenOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-amber-600 hover:bg-amber-700 text-white"
              disabled={reopening || !reopenReason.trim() || reopenReason.trim().length < 5}
              onClick={handleConfirmReopen}
            >
              {reopening ? "Reopening..." : "Confirm & Reopen Period"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 5: CLOSE PERIOD CONFIRMATION                                        */}
      {/* ========================================================================= */}
      <Dialog open={closeConfirmOpen} onOpenChange={setCloseConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-rose-600" />
              <DialogTitle>Finalize & Close Period</DialogTitle>
            </div>
            <DialogDescription>
              Finalizing <span className="font-semibold text-foreground">{activePeriod?.name}</span> will lock the posting boundary and prevent any future postings into this date range without an authorized reopening.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Closing Notes (Optional)</Label>
              <Input
                placeholder="e.g. Month-end close completed following reconciliation."
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                className="text-xs"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setCloseConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={closingSubmitting}
              onClick={() => handleConfirmClose(false)}
            >
              {closingSubmitting ? "Closing..." : "Confirm & Close Period"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 6: CLOSE FISCAL YEAR                                                */}
      {/* ========================================================================= */}
      <Dialog open={closeFyOpen} onOpenChange={setCloseFyOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-rose-600" />
              <DialogTitle>Close Fiscal Year — {selectedFy?.name}</DialogTitle>
            </div>
            <DialogDescription>
              All accounting periods in this fiscal year are closed. This action will finalize corporate books for the entire fiscal year.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="p-3 bg-muted/40 border border-border/60 rounded-md text-xs space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={genClosingEntry}
                  onChange={(e) => setGenClosingEntry(e.target.checked)}
                  className="rounded border-border text-primary"
                />
                <span className="font-semibold text-foreground">
                  Post Year-End Closing Entry to Retained Earnings
                </span>
              </label>
              <p className="text-[11px] text-muted-foreground pl-5">
                Automatically zeroes out all Operating Revenue and Operating Expense accounts and credits/debits the Net Income to Retained Earnings account.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setCloseFyOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={closingFySubmitting}
              onClick={handleConfirmCloseFy}
            >
              {closingFySubmitting ? "Finalizing FY..." : "Close Fiscal Year"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 7: REOPEN FISCAL YEAR                                               */}
      {/* ========================================================================= */}
      <Dialog open={reopenFyOpen} onOpenChange={setReopenFyOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-amber-600" />
              <DialogTitle>Reopen Fiscal Year — {selectedFy?.name}</DialogTitle>
            </div>
            <DialogDescription>
              Reopen a closed fiscal year to allow audited restatements.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Authorized Reason <span className="text-rose-500">*</span>
              </Label>
              <Textarea
                placeholder="e.g. Board approved restatement or auditor requested year-end adjustment..."
                value={reopenFyReason}
                onChange={(e) => setReopenFyReason(e.target.value)}
                className="text-xs min-h-[80px]"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setReopenFyOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-amber-600 hover:bg-amber-700 text-white"
              disabled={reopeningFy || !reopenFyReason.trim() || reopenFyReason.trim().length < 5}
              onClick={handleConfirmReopenFy}
            >
              {reopeningFy ? "Reopening FY..." : "Confirm & Reopen Fiscal Year"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 8: AUDIT TRAIL                                                      */}
      {/* ========================================================================= */}
      <Dialog open={auditOpen} onOpenChange={setAuditOpen}>
        <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-primary" />
              <DialogTitle>Period Audit Trail — {activePeriod?.name}</DialogTitle>
            </div>
            <DialogDescription>
              Immutable record of all lifecycle transitions, lock states, and checks.
            </DialogDescription>
          </DialogHeader>

          {auditLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Loading audit history...
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground border rounded-md">
              No audit log entries recorded for this period yet.
            </div>
          ) : (
            <div className="space-y-3 py-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-md border border-border/60 bg-muted/10 flex items-start gap-3"
                >
                  <div className="mt-1">
                    {log.action === "LOCKED" && <Lock className="h-4 w-4 text-amber-600" />}
                    {log.action === "UNLOCKED" && <Unlock className="h-4 w-4 text-emerald-600" />}
                    {log.action === "CLOSED" && <CheckCircle2 className="h-4 w-4 text-slate-600" />}
                    {log.action === "REOPENED" && <RotateCcw className="h-4 w-4 text-amber-600" />}
                    {log.action === "CHECKS_RUN" && <ShieldCheck className="h-4 w-4 text-primary" />}
                    {log.action === "YEAR_END_CLOSED" && <Building2 className="h-4 w-4 text-rose-600" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-foreground">{log.action}</span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {log.timestamp ? log.timestamp.replace("T", " ").slice(0, 19) : ""}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Performed by: <span className="text-foreground">{log.performed_by_email || "System"}</span>
                    </p>
                    {log.reason && (
                      <p className="text-xs italic text-amber-700 dark:text-amber-400 mt-1">
                        Reason: "{log.reason}"
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button size="sm" variant="outline" onClick={() => setAuditOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

function DecimalValue(val: any) {
  if (val === null || val === undefined || val === "") return "-";
  const num = typeof val === "number" ? val : parseFloat(val);
  if (isNaN(num)) return val;
  return num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
