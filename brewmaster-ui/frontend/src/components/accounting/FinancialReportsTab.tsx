import React, { useState, useEffect } from "react";
import {
  FileSpreadsheet,
  TrendingUp,
  Scale,
  Landmark,
  BookText,
  Boxes,
  Factory,
  CheckCircle2,
  AlertTriangle,
  Download,
  RefreshCw,
  Search,
  Filter,
  Calendar,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  FileText,
  BadgeDollarSign,
  CreditCard,
  Percent,
  SlidersHorizontal,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  getFiscalYears,
  getAccountingPeriods,
  getProfitAndLossReport,
  getBalanceSheetReport,
  getCashFlowStatementReport,
  getFinancialTrialBalanceReport,
  getInventoryValuationReport,
  getManufacturingCostReport,
  getAccountReconciliationReport,
  getReportDrillDown,
  exportFinancialReportUrl,
  ProfitAndLossReport,
  BalanceSheetReport,
  CashFlowReport,
  InventoryValuationReport,
  ManufacturingCostReport,
  AccountReconciliationReport,
  ReportAccountRow,
} from "@/lib/api";

interface FinancialReportsTabProps {
  currency?: string;
  onRefreshSummary?: () => void;
}

type ReportType =
  | "pnl"
  | "balance_sheet"
  | "cash_flow"
  | "trial_balance"
  | "inventory_valuation"
  | "manufacturing_cost"
  | "reconciliations";

