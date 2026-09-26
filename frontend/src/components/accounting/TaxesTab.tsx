import React, { useState, useEffect } from "react";
import {
  Percent,
  Plus,
  Search,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCcw,
  SlidersHorizontal,
  Landmark,
  ExternalLink,
  ChevronRight,
  History,
  ShieldCheck,
  Building,
  Calculator,
  FileSpreadsheet,
  CheckCheck,
  Scale,
  Sparkles,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  getTaxCodes,
  createTaxCode,
  updateTaxCode,
  toggleTaxCodeActive,
  seedDefaultTaxCodes,
  calculateTaxPreview,
  getTaxSummary,
  getTaxReport,
  getTaxTransactionLines,
  reverseTaxTransactionLine,
  getTaxAdjustments,
  createTaxAdjustment,
  postTaxAdjustment,
  reverseTaxAdjustment,
  getTaxAuditTrail,
  TaxCodeItem,
  TaxTransactionLineItem,
  TaxAdjustmentItem,
  TaxSummaryResponse,
  TaxReportResponse,
  TaxAuditLogItem,
} from "@/lib/api";

interface TaxesTabProps {
  accounts: any[];
  currency: string;
}

export default function TaxesTab({ accounts, currency }: TaxesTabProps) {
  const [subTab, setSubTab] = useState<"codes" | "transactions" | "adjustments" | "report">("codes");
  const [loading, setLoading] = useState(true);

  // Data states
  const [summary, setSummary] = useState<TaxSummaryResponse | null>(null);
  const [taxCodes, setTaxCodes] = useState<TaxCodeItem[]>([]);
  const [taxLines, setTaxLines] = useState<TaxTransactionLineItem[]>([]);
  const [adjustments, setAdjustments] = useState<TaxAdjustmentItem[]>([]);
  const [report, setReport] = useState<TaxReportResponse | null>(null);
  const [auditLogs, setAuditLogs] = useState<TaxAuditLogItem[]>([]);

  // Filters
  const [searchCode, setSearchCode] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [searchLines, setSearchLines] = useState("");
  const [filterModule, setFilterModule] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modals
  const [isCreateCodeOpen, setIsCreateCodeOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<TaxCodeItem | null>(null);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [isReverseLineModalOpen, setIsReverseLineModalOpen] = useState(false);
  const [selectedLineForReverse, setSelectedLineForReverse] = useState<TaxTransactionLineItem | null>(null);
  const [reversalReason, setReversalReason] = useState("");
  const [isAuditTrailOpen, setIsAuditTrailOpen] = useState(false);

  // Forms
  const [codeForm, setCodeForm] = useState({
    code: "",
    name: "",
    description: "",
    rate: "10.0000",
    tax_type: "both",
    calculation_mode: "exclusive",
    tax_account: "",
    is_recoverable: true,
    is_active: true,
  });

  const [calcForm, setCalcForm] = useState({
    amount: "100.00",
    tax_code_id: "",
    tax_rate: "10.0000",
    calculation_mode: "exclusive",
  });
  const [calcResult, setCalcResult] = useState<any>(null);

  const [adjForm, setAdjForm] = useState({
    tax_code_id: "",
    tax_account_id: "",
    offset_account_id: "",
    adjustment_direction: "increase_liability",
    taxable_amount: "0.00",
    tax_amount: "",
    adjustment_date: new Date().toISOString().split("T")[0],
    reason: "",
    auto_post: true,
  });

  // Load Data
  const loadAllData = async () => {
    setLoading(true);
    try {
      const [sumRes, codesRes, linesRes, adjRes] = await Promise.all([
        getTaxSummary(),
        getTaxCodes(),
        getTaxTransactionLines(),
        getTaxAdjustments(),
      ]);
      setSummary(sumRes.data);
      setTaxCodes(codesRes.data);
      setTaxLines(linesRes.data);
      setAdjustments(adjRes.data);
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || "Failed to load tax layer data");
    } finally {
      setLoading(false);
    }
  };

  const loadReport = async () => {
    try {
      const res = await getTaxReport({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
      setReport(res.data);
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to load tax report");
    }
  };

  const loadAuditTrail = async () => {
    try {
      const res = await getTaxAuditTrail();
      setAuditLogs(res.data);
      setIsAuditTrailOpen(true);
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to fetch audit trail");
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (subTab === "report") {
      loadReport();
    }
  }, [subTab, startDate, endDate]);

  // Handle Tax Code Save
  const handleSaveTaxCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeForm.code || !codeForm.name || !codeForm.tax_account) {
      toast.error("Please fill in code, name, and tax account.");
      return;
    }
    try {
      if (editingCode) {
        await updateTaxCode(editingCode.id, {
          name: codeForm.name,
          description: codeForm.description,
          rate: codeForm.rate,
          tax_type: codeForm.tax_type,
          calculation_mode: codeForm.calculation_mode,
          tax_account: codeForm.tax_account,
          is_recoverable: codeForm.is_recoverable,
        });
        toast.success(`Tax code ${codeForm.code} updated successfully.`);
      } else {
        await createTaxCode({
          code: codeForm.code.toUpperCase(),
          name: codeForm.name,
          description: codeForm.description,
          rate: codeForm.rate,
          tax_type: codeForm.tax_type,
          calculation_mode: codeForm.calculation_mode,
          tax_account: codeForm.tax_account,
          is_recoverable: codeForm.is_recoverable,
          is_active: codeForm.is_active,
        });
        toast.success(`Tax code ${codeForm.code} created successfully.`);
      }
      setIsCreateCodeOpen(false);
      setEditingCode(null);
      loadAllData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Error saving tax code");
    }
  };

  // Toggle Active
  const handleToggleActive = async (id: number) => {
    try {
      await toggleTaxCodeActive(id);
      toast.success("Tax code status toggled.");
      loadAllData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to toggle status");
    }
  };

  // Seed Defaults
  const handleSeedDefaults = async () => {
    try {
      const res = await seedDefaultTaxCodes();
      toast.success(res.data.message || "Standard tax codes seeded successfully.");
      loadAllData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to seed default tax codes");
    }
  };

  // Live Calculator Simulator
  const handleRunCalculator = async () => {
    try {
      const res = await calculateTaxPreview({
        amount: calcForm.amount,
        tax_code_id: calcForm.tax_code_id ? parseInt(calcForm.tax_code_id) : undefined,
        tax_rate: calcForm.tax_code_id ? undefined : calcForm.tax_rate,
        calculation_mode: calcForm.calculation_mode,
      });
      setCalcResult(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Calculation failed");
    }
  };

  // Create Tax Adjustment
  const handleCreateAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjForm.tax_account_id || !adjForm.offset_account_id || !adjForm.tax_amount || !adjForm.reason) {
      toast.error("Please fill in tax account, offset account, tax amount, and justification reason.");
      return;
    }
    try {
      await createTaxAdjustment({
        tax_code_id: adjForm.tax_code_id ? parseInt(adjForm.tax_code_id) : undefined,
        tax_account_id: parseInt(adjForm.tax_account_id),
        offset_account_id: parseInt(adjForm.offset_account_id),
        adjustment_direction: adjForm.adjustment_direction,
        taxable_amount: adjForm.taxable_amount,
        tax_amount: adjForm.tax_amount,
        adjustment_date: adjForm.adjustment_date,
        reason: adjForm.reason,
        auto_post: adjForm.auto_post,
      });
      toast.success("Tax adjustment recorded successfully.");
      setIsAdjustmentModalOpen(false);
      setAdjForm({
        tax_code_id: "",
        tax_account_id: "",
        offset_account_id: "",
        adjustment_direction: "increase_liability",
        taxable_amount: "0.00",
        tax_amount: "",
        adjustment_date: new Date().toISOString().split("T")[0],
        reason: "",
        auto_post: true,
      });
      loadAllData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to create adjustment");
    }
  };

  // Post Draft Adjustment
  const handlePostAdjustment = async (id: number) => {
    try {
      await postTaxAdjustment(id);
      toast.success("Tax adjustment posted to General Ledger.");
      loadAllData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to post adjustment");
    }
  };

  // Reverse Adjustment
  const handleReverseAdjustment = async (id: number) => {
    const reason = prompt("Enter reversal justification reason:");
    if (!reason) return;
    try {
      await reverseTaxAdjustment(id, { reason });
      toast.success("Tax adjustment reversed successfully.");
      loadAllData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to reverse adjustment");
    }
  };

  // Reverse Tax Line
  const handleReverseLine = async () => {
    if (!selectedLineForReverse || !reversalReason.trim()) {
      toast.error("Please provide a reason for reversal.");
      return;
    }
    try {
      await reverseTaxTransactionLine(selectedLineForReverse.id, { reason: reversalReason });
      toast.success(`Tax transaction line #${selectedLineForReverse.id} reversed.`);
      setIsReverseLineModalOpen(false);
      setSelectedLineForReverse(null);
      setReversalReason("");
      loadAllData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to reverse line");
    }
  };

  // Filtered lists
  const filteredCodes = taxCodes.filter((c) => {
    const matchesSearch =
      c.code.toLowerCase().includes(searchCode.toLowerCase()) ||
      c.name.toLowerCase().includes(searchCode.toLowerCase());
    const matchesType = filterType === "all" || c.tax_type === filterType;
    return matchesSearch && matchesType;
  });

  const filteredLines = taxLines.filter((l) => {
    const matchesSearch =
      l.source_reference.toLowerCase().includes(searchLines.toLowerCase()) ||
      l.tax_code_str.toLowerCase().includes(searchLines.toLowerCase()) ||
      l.tax_account_name.toLowerCase().includes(searchLines.toLowerCase());
    const matchesModule = filterModule === "all" || l.source_module === filterModule;
    return matchesSearch && matchesModule;
  });

  return (
    <div className="space-y-6">
      {/* HEADER / ACTIONS */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Percent className="h-6 w-6 text-primary" />
            Tax Layer & Master Rates
          </h2>
          <p className="text-sm text-muted-foreground">
            Blueprint #19 — Configurable tax codes, inclusive/exclusive calculations, transaction breakdown, and GL reconciliation.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCalculatorOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Calculator className="h-4 w-4" />
            Tax Simulator
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={loadAuditTrail}
            className="flex items-center gap-1.5"
          >
            <History className="h-4 w-4" />
            Audit Trail
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={loadAllData}
            disabled={loading}
            className="flex items-center gap-1.5"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingCode(null);
              setCodeForm({
                code: "",
                name: "",
                description: "",
                rate: "10.0000",
                tax_type: "both",
                calculation_mode: "exclusive",
                tax_account: "",
                is_recoverable: true,
                is_active: true,
              });
              setIsCreateCodeOpen(true);
            }}
            className="flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            New Tax Code
          </Button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border border-border/60 bg-card/60 backdrop-blur">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Total Taxable Base
              </p>
              <h3 className="text-2xl font-bold mt-1">
                {currency} {Number(summary?.total_taxable_amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">Across all non-reversed postings</p>
            </div>
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <Layers className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Total Tax Incurred / Collected
              </p>
              <h3 className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
                {currency} {Number(summary?.total_tax_amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">Authoritative backend calculated</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Percent className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Active Tax Codes
              </p>
              <h3 className="text-2xl font-bold mt-1">
                {summary?.active_tax_codes_count || taxCodes.filter(c => c.is_active).length}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">Configured master rates</p>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <CheckCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Tax Transactions
              </p>
              <h3 className="text-2xl font-bold mt-1">
                {summary?.total_transactions_count || taxLines.length}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">Granular document breakdown</p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SUBTABS */}
      <Tabs value={subTab} onValueChange={(val: any) => setSubTab(val)} className="space-y-4">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="codes" className="flex items-center gap-1.5">
            <Percent className="h-4 w-4" />
            Tax Codes ({taxCodes.length})
          </TabsTrigger>
          <TabsTrigger value="transactions" className="flex items-center gap-1.5">
            <FileSpreadsheet className="h-4 w-4" />
            Tax Transactions ({taxLines.length})
          </TabsTrigger>
          <TabsTrigger value="adjustments" className="flex items-center gap-1.5">
            <Scale className="h-4 w-4" />
            Tax Adjustments ({adjustments.length})
          </TabsTrigger>
          <TabsTrigger value="report" className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            Reconciliation & Report
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: TAX CODES */}
        <TabsContent value="codes" className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="h-4 w-4 absolute left-2.5 top-2.5 text-muted-foreground" />
                <Input
                  placeholder="Search code or description..."
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[140px] h-9 text-xs">
                  <SelectValue placeholder="All Scopes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Scopes</SelectItem>
                  <SelectItem value="sales">Sales (Output)</SelectItem>
                  <SelectItem value="purchase">Purchase (Input)</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSeedDefaults}
              className="flex items-center gap-1.5 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Seed Standard Rates
            </Button>
          </div>

          <Card className="border border-border/60">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name / Description</TableHead>
                    <TableHead className="text-right">Rate (%)</TableHead>
                    <TableHead>Calculation Mode</TableHead>
                    <TableHead>Tax Scope</TableHead>
                    <TableHead>GL Account Mapping</TableHead>
                    <TableHead>Recoverable</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCodes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                        No tax codes found. Click "Seed Standard Rates" or "New Tax Code" to create one.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCodes.map((code) => (
                      <TableRow key={code.id}>
                        <TableCell className="font-semibold text-primary">{code.code}</TableCell>
                        <TableCell>
                          <div className="font-medium text-xs">{code.name}</div>
                          {code.description && (
                            <div className="text-[11px] text-muted-foreground">{code.description}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">
                          {Number(code.rate).toFixed(2)}%
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize text-[11px]">
                            {code.calculation_mode}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize text-[11px]">
                            {code.tax_type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-mono">{code.tax_account_code}</div>
                          <div className="text-[11px] text-muted-foreground">{code.tax_account_name}</div>
                        </TableCell>
                        <TableCell>
                          {code.is_recoverable ? (
                            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
                              Yes
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground text-[10px]">
                              No
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {code.is_active ? (
                            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground text-[10px]">
                              Inactive
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingCode(code);
                                setCodeForm({
                                  code: code.code,
                                  name: code.name,
                                  description: code.description,
                                  rate: String(code.rate),
                                  tax_type: code.tax_type,
                                  calculation_mode: code.calculation_mode,
                                  tax_account: String(code.tax_account),
                                  is_recoverable: code.is_recoverable,
                                  is_active: code.is_active,
                                });
                                setIsCreateCodeOpen(true);
                              }}
                              className="h-7 text-xs px-2"
                            >
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleActive(code.id)}
                              className="h-7 text-xs px-2 text-muted-foreground"
                            >
                              {code.is_active ? "Deactivate" : "Activate"}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 2: TAX TRANSACTIONS */}
        <TabsContent value="transactions" className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="h-4 w-4 absolute left-2.5 top-2.5 text-muted-foreground" />
                <Input
                  placeholder="Search reference or account..."
                  value={searchLines}
                  onChange={(e) => setSearchLines(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>
              <Select value={filterModule} onValueChange={setFilterModule}>
                <SelectTrigger className="w-[140px] h-9 text-xs">
                  <SelectValue placeholder="All Modules" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Modules</SelectItem>
                  <SelectItem value="sales">Sales Invoices</SelectItem>
                  <SelectItem value="purchases">Purchase Bills</SelectItem>
                  <SelectItem value="expenses">Expenses</SelectItem>
                  <SelectItem value="tax_adjustment">Adjustments</SelectItem>
                  <SelectItem value="manual">Manual Direct</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Card className="border border-border/60">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Document / Reference</TableHead>
                    <TableHead>Module</TableHead>
                    <TableHead>Tax Code</TableHead>
                    <TableHead className="text-right">Base Amount</TableHead>
                    <TableHead className="text-right">Rate</TableHead>
                    <TableHead className="text-right">Tax Amount</TableHead>
                    <TableHead className="text-right">Total Gross</TableHead>
                    <TableHead>GL Account</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLines.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                        No transaction tax lines recorded.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLines.map((line) => (
                      <TableRow key={line.id}>
                        <TableCell className="font-mono text-xs">{line.transaction_date}</TableCell>
                        <TableCell>
                          <div className="font-semibold text-xs">{line.source_reference}</div>
                          {line.journal_entry_number && (
                            <div className="text-[11px] text-muted-foreground font-mono">
                              JE: {line.journal_entry_number}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize text-[10px]">
                            {line.source_module}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold text-xs">{line.tax_code_str || "CUSTOM"}</span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {currency} {Number(line.taxable_amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {Number(line.tax_rate).toFixed(2)}%
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          {currency} {Number(line.tax_amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-muted-foreground">
                          {currency} {Number(line.total_amount).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-mono">{line.tax_account_code}</div>
                          <div className="text-[11px] text-muted-foreground truncate max-w-[120px]">
                            {line.tax_account_name}
                          </div>
                        </TableCell>
                        <TableCell>
                          {line.is_reversed ? (
                            <Badge variant="outline" className="text-rose-600 border-rose-500/20 text-[10px]">
                              Reversed
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
                              Posted
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {!line.is_reversed && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedLineForReverse(line);
                                setReversalReason("");
                                setIsReverseLineModalOpen(true);
                              }}
                              className="h-7 text-xs px-2 text-rose-600 hover:text-rose-700 hover:bg-rose-500/10"
                            >
                              Reverse
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 3: TAX ADJUSTMENTS */}
        <TabsContent value="adjustments" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Controlled double-entry adjustments modifying tax liability or input credits with full audit trails.
            </p>
            <Button
              size="sm"
              onClick={() => setIsAdjustmentModalOpen(true)}
              className="flex items-center gap-1.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              New Adjustment
            </Button>
          </div>

          <Card className="border border-border/60">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Adjustment #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Direction</TableHead>
                    <TableHead>Tax Account</TableHead>
                    <TableHead>Offset Account</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {adjustments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                        No tax adjustments on record.
                      </TableCell>
                    </TableRow>
                  ) : (
                    adjustments.map((adj) => (
                      <TableRow key={adj.id}>
                        <TableCell className="font-semibold text-primary text-xs">{adj.adjustment_number}</TableCell>
                        <TableCell className="font-mono text-xs">{adj.adjustment_date}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px]">
                            {adj.adjustment_direction.replace("_", " ").toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs font-mono">{adj.tax_account_code} - {adj.tax_account_name}</span>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs font-mono">{adj.offset_account_code} - {adj.offset_account_name}</span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-bold">
                          {currency} {Number(adj.tax_amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">{adj.reason}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              adj.status === "posted"
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                : adj.status === "reversed"
                                ? "bg-rose-500/10 text-rose-600 border-rose-500/20"
                                : "bg-muted text-muted-foreground"
                            }
                          >
                            {adj.status.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {adj.status === "draft" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePostAdjustment(adj.id)}
                                className="h-7 text-xs px-2 text-emerald-600"
                              >
                                Post
                              </Button>
                            )}
                            {adj.status === "posted" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleReverseAdjustment(adj.id)}
                                className="h-7 text-xs px-2 text-rose-600 hover:text-rose-700"
                              >
                                Reverse
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* TAB 4: RECONCILIATION & REPORT */}
        <TabsContent value="report" className="space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-muted/40 p-3 rounded-lg border border-border/60">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-muted-foreground">Date Range:</span>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-8 text-xs w-36"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-8 text-xs w-36"
              />
              {(startDate || endDate) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setStartDate(""); setEndDate(""); }}
                  className="h-8 text-xs px-2"
                >
                  Clear
                </Button>
              )}
            </div>
            <Button size="sm" onClick={loadReport} className="h-8 text-xs">
              Run Reconciliation
            </Button>
          </div>

          {/* GL RECONCILIATION TABLE */}
          <Card className="border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Scale className="h-4 w-4 text-primary" />
                General Ledger Reconciliation Matrix
              </CardTitle>
              <CardDescription>
                Compares transaction tax breakdown totals against posted General Ledger balances on mapped accounts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account Code</TableHead>
                    <TableHead>Account Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Tax Lines Total</TableHead>
                    <TableHead className="text-right">GL Posted Net</TableHead>
                    <TableHead className="text-right">Variance</TableHead>
                    <TableHead className="text-center">Reconciled</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!report?.account_reconciliations || report.account_reconciliations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                        No tax accounts available for reconciliation.
                      </TableCell>
                    </TableRow>
                  ) : (
                    report.account_reconciliations.map((rec) => (
                      <TableRow key={rec.account_id}>
                        <TableCell className="font-mono font-semibold text-xs">{rec.account_code}</TableCell>
                        <TableCell className="text-xs font-medium">{rec.account_name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize text-[10px]">
                            {rec.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {currency} {Number(rec.tax_lines_total).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {currency} {Number(rec.gl_net_posted).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {rec.variance > 0 ? (
                            <span className="text-amber-600 font-bold">{currency} {Number(rec.variance).toFixed(2)}</span>
                          ) : (
                            <span className="text-muted-foreground">$0.00</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {rec.is_reconciled ? (
                            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
                              Reconciled
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-amber-600 border-amber-500/20 text-[10px]">
                              Variance
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* MODAL 1: CREATE / EDIT TAX CODE */}
      <Dialog open={isCreateCodeOpen} onOpenChange={setIsCreateCodeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCode ? "Edit Tax Code" : "Create Tax Code"}</DialogTitle>
            <DialogDescription>
              Configure standard tax codes, percentage rates, calculation mode, and GL account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTaxCode} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Tax Code *</Label>
                <Input
                  placeholder="e.g. STD-18"
                  value={codeForm.code}
                  disabled={!!editingCode}
                  onChange={(e) => setCodeForm({ ...codeForm, code: e.target.value })}
                  className="h-8 text-xs font-mono uppercase"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">Tax Rate (%) *</Label>
                <Input
                  type="number"
                  step="0.0001"
                  min="0"
                  value={codeForm.rate}
                  onChange={(e) => setCodeForm({ ...codeForm, rate: e.target.value })}
                  className="h-8 text-xs font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="text-xs">Tax Name *</Label>
              <Input
                placeholder="e.g. Standard Output Sales Tax (18%)"
                value={codeForm.name}
                onChange={(e) => setCodeForm({ ...codeForm, name: e.target.value })}
                className="h-8 text-xs"
                required
              />
            </div>

            <div>
              <Label className="text-xs">Description</Label>
              <Input
                placeholder="Optional description"
                value={codeForm.description}
                onChange={(e) => setCodeForm({ ...codeForm, description: e.target.value })}
                className="h-8 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Calculation Mode</Label>
                <Select
                  value={codeForm.calculation_mode}
                  onValueChange={(val) => setCodeForm({ ...codeForm, calculation_mode: val })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="exclusive">Tax Exclusive</SelectItem>
                    <SelectItem value="inclusive">Tax Inclusive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Tax Scope</Label>
                <Select
                  value={codeForm.tax_type}
                  onValueChange={(val) => setCodeForm({ ...codeForm, tax_type: val })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="both">Both (Sales & Purchase)</SelectItem>
                    <SelectItem value="sales">Sales (Output)</SelectItem>
                    <SelectItem value="purchase">Purchase (Input)</SelectItem>
                    <SelectItem value="other">Other / Special</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs">GL Tax Account Mapping *</Label>
              <Select
                value={codeForm.tax_account}
                onValueChange={(val) => setCodeForm({ ...codeForm, tax_account: val })}
              >
                <SelectTrigger className="h-8 text-xs font-mono">
                  <SelectValue placeholder="Select posting leaf account..." />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {accounts
                    .filter((a) => !a.is_header && a.is_active)
                    .map((acc) => (
                      <SelectItem key={acc.id} value={String(acc.id)}>
                        {acc.code} — {acc.name} ({acc.account_type?.category || "Account"})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="is_recoverable"
                checked={codeForm.is_recoverable}
                onChange={(e) => setCodeForm({ ...codeForm, is_recoverable: e.target.checked })}
                className="rounded border-border"
              />
              <Label htmlFor="is_recoverable" className="text-xs cursor-pointer">
                Recoverable Input Tax Credit (Claimable Asset Credit)
              </Label>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsCreateCodeOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save Tax Code
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: INTERACTIVE TAX SIMULATOR */}
      <Dialog open={isCalculatorOpen} onOpenChange={setIsCalculatorOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-primary" />
              Tax Calculation Simulator
            </DialogTitle>
            <DialogDescription>
              Simulate authoritative backend tax calculations for any amount, rate, and mode.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs">Transaction Amount *</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={calcForm.amount}
                onChange={(e) => setCalcForm({ ...calcForm, amount: e.target.value })}
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Calculation Mode</Label>
                <Select
                  value={calcForm.calculation_mode}
                  onValueChange={(val) => setCalcForm({ ...calcForm, calculation_mode: val })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="exclusive">Exclusive (Add Tax)</SelectItem>
                    <SelectItem value="inclusive">Inclusive (Extract Tax)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Tax Rate (%)</Label>
                <Input
                  type="number"
                  step="0.0001"
                  min="0"
                  value={calcForm.tax_rate}
                  onChange={(e) => setCalcForm({ ...calcForm, tax_rate: e.target.value })}
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            <Button size="sm" onClick={handleRunCalculator} className="w-full h-8 text-xs">
              Calculate Deterministic Tax
            </Button>

            {calcResult && (
              <div className="p-3 rounded-lg border border-border/60 bg-muted/30 space-y-2 mt-4 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Taxable Base:</span>
                  <span className="font-bold">{currency} {Number(calcResult.taxable_amount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                  <span>Calculated Tax ({Number(calcResult.tax_rate).toFixed(2)}%):</span>
                  <span>{currency} {Number(calcResult.tax_amount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-sm font-bold">
                  <span>Gross Total:</span>
                  <span>{currency} {Number(calcResult.total_amount).toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: CREATE TAX ADJUSTMENT */}
      <Dialog open={isAdjustmentModalOpen} onOpenChange={setIsAdjustmentModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New Tax Adjustment</DialogTitle>
            <DialogDescription>
              Create an auditable adjustment to tax liabilities or input credits with automatic General Ledger posting.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateAdjustment} className="space-y-4">
            <div>
              <Label className="text-xs">Adjustment Direction *</Label>
              <Select
                value={adjForm.adjustment_direction}
                onValueChange={(val) => setAdjForm({ ...adjForm, adjustment_direction: val })}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="increase_liability">Increase Tax Liability (Output Tax)</SelectItem>
                  <SelectItem value="decrease_liability">Decrease Tax Liability (Output Tax)</SelectItem>
                  <SelectItem value="increase_credit">Increase Input Tax Credit</SelectItem>
                  <SelectItem value="decrease_credit">Decrease Input Tax Credit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Adjustment Amount *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={adjForm.tax_amount}
                  onChange={(e) => setAdjForm({ ...adjForm, tax_amount: e.target.value })}
                  className="h-8 text-xs font-mono"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">Effective Date *</Label>
                <Input
                  type="date"
                  value={adjForm.adjustment_date}
                  onChange={(e) => setAdjForm({ ...adjForm, adjustment_date: e.target.value })}
                  className="h-8 text-xs"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="text-xs">Tax Account *</Label>
              <Select
                value={adjForm.tax_account_id}
                onValueChange={(val) => setAdjForm({ ...adjForm, tax_account_id: val })}
              >
                <SelectTrigger className="h-8 text-xs font-mono">
                  <SelectValue placeholder="Select tax account..." />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {accounts
                    .filter((a) => !a.is_header && a.is_active)
                    .map((acc) => (
                      <SelectItem key={acc.id} value={String(acc.id)}>
                        {acc.code} — {acc.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Balancing Offset Account *</Label>
              <Select
                value={adjForm.offset_account_id}
                onValueChange={(val) => setAdjForm({ ...adjForm, offset_account_id: val })}
              >
                <SelectTrigger className="h-8 text-xs font-mono">
                  <SelectValue placeholder="Select expense/offset account..." />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {accounts
                    .filter((a) => !a.is_header && a.is_active)
                    .map((acc) => (
                      <SelectItem key={acc.id} value={String(acc.id)}>
                        {acc.code} — {acc.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Justification Reason *</Label>
              <Input
                placeholder="Audit finding, tax rate correction, penalty adjustment..."
                value={adjForm.reason}
                onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })}
                className="h-8 text-xs"
                required
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="auto_post_adj"
                checked={adjForm.auto_post}
                onChange={(e) => setAdjForm({ ...adjForm, auto_post: e.target.checked })}
                className="rounded border-border"
              />
              <Label htmlFor="auto_post_adj" className="text-xs cursor-pointer">
                Automatically post to General Ledger upon submission
              </Label>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsAdjustmentModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Submit Adjustment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 4: REVERSE TAX LINE */}
      <Dialog open={isReverseLineModalOpen} onOpenChange={setIsReverseLineModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600">
              <RotateCcw className="h-5 w-5" />
              Reverse Tax Transaction Line
            </DialogTitle>
            <DialogDescription>
              This will create a balanced reversal entry in the Double-Entry General Ledger and preserve historical lineage.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedLineForReverse && (
              <div className="p-3 rounded-lg border border-border/60 bg-muted/30 font-mono text-xs space-y-1">
                <div>Document: {selectedLineForReverse.source_reference}</div>
                <div>Tax Amount: {currency} {Number(selectedLineForReverse.tax_amount).toFixed(2)}</div>
                <div>Account: {selectedLineForReverse.tax_account_code} - {selectedLineForReverse.tax_account_name}</div>
              </div>
            )}
            <div>
              <Label className="text-xs">Reversal Reason *</Label>
              <Input
                placeholder="Why is this tax transaction being reversed?"
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                className="h-8 text-xs"
                required
              />
            </div>
            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setIsReverseLineModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleReverseLine}
                disabled={!reversalReason.trim()}
              >
                Confirm Reversal
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL 5: AUDIT TRAIL */}
      <Dialog open={isAuditTrailOpen} onOpenChange={setIsAuditTrailOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5 text-primary" />
              Tax Layer Audit Trail
            </DialogTitle>
            <DialogDescription>
              Immutable event log tracking all tax code creation, rate updates, status toggles, and adjustments.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 mt-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                      No audit events recorded.
                    </TableCell>
                  </TableRow>
                ) : (
                  auditLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] font-mono capitalize">
                          {log.action.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">{log.actor_name || "System"}</TableCell>
                      <TableCell className="text-xs font-mono max-w-[200px] truncate">
                        {JSON.stringify(log.details)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
