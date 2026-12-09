import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Landmark,
  BadgeDollarSign,
  CreditCard,
  Boxes,
  Factory,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Lock,
  Unlock,
  RefreshCw,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  Activity,
  DollarSign,
  PieChart,
  BarChart3,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import {
  getAccountingDashboard,
  AccountingDashboardResponse,
  DashboardMonthlyTrend,
  DashboardAgingBracket,
  DashboardDebtorCreditor,
  DashboardCashAccount,
  DashboardRecentTransaction,
} from "@/lib/api";

interface AccountingDashboardTabProps {
  currency?: string;
  onNavigateTab?: (tabId: string) => void;
}

type DateFilterPreset = "today" | "this_week" | "this_month" | "this_quarter" | "this_year" | "custom";

export const AccountingDashboardTab: React.FC<AccountingDashboardTabProps> = ({
  currency = "USD",
  onNavigateTab,
}) => {
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState<DateFilterPreset>("this_month");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [data, setData] = useState<AccountingDashboardResponse | null>(null);

  const fetchDashboard = async (
    filter: DateFilterPreset = dateFilter,
    start?: string,
    end?: string
  ) => {
    try {
      setLoading(true);
      const params: any = { date_filter: filter };
      if (filter === "custom" && start && end) {
        params.start_date = start;
        params.end_date = end;
      }
      const res = await getAccountingDashboard(params);
      setData(res.data);
    } catch (err: any) {
      console.error("Failed to load accounting dashboard data:", err);
      toast.error(err?.response?.data?.error || "Failed to load accounting dashboard metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(dateFilter);
  }, [dateFilter]);

  const handleApplyCustomDate = () => {
    if (!customStartDate || !customEndDate) {
      toast.error("Please select both start date and end date.");
      return;
    }
    setDateFilter("custom");
    fetchDashboard("custom", customStartDate, customEndDate);
  };

  const fmt = (val: number | string | undefined | null) => {
    if (val === undefined || val === null || val === "") return "0.00";
    const num = typeof val === "string" ? parseFloat(val) : val;
    if (isNaN(num)) return "0.00";
    return num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const fmtCurrency = (val: number | string | undefined | null) => {
    return `${currency} ${fmt(val)}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "posted":
        return <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">POSTED</Badge>;
      case "submitted":
        return <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20">SUBMITTED</Badge>;
      case "draft":
        return <Badge variant="outline" className="text-muted-foreground">DRAFT</Badge>;
      case "reversed":
        return <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20">REVERSED</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-card/60 backdrop-blur-md p-4 rounded-xl border border-border/60 shadow-xs">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Executive Accounting Dashboard
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time financial position, working capital, profitability, and general ledger indicators.
            {data && (
              <span className="ml-2 font-medium text-foreground">
                Period: <span className="text-primary">{data.start_date}</span> to <span className="text-primary">{data.end_date}</span>
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Preset Buttons */}
          <div className="inline-flex rounded-lg border border-border/80 bg-background/80 p-0.5 shadow-2xs">
            {(
              [
                { id: "today", label: "Today" },
                { id: "this_week", label: "This Week" },
                { id: "this_month", label: "This Month" },
                { id: "this_quarter", label: "This Quarter" },
                { id: "this_year", label: "This Year" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setDateFilter(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                  dateFilter === item.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Custom Date Pickers */}
          <div className="flex items-center gap-1.5">
            <Input
              type="date"
              className="h-8 text-xs w-32"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              placeholder="Start"
            />
            <span className="text-muted-foreground text-xs">to</span>
            <Input
              type="date"
              className="h-8 text-xs w-32"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              placeholder="End"
            />
            <Button
              size="sm"
              variant={dateFilter === "custom" ? "default" : "outline"}
              className="h-8 px-2.5 text-xs"
              onClick={handleApplyCustomDate}
            >
              Apply
            </Button>
          </div>

          <Button
            size="sm"
            variant="outline"
            className="h-8 px-2.5 text-xs gap-1.5"
            onClick={() => fetchDashboard(dateFilter)}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {loading && !data ? (
        <div className="flex flex-col items-center justify-center p-16 space-y-4">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">Calculating ledger and subledger metrics...</p>
        </div>
      ) : data ? (
        <>
          {/* Alert / Notice Banners: Approvals & Reconciliations & Periods */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Period Status Card */}
            <div className="flex items-center justify-between p-3.5 rounded-lg border border-border/60 bg-card shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground font-medium">Fiscal Period Status</div>
                  <div className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    {data.period_closing.current_period?.name || "No Period"}
                    <Badge variant="outline" className="text-[10px] uppercase font-semibold">
                      {data.period_closing.current_period?.status || "None"}
                    </Badge>
                  </div>
                </div>
              </div>
              {onNavigateTab && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-primary px-2"
                  onClick={() => onNavigateTab("periods")}
                >
                  Manage <ChevronRight className="h-3 w-3 ml-0.5" />
                </Button>
              )}
            </div>

            {/* Pending Approvals Card */}
            <div className="flex items-center justify-between p-3.5 rounded-lg border border-border/60 bg-card shadow-2xs">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  data.pending_approvals.pending_journals_count > 0
                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    : "bg-muted text-muted-foreground"
                }`}>
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground font-medium">Pending Approvals</div>
                  <div className="text-sm font-bold text-foreground">
                    {data.pending_approvals.pending_journals_count} Journals awaiting
                    {data.pending_approvals.pending_journals_count > 0 && (
                      <span className="text-xs font-normal text-muted-foreground ml-1">
                        ({fmtCurrency(data.pending_approvals.pending_journals_amount)})
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {onNavigateTab && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-primary px-2"
                  onClick={() => onNavigateTab("journals")}
                >
                  Review <ChevronRight className="h-3 w-3 ml-0.5" />
                </Button>
              )}
            </div>

            {/* Unreconciled Bank Transactions */}
            <div className="flex items-center justify-between p-3.5 rounded-lg border border-border/60 bg-card shadow-2xs">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  data.unreconciled_bank.unreconciled_count > 0
                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                    : "bg-muted text-muted-foreground"
                }`}>
                  <Landmark className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground font-medium">Bank Reconciliation</div>
                  <div className="text-sm font-bold text-foreground">
                    {data.unreconciled_bank.unreconciled_count} Unreconciled Items
                    {data.unreconciled_bank.unreconciled_count > 0 && (
                      <span className="text-xs font-normal text-muted-foreground ml-1">
                        ({fmtCurrency(data.unreconciled_bank.unreconciled_amount)})
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {onNavigateTab && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-primary px-2"
                  onClick={() => onNavigateTab("banking")}
                >
                  Reconcile <ChevronRight className="h-3 w-3 ml-0.5" />
                </Button>
              )}
            </div>
          </div>

          {/* TOP KPI CARDS (6 Core Financial Pillars) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            {/* 1. Cash & Bank */}
            <Card className="border border-border/60 bg-gradient-to-br from-emerald-500/5 via-card to-card">
              <CardHeader className="p-3.5 pb-1">
                <CardDescription className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span>Cash & Bank</span>
                  <Landmark className="h-3.5 w-3.5 text-emerald-500" />
                </CardDescription>
                <CardTitle className="text-xl font-bold tracking-tight text-foreground mt-0.5">
                  {fmtCurrency(data.cash_bank.total_cash_and_bank)}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3.5 pt-1 text-[11px] text-muted-foreground">
                {data.cash_bank.accounts_count} active accounts
              </CardContent>
            </Card>

            {/* 2. Accounts Receivable */}
            <Card className="border border-border/60 bg-gradient-to-br from-blue-500/5 via-card to-card">
              <CardHeader className="p-3.5 pb-1">
                <CardDescription className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span>Receivables (AR)</span>
                  <BadgeDollarSign className="h-3.5 w-3.5 text-blue-500" />
                </CardDescription>
                <CardTitle className="text-xl font-bold tracking-tight text-foreground mt-0.5">
                  {fmtCurrency(data.receivables.total_receivables)}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3.5 pt-1 text-[11px] flex items-center justify-between">
                <span className="text-muted-foreground">Overdue:</span>
                <span className={`font-semibold ${
                  parseFloat(String(data.receivables.overdue_receivables)) > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}>
                  {fmtCurrency(data.receivables.overdue_receivables)} ({data.receivables.overdue_percentage}%)
                </span>
              </CardContent>
            </Card>

            {/* 3. Accounts Payable */}
            <Card className="border border-border/60 bg-gradient-to-br from-amber-500/5 via-card to-card">
              <CardHeader className="p-3.5 pb-1">
                <CardDescription className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span>Payables (AP)</span>
                  <CreditCard className="h-3.5 w-3.5 text-amber-500" />
                </CardDescription>
                <CardTitle className="text-xl font-bold tracking-tight text-foreground mt-0.5">
                  {fmtCurrency(data.payables.total_payables)}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3.5 pt-1 text-[11px] flex items-center justify-between">
                <span className="text-muted-foreground">Overdue:</span>
                <span className={`font-semibold ${
                  parseFloat(String(data.payables.overdue_payables)) > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}>
                  {fmtCurrency(data.payables.overdue_payables)} ({data.payables.overdue_percentage}%)
                </span>
              </CardContent>
            </Card>

            {/* 4. Total Revenue */}
            <Card className="border border-border/60 bg-gradient-to-br from-indigo-500/5 via-card to-card">
              <CardHeader className="p-3.5 pb-1">
                <CardDescription className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span>Revenue</span>
                  <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
                </CardDescription>
                <CardTitle className="text-xl font-bold tracking-tight text-foreground mt-0.5">
                  {fmtCurrency(data.profitability.total_revenue)}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3.5 pt-1 text-[11px] text-muted-foreground">
                Gross Margin: <span className="font-semibold text-foreground">{data.profitability.gross_margin_pct}%</span>
              </CardContent>
            </Card>

            {/* 5. Net Profit */}
            <Card className="border border-border/60 bg-gradient-to-br from-emerald-500/5 via-card to-card">
              <CardHeader className="p-3.5 pb-1">
                <CardDescription className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span>Net Profit</span>
                  <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
                </CardDescription>
                <CardTitle className={`text-xl font-bold tracking-tight mt-0.5 ${
                  parseFloat(String(data.profitability.net_profit)) >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}>
                  {fmtCurrency(data.profitability.net_profit)}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3.5 pt-1 text-[11px] text-muted-foreground">
                Net Margin: <span className="font-semibold text-foreground">{data.profitability.net_margin_pct}%</span>
              </CardContent>
            </Card>

            {/* 6. Total Inventory */}
            <Card className="border border-border/60 bg-gradient-to-br from-violet-500/5 via-card to-card">
              <CardHeader className="p-3.5 pb-1">
                <CardDescription className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span>Inventory Value</span>
                  <Boxes className="h-3.5 w-3.5 text-violet-500" />
                </CardDescription>
                <CardTitle className="text-xl font-bold tracking-tight text-foreground mt-0.5">
                  {fmtCurrency(data.inventory.total_inventory_value)}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3.5 pt-1 text-[11px] text-muted-foreground">
                GL 1210 / 1220 / 1230
              </CardContent>
            </Card>
          </div>

          {/* ROW 2: Profitability Breakdown & 6-Month Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Profitability Waterfall / Margins */}
            <Card className="lg:col-span-5 border border-border/60 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Profitability & Cost Breakdown
                  </span>
                  {onNavigateTab && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs text-primary px-1.5"
                      onClick={() => onNavigateTab("reports")}
                    >
                      P&L Statement <ExternalLink className="h-3 w-3 ml-1" />
                    </Button>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Double-entry General Ledger revenue, cost of goods, and operating expenses.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-muted-foreground">Total Revenue (4000s)</span>
                    <span className="font-semibold text-foreground">{fmtCurrency(data.profitability.total_revenue)}</span>
                  </div>
                  <div className="w-full bg-muted/60 h-2 rounded-full overflow-hidden">
                    <div className="bg-indigo-500 h-full rounded-full" style={{ width: "100%" }} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-muted-foreground">Cost of Goods Sold (5000s)</span>
                    <span className="font-semibold text-rose-500">-{fmtCurrency(data.profitability.total_cogs)}</span>
                  </div>
                  <div className="w-full bg-muted/60 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-rose-500 h-full rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          parseFloat(String(data.profitability.total_revenue)) > 0
                            ? (parseFloat(String(data.profitability.total_cogs)) /
                                parseFloat(String(data.profitability.total_revenue))) *
                                100
                            : 0
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50 flex justify-between items-center text-xs">
                  <div>
                    <div className="font-bold text-foreground">Gross Profit</div>
                    <div className="text-[11px] text-muted-foreground">Margin: {data.profitability.gross_margin_pct}%</div>
                  </div>
                  <div className="text-sm font-bold text-foreground">
                    {fmtCurrency(data.profitability.gross_profit)}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-muted-foreground">Operating Expenses (SG&A 6000s)</span>
                    <span className="font-semibold text-amber-500">-{fmtCurrency(data.profitability.total_opex)}</span>
                  </div>
                  <div className="w-full bg-muted/60 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-500 h-full rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          parseFloat(String(data.profitability.total_revenue)) > 0
                            ? (parseFloat(String(data.profitability.total_opex)) /
                                parseFloat(String(data.profitability.total_revenue))) *
                                100
                            : 0
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex justify-between items-center">
                  <div>
                    <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Net Profit</div>
                    <div className="text-[11px] text-muted-foreground">Net Margin: {data.profitability.net_margin_pct}%</div>
                  </div>
                  <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                    {fmtCurrency(data.profitability.net_profit)}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 6-Month Revenue & Expense Trend */}
            <Card className="lg:col-span-7 border border-border/60 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    6-Month Revenue & Expense Trajectory
                  </span>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Revenue
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Expenses
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Net Profit
                    </span>
                  </div>
                </CardTitle>
                <CardDescription className="text-xs">
                  Monthly performance derived directly from posted general ledger transactions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/60">
                        <TableHead className="text-xs">Month</TableHead>
                        <TableHead className="text-xs text-right">Revenue</TableHead>
                        <TableHead className="text-xs text-right">COGS</TableHead>
                        <TableHead className="text-xs text-right">OpEx</TableHead>
                        <TableHead className="text-xs text-right">Total Exp</TableHead>
                        <TableHead className="text-xs text-right font-bold">Net Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.revenue_expense_trends.map((t: DashboardMonthlyTrend, idx: number) => {
                        const isProfitPositive = parseFloat(String(t.net_profit)) >= 0;
                        return (
                          <TableRow key={idx} className="border-border/40 hover:bg-muted/30">
                            <TableCell className="text-xs font-semibold">{t.month}</TableCell>
                            <TableCell className="text-xs text-right font-medium text-indigo-600 dark:text-indigo-400">
                              {fmtCurrency(t.revenue)}
                            </TableCell>
                            <TableCell className="text-xs text-right text-muted-foreground">
                              {fmtCurrency(t.cogs)}
                            </TableCell>
                            <TableCell className="text-xs text-right text-muted-foreground">
                              {fmtCurrency(t.opex)}
                            </TableCell>
                            <TableCell className="text-xs text-right font-medium text-rose-500">
                              {fmtCurrency(t.total_expenses)}
                            </TableCell>
                            <TableCell className={`text-xs text-right font-bold ${
                              isProfitPositive
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}>
                              {fmtCurrency(t.net_profit)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ROW 3: Working Capital (AR Aging & AP Aging) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* AR Aging & Top Debtors */}
            <Card className="border border-border/60 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <BadgeDollarSign className="h-4 w-4 text-blue-500" />
                    Accounts Receivable Aging & Debtors
                  </span>
                  {onNavigateTab && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs text-primary px-1.5"
                      onClick={() => onNavigateTab("receivables")}
                    >
                      View AR Subledger <ExternalLink className="h-3 w-3 ml-1" />
                    </Button>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Outstanding customer balances stratified by days past due.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-5 gap-2 text-center">
                  {data.receivables.aging_brackets.map((b: DashboardAgingBracket, idx: number) => (
                    <div key={idx} className="p-2 rounded-lg bg-muted/40 border border-border/50">
                      <div className="text-[10px] text-muted-foreground uppercase font-medium truncate" title={b.bracket}>
                        {b.bracket}
                      </div>
                      <div className="text-xs font-bold text-foreground mt-1">
                        {fmtCurrency(b.amount)}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                    Top Customer Balances
                  </div>
                  {data.receivables.top_debtors.length === 0 ? (
                    <div className="text-xs text-muted-foreground text-center py-4 bg-muted/20 rounded-md">
                      No open customer invoices.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border/60">
                          <TableHead className="text-xs">Customer</TableHead>
                          <TableHead className="text-xs text-right">Total Balance</TableHead>
                          <TableHead className="text-xs text-right">Overdue</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.receivables.top_debtors.map((c: DashboardDebtorCreditor, idx: number) => (
                          <TableRow key={idx} className="border-border/40">
                            <TableCell className="text-xs font-medium">{c.customer_name}</TableCell>
                            <TableCell className="text-xs text-right font-semibold">{fmtCurrency(c.total_balance)}</TableCell>
                            <TableCell className={`text-xs text-right font-medium ${
                              parseFloat(String(c.overdue_balance)) > 0 ? "text-rose-500" : "text-muted-foreground"
                            }`}>
                              {fmtCurrency(c.overdue_balance)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* AP Aging & Top Creditors */}
            <Card className="border border-border/60 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-amber-500" />
                    Accounts Payable Aging & Creditors
                  </span>
                  {onNavigateTab && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs text-primary px-1.5"
                      onClick={() => onNavigateTab("payables")}
                    >
                      View AP Subledger <ExternalLink className="h-3 w-3 ml-1" />
                    </Button>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Supplier liabilities stratified by settlement schedule and overdue buckets.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-5 gap-2 text-center">
                  {data.payables.aging_brackets.map((b: DashboardAgingBracket, idx: number) => (
                    <div key={idx} className="p-2 rounded-lg bg-muted/40 border border-border/50">
                      <div className="text-[10px] text-muted-foreground uppercase font-medium truncate" title={b.bracket}>
                        {b.bracket}
                      </div>
                      <div className="text-xs font-bold text-foreground mt-1">
                        {fmtCurrency(b.amount)}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                    Top Supplier Liabilities
                  </div>
                  {data.payables.top_creditors.length === 0 ? (
                    <div className="text-xs text-muted-foreground text-center py-4 bg-muted/20 rounded-md">
                      No open supplier bills.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border/60">
                          <TableHead className="text-xs">Supplier</TableHead>
                          <TableHead className="text-xs text-right">Total Balance</TableHead>
                          <TableHead className="text-xs text-right">Overdue</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.payables.top_creditors.map((v: DashboardDebtorCreditor, idx: number) => (
                          <TableRow key={idx} className="border-border/40">
                            <TableCell className="text-xs font-medium">{v.vendor_name}</TableCell>
                            <TableCell className="text-xs text-right font-semibold">{fmtCurrency(v.total_balance)}</TableCell>
                            <TableCell className={`text-xs text-right font-medium ${
                              parseFloat(String(v.overdue_balance)) > 0 ? "text-rose-500" : "text-muted-foreground"
                            }`}>
                              {fmtCurrency(v.overdue_balance)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ROW 4: Manufacturing Production Costs & Inventory Valuation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Inventory Valuation by Tier */}
            <Card className="border border-border/60 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Boxes className="h-4 w-4 text-violet-500" />
                    Inventory Valuation by Tier
                  </span>
                  {onNavigateTab && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs text-primary px-1.5"
                      onClick={() => onNavigateTab("inventory")}
                    >
                      Stock Valuation <ExternalLink className="h-3 w-3 ml-1" />
                    </Button>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Balance sheet inventory assets across Raw Materials, WIP, and Finished Goods.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-violet-500/10 border border-violet-500/20 text-center">
                    <div className="text-[10px] text-muted-foreground font-semibold uppercase">Raw Materials (1210)</div>
                    <div className="text-sm font-bold text-foreground mt-1">
                      {fmtCurrency(data.inventory.raw_materials_value)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-center">
                    <div className="text-[10px] text-muted-foreground font-semibold uppercase">WIP (1220)</div>
                    <div className="text-sm font-bold text-foreground mt-1">
                      {fmtCurrency(data.inventory.work_in_progress_value)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-center">
                    <div className="text-[10px] text-muted-foreground font-semibold uppercase">Finished Goods (1230)</div>
                    <div className="text-sm font-bold text-foreground mt-1">
                      {fmtCurrency(data.inventory.finished_goods_value)}
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-muted/40 border border-border/60 flex justify-between items-center text-xs">
                  <span className="font-semibold text-foreground">Total Inventory Assets in Ledger:</span>
                  <span className="text-sm font-extrabold text-primary">
                    {fmtCurrency(data.inventory.total_inventory_value)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Manufacturing Cost Indicators */}
            <Card className="border border-border/60 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Factory className="h-4 w-4 text-primary" />
                    Production Cost Indicators
                  </span>
                  {onNavigateTab && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs text-primary px-1.5"
                      onClick={() => onNavigateTab("manufacturing")}
                    >
                      Costing Module <ExternalLink className="h-3 w-3 ml-1" />
                    </Button>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Direct materials, labor, applied factory overhead, prime, and conversion costs.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 rounded bg-muted/30 border border-border/40">
                    <span className="text-muted-foreground block text-[10px]">Direct Materials:</span>
                    <span className="font-semibold text-foreground">{fmtCurrency(data.production_cost.direct_materials)}</span>
                  </div>
                  <div className="p-2 rounded bg-muted/30 border border-border/40">
                    <span className="text-muted-foreground block text-[10px]">Direct Labor:</span>
                    <span className="font-semibold text-foreground">{fmtCurrency(data.production_cost.direct_labor)}</span>
                  </div>
                  <div className="p-2 rounded bg-muted/30 border border-border/40">
                    <span className="text-muted-foreground block text-[10px]">Factory Overhead:</span>
                    <span className="font-semibold text-foreground">{fmtCurrency(data.production_cost.factory_overhead)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="p-2.5 rounded bg-muted/40 border border-border/50 flex justify-between items-center">
                    <span className="text-muted-foreground">Prime Cost (DM + DL):</span>
                    <span className="font-bold text-foreground">{fmtCurrency(data.production_cost.prime_cost)}</span>
                  </div>
                  <div className="p-2.5 rounded bg-muted/40 border border-border/50 flex justify-between items-center">
                    <span className="text-muted-foreground">Conversion Cost (DL + MOH):</span>
                    <span className="font-bold text-foreground">{fmtCurrency(data.production_cost.conversion_cost)}</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-primary/10 border border-primary/20 flex justify-between items-center text-xs">
                  <span className="font-semibold text-foreground">Cost of Goods Manufactured (COGM):</span>
                  <span className="text-sm font-bold text-primary">
                    {fmtCurrency(data.production_cost.cost_of_goods_manufactured)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ROW 5: Bank Liquidity Details & Recent Transactions Activity Feed */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bank Accounts Master List */}
            <Card className="lg:col-span-4 border border-border/60 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Landmark className="h-4 w-4 text-emerald-500" />
                    Liquid Accounts
                  </span>
                  {onNavigateTab && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs text-primary px-1.5"
                      onClick={() => onNavigateTab("banking")}
                    >
                      Banking <ChevronRight className="h-3 w-3 ml-0.5" />
                    </Button>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Real-time General Ledger book balance per commercial account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.cash_bank.accounts.length === 0 ? (
                  <div className="text-xs text-muted-foreground text-center py-6">
                    No active bank accounts configured.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {data.cash_bank.accounts.map((ba: DashboardCashAccount) => (
                      <div
                        key={ba.id}
                        className="p-3 rounded-lg border border-border/60 bg-muted/20 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-semibold text-foreground">{ba.bank_name}</div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {ba.account_number_masked} · GL {ba.ledger_account_code}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-foreground">
                            {ba.currency} {fmt(ba.current_balance)}
                          </div>
                          <Badge variant="outline" className="text-[9px] uppercase">
                            Active
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Transactions Activity Feed */}
            <Card className="lg:col-span-8 border border-border/60 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" />
                    Recent Accounting Transactions
                  </span>
                  {onNavigateTab && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs text-primary px-1.5"
                      onClick={() => onNavigateTab("journals")}
                    >
                      All Journals <ChevronRight className="h-3 w-3 ml-0.5" />
                    </Button>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Audited double-entry journals recorded and committed to the ledger.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.recent_transactions.length === 0 ? (
                  <div className="text-xs text-muted-foreground text-center py-6">
                    No transactions recorded in this period.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border/60">
                          <TableHead className="text-xs">Entry #</TableHead>
                          <TableHead className="text-xs">Date</TableHead>
                          <TableHead className="text-xs">Type / Module</TableHead>
                          <TableHead className="text-xs">Reference</TableHead>
                          <TableHead className="text-xs text-right">Amount</TableHead>
                          <TableHead className="text-xs text-center">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.recent_transactions.map((t: DashboardRecentTransaction) => (
                          <TableRow key={t.id} className="border-border/40 hover:bg-muted/30">
                            <TableCell className="text-xs font-mono font-medium text-primary">
                              {t.entry_number}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {t.transaction_date}
                            </TableCell>
                            <TableCell className="text-xs">
                              <span className="capitalize">{t.source_module || t.entry_type}</span>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground truncate max-w-[150px]" title={t.reference || t.description}>
                              {t.reference || t.description || "—"}
                            </TableCell>
                            <TableCell className="text-xs text-right font-semibold">
                              {fmtCurrency(t.amount)}
                            </TableCell>
                            <TableCell className="text-xs text-center">
                              {getStatusBadge(t.status)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
};