export const FinancialReportsTab: React.FC<FinancialReportsTabProps> = ({
  currency = "USD",
  onRefreshSummary,
}) => {
  const [selectedReport, setSelectedReport] = useState<ReportType>("pnl");
  const [loading, setLoading] = useState(false);

  // Filters state
  const [fiscalYears, setFiscalYears] = useState<any[]>([]);
  const [selectedFyId, setSelectedFyId] = useState<string>("all");
  const [periods, setPeriods] = useState<any[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [asOfDate, setAsOfDate] = useState<string>("");
  const [compareTo, setCompareTo] = useState<string>("none");
  const [searchFilter, setSearchFilter] = useState<string>("");

  // Report Data States
  const [pnlData, setPnlData] = useState<ProfitAndLossReport | null>(null);
  const [bsData, setBsData] = useState<BalanceSheetReport | null>(null);
  const [cfData, setCfData] = useState<CashFlowReport | null>(null);
  const [tbData, setTbData] = useState<any | null>(null);
  const [invData, setInvData] = useState<InventoryValuationReport | null>(null);
  const [mfgData, setMfgData] = useState<ManufacturingCostReport | null>(null);
  const [recData, setRecData] = useState<AccountReconciliationReport | null>(null);

  // Drill-Down Drawer / Modal
  const [drillDownOpen, setDrillDownOpen] = useState(false);
  const [drillDownAccount, setDrillDownAccount] = useState<{ id: number; code: string; name: string } | null>(null);
  const [drillDownLoading, setDrillDownLoading] = useState(false);
  const [drillDownData, setDrillDownData] = useState<any | null>(null);

  // Load Fiscal Years on mount
  useEffect(() => {
    loadFiscalYears();
  }, []);

  // When FY changes, load periods
  useEffect(() => {
    if (selectedFyId && selectedFyId !== "all") {
      loadPeriods(Number(selectedFyId));
    } else {
      setPeriods([]);
      setSelectedPeriodId("all");
    }
  }, [selectedFyId]);

  // Load report data when report type or filters change
  useEffect(() => {
    fetchActiveReport();
  }, [selectedReport, selectedFyId, selectedPeriodId, compareTo]);

  const loadFiscalYears = async () => {
    try {
      const res = await getFiscalYears();
      const fys = res.data?.results || res.data || [];
      setFiscalYears(fys);
      const currentFy = fys.find((f: any) => !f.is_closed) || fys[0];
      if (currentFy) {
        setSelectedFyId(String(currentFy.id));
      }
    } catch (err: any) {
      console.error("Failed to load fiscal years:", err);
    }
  };

  const loadPeriods = async (fyId: number) => {
    try {
      const res = await getAccountingPeriods({ fiscal_year: fyId });
      const pers = res.data?.results || res.data || [];
      setPeriods(pers);
    } catch (err: any) {
      console.error("Failed to load periods:", err);
    }
  };

  const getFilterParams = () => {
    const params: any = {};
    if (selectedPeriodId && selectedPeriodId !== "all") {
      params.period_id = selectedPeriodId;
    } else if (selectedFyId && selectedFyId !== "all") {
      params.fiscal_year_id = selectedFyId;
    }
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    if (asOfDate) params.as_of_date = asOfDate;
    if (compareTo && compareTo !== "none") params.compare_to = compareTo;
    return params;
  };

  const fetchActiveReport = async () => {
    setLoading(true);
    const params = getFilterParams();

    try {
      switch (selectedReport) {
        case "pnl": {
          const res = await getProfitAndLossReport(params);
          setPnlData(res.data);
          break;
        }
        case "balance_sheet": {
          const res = await getBalanceSheetReport(params);
          setBsData(res.data);
          break;
        }
        case "cash_flow": {
          const res = await getCashFlowStatementReport(params);
          setCfData(res.data);
          break;
        }
        case "trial_balance": {
          const res = await getFinancialTrialBalanceReport({ ...params, search: searchFilter });
          setTbData(res.data);
          break;
        }
        case "inventory_valuation": {
          const res = await getInventoryValuationReport(params);
          setInvData(res.data);
          break;
        }
        case "manufacturing_cost": {
          const res = await getManufacturingCostReport(params);
          setMfgData(res.data);
          break;
        }
        case "reconciliations": {
          const res = await getAccountReconciliationReport(params);
          setRecData(res.data);
          break;
        }
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || "Failed to load financial report.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDrillDown = async (account: { id: number; code: string; name: string }) => {
    setDrillDownAccount(account);
    setDrillDownOpen(true);
    setDrillDownLoading(true);

    try {
      const params = getFilterParams();
      const res = await getReportDrillDown({
        account_id: account.id,
        ...params,
      });
      setDrillDownData(res.data);
    } catch (err: any) {
      toast.error("Failed to load account ledger drill-down.");
    } finally {
      setDrillDownLoading(false);
    }
  };

  const handleExport = (format: "csv" | "json") => {
    let reportKey = "profit_and_loss";
    if (selectedReport === "balance_sheet") reportKey = "balance_sheet";
    else if (selectedReport === "cash_flow") reportKey = "cash_flow";
    else if (selectedReport === "trial_balance") reportKey = "trial_balance";
    else if (selectedReport === "inventory_valuation") reportKey = "inventory_valuation";
    else if (selectedReport === "manufacturing_cost") reportKey = "manufacturing_cost";
    else if (selectedReport === "reconciliations") reportKey = "reconciliations";

    const params = getFilterParams();
    const url = exportFinancialReportUrl(reportKey, format, params);
    window.open(url, "_blank");
    toast.success(`Exporting ${reportKey.replace(/_/g, " ")} (${format.toUpperCase()})`);
  };

  const formatMoney = (val: number | string | undefined | null) => {
    if (val === undefined || val === null || val === "") return "0.00";
    const num = Number(val);
    if (isNaN(num)) return "0.00";
    return num.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-bold tracking-tight text-foreground">Financial Reports</h2>
            <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5 text-xs font-mono">
              BLUEPRINT #22
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Authoritative financial statements and operational reports derived from posted double-entry journals.
          </p>
        </div>

        {/* Global Action Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={fetchActiveReport}
            disabled={loading}
            className="gap-1.5 text-xs h-9"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => handleExport("csv")}
            className="gap-1.5 text-xs h-9 bg-emerald-500/10 text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/20"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => handleExport("json")}
            className="gap-1.5 text-xs h-9"
          >
            <FileText className="h-3.5 w-3.5" />
            Export JSON
          </Button>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <Card className="border border-border/60 shadow-sm bg-card/40">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {/* Fiscal Year Selector */}
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Fiscal Year
              </label>
              <Select value={selectedFyId} onValueChange={setSelectedFyId}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Select FY" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Fiscal Years</SelectItem>
                  {fiscalYears.map((fy) => (
                    <SelectItem key={fy.id} value={String(fy.id)}>
                      {fy.name} {fy.is_closed ? "(Closed)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Accounting Period Selector */}
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                <SlidersHorizontal className="h-3 w-3" /> Period
              </label>
              <Select value={selectedPeriodId} onValueChange={setSelectedPeriodId}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Select Period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Entire Fiscal Year</SelectItem>
                  {periods.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      #{p.period_number} {p.name} [{p.status.toUpperCase()}]
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Comparative Period */}
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> Compare With
              </label>
              <Select value={compareTo} onValueChange={setCompareTo}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Compare" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Comparison</SelectItem>
                  <SelectItem value="previous_period">Previous Period</SelectItem>
                  <SelectItem value="previous_year">Previous Year</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date From */}
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">From Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-8 text-xs font-mono"
              />
            </div>

            {/* Date To */}
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">To / As-Of Date</label>
              <Input
                type="date"
                value={endDate || asOfDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setAsOfDate(e.target.value);
                }}
                className="h-8 text-xs font-mono"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Selector Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-border/60">
        {[
          { id: "pnl", label: "Profit & Loss", icon: TrendingUp },
          { id: "balance_sheet", label: "Balance Sheet", icon: Scale },
          { id: "cash_flow", label: "Statement of Cash Flows", icon: Landmark },
          { id: "trial_balance", label: "Trial Balance", icon: BookText },
          { id: "inventory_valuation", label: "Inventory Valuation", icon: Boxes },
          { id: "manufacturing_cost", label: "Manufacturing Cost & Variance", icon: Factory },
          { id: "reconciliations", label: "Account Reconciliations", icon: CheckCircle2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = selectedReport === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSelectedReport(tab.id as ReportType)}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* REPORT 1: PROFIT & LOSS (INCOME STATEMENT) */}
      {/* ========================================================================= */}
      {selectedReport === "pnl" && (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Total Revenue</span>
                <p className="text-xl font-bold font-mono text-emerald-500">
                  {currency} {formatMoney(pnlData?.summary.total_revenue)}
                </p>
                <span className="text-[10px] text-muted-foreground">Core product sales & operating income</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Gross Profit</span>
                <div className="flex items-baseline justify-between">
                  <p className="text-xl font-bold font-mono text-foreground">
                    {currency} {formatMoney(pnlData?.summary.gross_profit)}
                  </p>
                  <Badge variant="outline" className="border-emerald-500/30 text-emerald-500 bg-emerald-500/5 text-[10px]">
                    {pnlData?.summary.gross_margin_pct}% Margin
                  </Badge>
                </div>
                <span className="text-[10px] text-muted-foreground">Revenue minus Cost of Goods Sold</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Operating Income (EBIT)</span>
                <p className="text-xl font-bold font-mono text-foreground">
                  {currency} {formatMoney(pnlData?.summary.operating_income)}
                </p>
                <span className="text-[10px] text-muted-foreground">Gross profit minus SG&A expenses</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60 bg-gradient-to-br from-card to-primary/5">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Net Profit / (Loss)</span>
                <div className="flex items-baseline justify-between">
                  <p className={`text-xl font-bold font-mono ${Number(pnlData?.summary.net_profit || 0) >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                    {currency} {formatMoney(pnlData?.summary.net_profit)}
                  </p>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {pnlData?.summary.net_margin_pct}% Net
                  </Badge>
                </div>
                <span className="text-[10px] text-muted-foreground">Final bottom-line earnings</span>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Statement Table */}
          <Card className="border border-border/60">
            <CardHeader className="py-3 px-4 border-b border-border/60 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Income Statement</CardTitle>
                <CardDescription className="text-xs">
                  {pnlData ? `${pnlData.start_date} to ${pnlData.end_date}` : "Loading..."}
                </CardDescription>
              </div>
              {pnlData?.compare_to && (
                <Badge variant="outline" className="text-[10px]">
                  Compared vs {pnlData.comparative_start_date} to {pnlData.comparative_end_date}
                </Badge>
              )}
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Code</TableHead>
                  <TableHead>Account Name & Classification</TableHead>
                  <TableHead className="text-right">Current Period ({currency})</TableHead>
                  {pnlData?.compare_to && <TableHead className="text-right">Prior Period ({currency})</TableHead>}
                  {pnlData?.compare_to && <TableHead className="text-right">Variance ($)</TableHead>}
                  {pnlData?.compare_to && <TableHead className="text-right">Variance (%)</TableHead>}
                  <TableHead className="w-[80px] text-center">Drill-Down</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* 1. REVENUE SECTION */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={pnlData?.compare_to ? 7 : 3} className="text-primary text-xs uppercase tracking-wider">
                    {pnlData?.sections.revenue.title || "Revenue"}
                  </TableCell>
                </TableRow>
                {pnlData?.sections.revenue.accounts.map((acc) => (
                  <TableRow key={acc.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                    <TableCell className="text-sm font-medium">{acc.name}</TableCell>
                    <TableCell className="text-right font-mono font-medium text-emerald-500">{formatMoney(acc.amount)}</TableCell>
                    {pnlData?.compare_to && <TableCell className="text-right font-mono text-muted-foreground">{formatMoney(acc.prior_amount)}</TableCell>}
                    {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(acc.variance_amount)}</TableCell>}
                    {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{acc.variance_pct}%</TableCell>}
                    <TableCell className="text-center">
                      {acc.account_id && (
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id!, code: acc.code, name: acc.name })}>
                          <Eye className="h-3 w-3" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-emerald-500/5 font-semibold border-t">
                  <TableCell className="font-mono text-xs">TOTAL</TableCell>
                  <TableCell className="text-sm">Total Revenue</TableCell>
                  <TableCell className="text-right font-mono text-emerald-500">{formatMoney(pnlData?.sections.revenue.total)}</TableCell>
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.revenue.prior_total)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.revenue.variance_amount)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{pnlData?.sections.revenue.variance_pct}%</TableCell>}
                  <TableCell />
                </TableRow>

                {/* 2. COST OF GOODS SOLD */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={pnlData?.compare_to ? 7 : 3} className="text-primary text-xs uppercase tracking-wider">
                    {pnlData?.sections.cogs.title || "Cost of Goods Sold"}
                  </TableCell>
                </TableRow>
                {pnlData?.sections.cogs.accounts.map((acc) => (
                  <TableRow key={acc.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                    <TableCell className="text-sm font-medium">{acc.name}</TableCell>
                    <TableCell className="text-right font-mono font-medium text-foreground">{formatMoney(acc.amount)}</TableCell>
                    {pnlData?.compare_to && <TableCell className="text-right font-mono text-muted-foreground">{formatMoney(acc.prior_amount)}</TableCell>}
                    {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(acc.variance_amount)}</TableCell>}
                    {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{acc.variance_pct}%</TableCell>}
                    <TableCell className="text-center">
                      {acc.account_id && (
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id!, code: acc.code, name: acc.name })}>
                          <Eye className="h-3 w-3" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/30 font-semibold border-t">
                  <TableCell className="font-mono text-xs">TOTAL</TableCell>
                  <TableCell className="text-sm">Total Cost of Goods Sold</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.cogs.total)}</TableCell>
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.cogs.prior_total)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.cogs.variance_amount)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{pnlData?.sections.cogs.variance_pct}%</TableCell>}
                  <TableCell />
                </TableRow>

                {/* GROSS PROFIT ROW */}
                <TableRow className="bg-primary/10 font-bold border-y-2 border-primary/20">
                  <TableCell colSpan={2} className="text-sm uppercase tracking-wider text-primary">
                    GROSS PROFIT (Margin: {pnlData?.sections.gross_profit.margin_pct}%)
                  </TableCell>
                  <TableCell className="text-right font-mono text-base text-primary">
                    {formatMoney(pnlData?.sections.gross_profit.amount)}
                  </TableCell>
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.gross_profit.prior_amount)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.gross_profit.variance_amount)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{pnlData?.sections.gross_profit.variance_pct}%</TableCell>}
                  <TableCell />
                </TableRow>

                {/* 3. OPERATING EXPENSES */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={pnlData?.compare_to ? 7 : 3} className="text-primary text-xs uppercase tracking-wider">
                    {pnlData?.sections.operating_expenses.title || "Operating Expenses"}
                  </TableCell>
                </TableRow>
                {pnlData?.sections.operating_expenses.accounts.map((acc) => (
                  <TableRow key={acc.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                    <TableCell className="text-sm font-medium">{acc.name}</TableCell>
                    <TableCell className="text-right font-mono font-medium text-foreground">{formatMoney(acc.amount)}</TableCell>
                    {pnlData?.compare_to && <TableCell className="text-right font-mono text-muted-foreground">{formatMoney(acc.prior_amount)}</TableCell>}
                    {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(acc.variance_amount)}</TableCell>}
                    {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{acc.variance_pct}%</TableCell>}
                    <TableCell className="text-center">
                      {acc.account_id && (
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id!, code: acc.code, name: acc.name })}>
                          <Eye className="h-3 w-3" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/30 font-semibold border-t">
                  <TableCell className="font-mono text-xs">TOTAL</TableCell>
                  <TableCell className="text-sm">Total Operating Expenses</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.operating_expenses.total)}</TableCell>
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.operating_expenses.prior_total)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.operating_expenses.variance_amount)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{pnlData?.sections.operating_expenses.variance_pct}%</TableCell>}
                  <TableCell />
                </TableRow>

                {/* OPERATING INCOME ROW */}
                <TableRow className="bg-primary/5 font-bold border-y">
                  <TableCell colSpan={2} className="text-sm">
                    OPERATING INCOME / EBIT (Margin: {pnlData?.sections.operating_income.margin_pct}%)
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatMoney(pnlData?.sections.operating_income.amount)}
                  </TableCell>
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.operating_income.prior_amount)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.operating_income.variance_amount)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{pnlData?.sections.operating_income.variance_pct}%</TableCell>}
                  <TableCell />
                </TableRow>

                {/* 4. OTHER EXPENSES & TAXES */}
                {pnlData?.sections.other_expenses.accounts.length ? (
                  <>
                    <TableRow className="bg-muted/40 font-semibold">
                      <TableCell colSpan={pnlData?.compare_to ? 7 : 3} className="text-primary text-xs uppercase tracking-wider">
                        {pnlData?.sections.other_expenses.title}
                      </TableCell>
                    </TableRow>
                    {pnlData?.sections.other_expenses.accounts.map((acc) => (
                      <TableRow key={acc.code} className="hover:bg-muted/20">
                        <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                        <TableCell className="text-sm font-medium">{acc.name}</TableCell>
                        <TableCell className="text-right font-mono font-medium">{formatMoney(acc.amount)}</TableCell>
                        {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(acc.prior_amount)}</TableCell>}
                        {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(acc.variance_amount)}</TableCell>}
                        {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{acc.variance_pct}%</TableCell>}
                        <TableCell className="text-center">
                          {acc.account_id && (
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id!, code: acc.code, name: acc.name })}>
                              <Eye className="h-3 w-3" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </>
                ) : null}

                {/* FINAL NET PROFIT ROW */}
                <TableRow className="bg-emerald-500/10 font-bold border-t-2 border-emerald-500/40">
                  <TableCell colSpan={2} className="text-base text-foreground uppercase tracking-wide">
                    NET PROFIT / (LOSS) (Margin: {pnlData?.sections.net_profit.margin_pct}%)
                  </TableCell>
                  <TableCell className={`text-right font-mono text-lg ${Number(pnlData?.sections.net_profit.amount || 0) >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                    {formatMoney(pnlData?.sections.net_profit.amount)}
                  </TableCell>
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.net_profit.prior_amount)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono">{formatMoney(pnlData?.sections.net_profit.variance_amount)}</TableCell>}
                  {pnlData?.compare_to && <TableCell className="text-right font-mono text-xs">{pnlData?.sections.net_profit.variance_pct}%</TableCell>}
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REPORT 2: BALANCE SHEET */}
      {/* ========================================================================= */}
      {selectedReport === "balance_sheet" && (
        <div className="space-y-6">
          {/* Header Status & Equilibrium Check */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Total Assets</span>
                <p className="text-xl font-bold font-mono text-foreground">
                  {currency} {formatMoney(bsData?.summary.total_assets)}
                </p>
                <span className="text-[10px] text-muted-foreground">Current + Non-Current capital assets</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Total Liabilities</span>
                <p className="text-xl font-bold font-mono text-foreground">
                  {currency} {formatMoney(bsData?.summary.total_liabilities)}
                </p>
                <span className="text-[10px] text-muted-foreground">Accounts payable, payroll, debt</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Shareholders' Equity</span>
                <p className="text-xl font-bold font-mono text-foreground">
                  {currency} {formatMoney(bsData?.summary.total_equity)}
                </p>
                <span className="text-[10px] text-muted-foreground">Capital + Retained Earnings + Net Income</span>
              </CardContent>
            </Card>

            <Card className={`border ${bsData?.is_balanced ? "border-emerald-500/40 bg-emerald-500/5" : "border-rose-500/40 bg-rose-500/5"}`}>
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Accounting Equation Check</span>
                <div className="flex items-center gap-2">
                  {bsData?.is_balanced ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      <span className="font-bold text-sm text-emerald-500">BALANCED</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-5 w-5 text-rose-500" />
                      <span className="font-bold text-sm text-rose-500">DISCREPANCY</span>
                    </>
                  )}
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">
                  Assets = Liab ({formatMoney(bsData?.summary.total_liabilities)}) + Equity ({formatMoney(bsData?.summary.total_equity)})
                </span>
              </CardContent>
            </Card>
          </div>

          {/* Statement of Financial Position Table */}
          <Card className="border border-border/60">
            <CardHeader className="py-3 px-4 border-b border-border/60 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Statement of Financial Position (Balance Sheet)</CardTitle>
                <CardDescription className="text-xs">
                  {bsData ? `As of ${bsData.as_of_date}` : "Loading..."}
                </CardDescription>
              </div>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Code</TableHead>
                  <TableHead>Account Name</TableHead>
                  <TableHead className="text-right">Balance ({currency})</TableHead>
                  <TableHead className="w-[80px] text-center">Drill-Down</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* CURRENT ASSETS */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={4} className="text-primary text-xs uppercase tracking-wider">
                    Current Assets
                  </TableCell>
                </TableRow>
                {bsData?.sections.current_assets.accounts.map((acc) => (
                  <TableRow key={acc.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                    <TableCell className="text-sm font-medium">{acc.name}</TableCell>
                    <TableCell className="text-right font-mono font-medium">{formatMoney(acc.amount)}</TableCell>
                    <TableCell className="text-center">
                      {acc.account_id && (
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id!, code: acc.code, name: acc.name })}>
                          <Eye className="h-3 w-3" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/20 font-semibold">
                  <TableCell colSpan={2} className="text-xs">Total Current Assets</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(bsData?.sections.current_assets.total)}</TableCell>
                  <TableCell />
                </TableRow>

                {/* NON-CURRENT ASSETS */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={4} className="text-primary text-xs uppercase tracking-wider">
                    Non-Current / Fixed Assets
                  </TableCell>
                </TableRow>
                {bsData?.sections.non_current_assets.accounts.map((acc) => (
                  <TableRow key={acc.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                    <TableCell className="text-sm font-medium">{acc.name}</TableCell>
                    <TableCell className="text-right font-mono font-medium">{formatMoney(acc.amount)}</TableCell>
                    <TableCell className="text-center">
                      {acc.account_id && (
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id!, code: acc.code, name: acc.name })}>
                          <Eye className="h-3 w-3" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/20 font-semibold">
                  <TableCell colSpan={2} className="text-xs">Total Non-Current Assets</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(bsData?.sections.non_current_assets.total)}</TableCell>
                  <TableCell />
                </TableRow>

                {/* TOTAL ASSETS */}
                <TableRow className="bg-primary/10 font-bold border-y-2 border-primary/20">
                  <TableCell colSpan={2} className="text-sm uppercase tracking-wide text-primary">
                    TOTAL ASSETS
                  </TableCell>
                  <TableCell className="text-right font-mono text-base text-primary">
                    {formatMoney(bsData?.summary.total_assets)}
                  </TableCell>
                  <TableCell />
                </TableRow>

                {/* CURRENT LIABILITIES */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={4} className="text-primary text-xs uppercase tracking-wider">
                    Current Liabilities
                  </TableCell>
                </TableRow>
                {bsData?.sections.current_liabilities.accounts.map((acc) => (
                  <TableRow key={acc.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                    <TableCell className="text-sm font-medium">{acc.name}</TableCell>
                    <TableCell className="text-right font-mono font-medium">{formatMoney(acc.amount)}</TableCell>
                    <TableCell className="text-center">
                      {acc.account_id && (
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id!, code: acc.code, name: acc.name })}>
                          <Eye className="h-3 w-3" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/20 font-semibold">
                  <TableCell colSpan={2} className="text-xs">Total Current Liabilities</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(bsData?.sections.current_liabilities.total)}</TableCell>
                  <TableCell />
                </TableRow>

                {/* NON-CURRENT LIABILITIES */}
                {bsData?.sections.non_current_liabilities.accounts.length ? (
                  <>
                    <TableRow className="bg-muted/40 font-semibold">
                      <TableCell colSpan={4} className="text-primary text-xs uppercase tracking-wider">
                        Non-Current Liabilities
                      </TableCell>
                    </TableRow>
                    {bsData?.sections.non_current_liabilities.accounts.map((acc) => (
                      <TableRow key={acc.code} className="hover:bg-muted/20">
                        <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                        <TableCell className="text-sm font-medium">{acc.name}</TableCell>
                        <TableCell className="text-right font-mono font-medium">{formatMoney(acc.amount)}</TableCell>
                        <TableCell className="text-center">
                          {acc.account_id && (
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id!, code: acc.code, name: acc.name })}>
                              <Eye className="h-3 w-3" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </>
                ) : null}

                {/* TOTAL LIABILITIES */}
                <TableRow className="bg-muted/30 font-semibold border-t">
                  <TableCell colSpan={2} className="text-xs uppercase">Total Liabilities</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(bsData?.summary.total_liabilities)}</TableCell>
                  <TableCell />
                </TableRow>

                {/* SHAREHOLDERS' EQUITY */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={4} className="text-primary text-xs uppercase tracking-wider">
                    Shareholders' Equity
                  </TableCell>
                </TableRow>
                {bsData?.sections.equity.accounts.map((acc) => (
                  <TableRow key={acc.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                    <TableCell className="text-sm font-medium">
                      {acc.name} {acc.is_computed && <Badge variant="outline" className="text-[10px] ml-1">P&L Computed</Badge>}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">{formatMoney(acc.amount)}</TableCell>
                    <TableCell className="text-center">
                      {acc.account_id && (
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id!, code: acc.code, name: acc.name })}>
                          <Eye className="h-3 w-3" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/20 font-semibold">
                  <TableCell colSpan={2} className="text-xs">Total Shareholders' Equity</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(bsData?.summary.total_equity)}</TableCell>
                  <TableCell />
                </TableRow>

                {/* TOTAL LIABILITIES & EQUITY */}
                <TableRow className="bg-emerald-500/10 font-bold border-t-2 border-emerald-500/40">
                  <TableCell colSpan={2} className="text-sm uppercase tracking-wide text-foreground">
                    TOTAL LIABILITIES & SHAREHOLDERS' EQUITY
                  </TableCell>
                  <TableCell className="text-right font-mono text-base text-foreground">
                    {formatMoney(bsData?.summary.total_liabilities_and_equity)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REPORT 3: STATEMENT OF CASH FLOWS */}
      {/* ========================================================================= */}
      {selectedReport === "cash_flow" && (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Operating Cash Flow</span>
                <p className={`text-xl font-bold font-mono ${Number(cfData?.summary.net_operating_cash || 0) >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {currency} {formatMoney(cfData?.summary.net_operating_cash)}
                </p>
                <span className="text-[10px] text-muted-foreground">Net income + working capital changes</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Investing Cash Flow</span>
                <p className="text-xl font-bold font-mono text-foreground">
                  {currency} {formatMoney(cfData?.summary.net_investing_cash)}
                </p>
                <span className="text-[10px] text-muted-foreground">Fixed assets purchases / CapEx</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Financing Cash Flow</span>
                <p className="text-xl font-bold font-mono text-foreground">
                  {currency} {formatMoney(cfData?.summary.net_financing_cash)}
                </p>
                <span className="text-[10px] text-muted-foreground">Debt & equity capital proceeds</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60 bg-gradient-to-br from-card to-primary/5">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Ending Cash & Equivalents</span>
                <div className="flex items-baseline justify-between">
                  <p className="text-xl font-bold font-mono text-emerald-500">
                    {currency} {formatMoney(cfData?.summary.ending_cash_actual)}
                  </p>
                  <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-500 bg-emerald-500/5">
                    {cfData?.summary.cash_reconciled ? "✓ Reconciled" : "Discrepancy"}
                  </Badge>
                </div>
                <span className="text-[10px] text-muted-foreground">Reconciled with GL Cash Accounts</span>
              </CardContent>
            </Card>
          </div>

          {/* Statement Table */}
          <Card className="border border-border/60">
            <CardHeader className="py-3 px-4 border-b border-border/60">
              <CardTitle className="text-base font-semibold">Statement of Cash Flows (Indirect Method)</CardTitle>
              <CardDescription className="text-xs">
                {cfData ? `${cfData.start_date} to ${cfData.end_date}` : "Loading..."}
              </CardDescription>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cash Flow Activities & Line Items</TableHead>
                  <TableHead className="text-right w-[200px]">Amount ({currency})</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* 1. OPERATING ACTIVITIES */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={2} className="text-primary text-xs uppercase tracking-wider">
                    {cfData?.operating_activities.title || "Cash Flows from Operating Activities"}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-sm font-medium">Net Income for the Period</TableCell>
                  <TableCell className="text-right font-mono font-medium">{formatMoney(cfData?.operating_activities.net_profit)}</TableCell>
                </TableRow>
                {cfData?.operating_activities.adjustments.map((adj, idx) => (
                  <TableRow key={idx} className="hover:bg-muted/20">
                    <TableCell className="text-sm text-muted-foreground pl-6">{adj.name}</TableCell>
                    <TableCell className="text-right font-mono">{formatMoney(adj.amount)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/20 font-semibold border-t">
                  <TableCell className="text-sm">Net Cash Provided by Operating Activities</TableCell>
                  <TableCell className="text-right font-mono text-emerald-500">{formatMoney(cfData?.summary.net_operating_cash)}</TableCell>
                </TableRow>

                {/* 2. INVESTING ACTIVITIES */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={2} className="text-primary text-xs uppercase tracking-wider">
                    {cfData?.investing_activities.title || "Cash Flows from Investing Activities"}
                  </TableCell>
                </TableRow>
                {cfData?.investing_activities.items.map((it, idx) => (
                  <TableRow key={idx} className="hover:bg-muted/20">
                    <TableCell className="text-sm text-muted-foreground pl-6">{it.name}</TableCell>
                    <TableCell className="text-right font-mono">{formatMoney(it.amount)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/20 font-semibold border-t">
                  <TableCell className="text-sm">Net Cash Used in Investing Activities</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(cfData?.summary.net_investing_cash)}</TableCell>
                </TableRow>

                {/* 3. FINANCING ACTIVITIES */}
                <TableRow className="bg-muted/40 font-semibold">
                  <TableCell colSpan={2} className="text-primary text-xs uppercase tracking-wider">
                    {cfData?.financing_activities.title || "Cash Flows from Financing Activities"}
                  </TableCell>
                </TableRow>
                {cfData?.financing_activities.items.map((it, idx) => (
                  <TableRow key={idx} className="hover:bg-muted/20">
                    <TableCell className="text-sm text-muted-foreground pl-6">{it.name}</TableCell>
                    <TableCell className="text-right font-mono">{formatMoney(it.amount)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/20 font-semibold border-t">
                  <TableCell className="text-sm">Net Cash Provided by Financing Activities</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(cfData?.summary.net_financing_cash)}</TableCell>
                </TableRow>

                {/* RECONCILIATION SUMMARY */}
                <TableRow className="bg-primary/5 font-bold border-t-2 border-primary/20">
                  <TableCell className="text-sm">Net Increase / (Decrease) in Cash and Cash Equivalents</TableCell>
                  <TableCell className="text-right font-mono text-base">{formatMoney(cfData?.summary.net_change_in_cash)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-sm text-muted-foreground">Cash and Cash Equivalents at Beginning of Period</TableCell>
                  <TableCell className="text-right font-mono">{formatMoney(cfData?.summary.beginning_cash)}</TableCell>
                </TableRow>
                <TableRow className="bg-emerald-500/10 font-bold border-t border-emerald-500/30">
                  <TableCell className="text-base text-foreground">Cash and Cash Equivalents at End of Period</TableCell>
                  <TableCell className="text-right font-mono text-base text-emerald-500">{formatMoney(cfData?.summary.ending_cash_actual)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REPORT 4: TRIAL BALANCE */}
      {/* ========================================================================= */}
      {selectedReport === "trial_balance" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Search account code or name..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-[280px] h-8 text-xs"
              />
              <Button size="sm" variant="outline" onClick={fetchActiveReport} className="h-8 text-xs">
                Search
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={tbData?.totals?.is_balanced ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5 text-xs" : "border-rose-500/30 text-rose-500 bg-rose-500/5 text-xs"}>
                {tbData?.totals?.is_balanced ? "✓ Equilibrium Verified (Dr = Cr)" : "Equilibrium Mismatch"}
              </Badge>
            </div>
          </div>

          <Card className="border border-border/60">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Code</TableHead>
                  <TableHead>Account Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Opening Bal</TableHead>
                  <TableHead className="text-right">Period Debit</TableHead>
                  <TableHead className="text-right">Period Credit</TableHead>
                  <TableHead className="text-right">Closing Debit</TableHead>
                  <TableHead className="text-right">Closing Credit</TableHead>
                  <TableHead className="w-[60px] text-center">Drill</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tbData?.accounts?.map((acc: any) => (
                  <TableRow key={acc.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground">{acc.code}</TableCell>
                    <TableCell className="text-sm font-medium">{acc.name}</TableCell>
                    <TableCell className="text-xs capitalize text-muted-foreground">{acc.category}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{acc.opening_balance} {acc.opening_side}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{formatMoney(acc.period_debit)}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{formatMoney(acc.period_credit)}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-emerald-500">{formatMoney(acc.closing_debit)}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-blue-500">{formatMoney(acc.closing_credit)}</TableCell>
                    <TableCell className="text-center">
                      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: acc.account_id, code: acc.code, name: acc.name })}>
                        <Eye className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {/* TOTALS */}
                <TableRow className="bg-muted/40 font-bold border-t-2">
                  <TableCell colSpan={3} className="text-xs uppercase">TOTALS</TableCell>
                  <TableCell />
                  <TableCell className="text-right font-mono text-xs">{formatMoney(tbData?.totals?.total_period_debit)}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{formatMoney(tbData?.totals?.total_period_credit)}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-emerald-500">{formatMoney(tbData?.totals?.total_closing_debit)}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-blue-500">{formatMoney(tbData?.totals?.total_closing_credit)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REPORT 5: INVENTORY VALUATION */}
      {/* ========================================================================= */}
      {selectedReport === "inventory_valuation" && (
        <div className="space-y-4">
          <Card className="border border-border/60">
            <CardHeader className="py-3 px-4 border-b border-border/60">
              <CardTitle className="text-base font-semibold">Inventory Valuation Statement</CardTitle>
              <CardDescription className="text-xs">
                General Ledger inventory movements for Raw Materials, WIP, and Finished Goods.
              </CardDescription>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Account Code</TableHead>
                  <TableHead>Inventory Subclass</TableHead>
                  <TableHead className="text-right">Opening Valuation ({currency})</TableHead>
                  <TableHead className="text-right">Purchases / Receipts In ({currency})</TableHead>
                  <TableHead className="text-right">Consumption / Issues Out ({currency})</TableHead>
                  <TableHead className="text-right">Closing Valuation ({currency})</TableHead>
                  <TableHead className="w-[60px] text-center">Drill</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invData?.items.map((it) => (
                  <TableRow key={it.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-xs text-muted-foreground">{it.code}</TableCell>
                    <TableCell className="text-sm font-medium">{it.name}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{formatMoney(it.opening_valuation)}</TableCell>
                    <TableCell className="text-right font-mono text-sm text-emerald-500">{formatMoney(it.receipts_additions)}</TableCell>
                    <TableCell className="text-right font-mono text-sm text-rose-500">{formatMoney(it.issues_consumption)}</TableCell>
                    <TableCell className="text-right font-mono text-sm font-bold text-foreground">{formatMoney(it.closing_valuation)}</TableCell>
                    <TableCell className="text-center">
                      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDrillDown({ id: it.account_id, code: it.code, name: it.name })}>
                        <Eye className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/40 font-bold border-t-2">
                  <TableCell colSpan={2} className="text-xs uppercase">TOTAL INVENTORY</TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatMoney(invData?.summary.total_opening_valuation)}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-emerald-500">{formatMoney(invData?.summary.total_receipts_additions)}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-rose-500">{formatMoney(invData?.summary.total_issues_consumption)}</TableCell>
                  <TableCell className="text-right font-mono text-sm font-bold text-foreground">{formatMoney(invData?.summary.total_closing_valuation)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REPORT 6: MANUFACTURING COST & VARIANCE */}
      {/* ========================================================================= */}
      {selectedReport === "manufacturing_cost" && (
        <div className="space-y-6">
          {/* Production Cost KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Prime Cost</span>
                <p className="text-xl font-bold font-mono text-foreground">
                  {currency} {formatMoney(mfgData?.kpis.prime_cost)}
                </p>
                <span className="text-[10px] text-muted-foreground">Direct Materials + Direct Labor</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Conversion Cost</span>
                <p className="text-xl font-bold font-mono text-foreground">
                  {currency} {formatMoney(mfgData?.kpis.conversion_cost)}
                </p>
                <span className="text-[10px] text-muted-foreground">Direct Labor + Applied Factory Overhead</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Total Manufacturing Costs</span>
                <p className="text-xl font-bold font-mono text-foreground">
                  {currency} {formatMoney(mfgData?.kpis.total_manufacturing_costs)}
                </p>
                <span className="text-[10px] text-muted-foreground">Prime cost + Factory utilities & overhead</span>
              </CardContent>
            </Card>

            <Card className="border border-border/60 bg-gradient-to-br from-card to-primary/5">
              <CardContent className="p-4 space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Cost of Goods Manufactured (COGM)</span>
                <p className="text-xl font-bold font-mono text-primary">
                  {currency} {formatMoney(mfgData?.kpis.cost_of_goods_manufactured)}
                </p>
                <span className="text-[10px] text-muted-foreground">Adjusted for Net WIP Change ({formatMoney(mfgData?.kpis.wip_net_change)})</span>
              </CardContent>
            </Card>
          </div>

          {/* Breakdown Table */}
          <Card className="border border-border/60">
            <CardHeader className="py-3 px-4 border-b border-border/60">
              <CardTitle className="text-base font-semibold">Manufacturing Cost & Variance Breakdown</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cost Element</TableHead>
                  <TableHead className="w-[150px]">Account Code</TableHead>
                  <TableHead className="text-right">Incurred / Applied ({currency})</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mfgData?.cost_components.map((c, idx) => (
                  <TableRow key={idx} className="hover:bg-muted/20">
                    <TableCell className="text-sm font-medium">{c.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{c.account_code}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{formatMoney(c.amount)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/40 font-bold border-t">
                  <TableCell>TOTAL MANUFACTURING COSTS</TableCell>
                  <TableCell />
                  <TableCell className="text-right font-mono text-base">{formatMoney(mfgData?.kpis.total_manufacturing_costs)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REPORT 7: ACCOUNT RECONCILIATIONS */}
      {/* ========================================================================= */}
      {selectedReport === "reconciliations" && (
        <div className="space-y-4">
          <Card className="border border-border/60">
            <CardHeader className="py-3 px-4 border-b border-border/60 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">General Ledger Control Accounts Audit</CardTitle>
                <CardDescription className="text-xs">
                  Reconciliation between General Ledger balances and Subledger modules (AR, AP, Banking, Taxes, Inventory).
                </CardDescription>
              </div>
              <Badge variant="outline" className={recData?.all_reconciled ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5 text-xs" : "border-rose-500/30 text-rose-500 bg-rose-500/5 text-xs"}>
                {recData?.all_reconciled ? "✓ All Subledgers Reconciled" : "Action Required"}
              </Badge>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subledger Module</TableHead>
                  <TableHead>GL Control Account</TableHead>
                  <TableHead className="text-right">GL Balance ({currency})</TableHead>
                  <TableHead className="text-right">Subledger Total ({currency})</TableHead>
                  <TableHead className="text-right">Variance ({currency})</TableHead>
                  <TableHead className="text-center w-[120px]">Audit Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recData?.reconciliations.map((r, idx) => (
                  <TableRow key={idx} className="hover:bg-muted/20">
                    <TableCell className="text-sm font-semibold text-foreground">{r.module}</TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">{r.gl_account}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{formatMoney(r.gl_balance)}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{formatMoney(r.subledger_balance)}</TableCell>
                    <TableCell className={`text-right font-mono text-sm font-bold ${Number(r.variance) === 0 ? "text-muted-foreground" : "text-rose-500"}`}>
                      {formatMoney(r.variance)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className={
                          r.status === "reconciled"
                            ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5 text-[10px]"
                            : "border-rose-500/30 text-rose-500 bg-rose-500/5 text-[10px]"
                        }
                      >
                        {r.status.toUpperCase()}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* INTERACTIVE DRILL-DOWN MODAL */}
      {/* ========================================================================= */}
      <Dialog open={drillDownOpen} onOpenChange={setDrillDownOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Eye className="h-5 w-5 text-primary" />
              General Ledger Drill-Down: {drillDownAccount?.code} — {drillDownAccount?.name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Chronological posted double-entry journal transactions composing this account's reporting balance.
            </DialogDescription>
          </DialogHeader>

          {drillDownLoading ? (
            <div className="py-12 flex justify-center items-center">
              <RefreshCw className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : drillDownData ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 p-3 bg-muted/40 rounded-lg text-xs font-mono">
                <div>
                  <span className="text-muted-foreground">Opening Balance:</span>{" "}
                  <span className="font-semibold">{formatMoney(drillDownData.opening_balance)} {drillDownData.opening_side}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Period Net Movement:</span>{" "}
                  <span className="font-semibold">{formatMoney(drillDownData.period_total_debit - drillDownData.period_total_credit)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Closing Balance:</span>{" "}
                  <span className="font-semibold">{formatMoney(drillDownData.closing_balance)} {drillDownData.closing_side}</span>
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">Date</TableHead>
                    <TableHead className="w-[120px]">Entry #</TableHead>
                    <TableHead>Reference / Memo</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                    <TableHead className="text-right">Running Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drillDownData.transactions?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-muted-foreground text-xs">
                        No transactions recorded for this account in the selected reporting window.
                      </TableCell>
                    </TableRow>
                  ) : (
                    drillDownData.transactions?.map((tx: any) => (
                      <TableRow key={tx.id} className="hover:bg-muted/20">
                        <TableCell className="font-mono text-xs text-muted-foreground">{tx.transaction_date}</TableCell>
                        <TableCell className="font-mono text-xs font-medium text-primary">{tx.entry_number}</TableCell>
                        <TableCell className="text-xs">
                          <span className="font-medium text-foreground">{tx.reference || "Standard Entry"}</span>
                          <span className="text-muted-foreground block truncate max-w-xs">{tx.line_description || tx.entry_description}</span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">{formatMoney(tx.debit)}</TableCell>
                        <TableCell className="text-right font-mono text-xs">{formatMoney(tx.credit)}</TableCell>
                        <TableCell className="text-right font-mono text-xs font-semibold">{formatMoney(tx.running_balance)} {tx.balance_side}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          ) : null}

          <DialogFooter>
            <Button size="sm" variant="outline" onClick={() => setDrillDownOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
