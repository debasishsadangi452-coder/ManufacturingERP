import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DollarSign, BarChart3, Receipt, Users, Layers, ShieldCheck,
  Target, Plus, CheckCircle, XCircle, Edit2, Wallet, Clock,
  TrendingUp, TrendingDown, Activity, Sparkles, Filter, Search,
  Download, ArrowRight, ShieldAlert, Cpu, Landmark, CreditCard,
  X,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { 
  getBudgets, createBudget, updateBudget,
  getExpenseRequests, approveExpenseRequest,
  getFinancePayrollRecords, processPayroll, markPayrollPaid,
  getFinanceDashboard, getOperationalCosts,
  getUsers, updateUserAutoApproveLimit
} from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const fmt = (n: number) => `$${(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (v: number) => `${(v ?? 0).toFixed(1)}%`;

const DEPT_LABELS: Record<string, string> = {
  inventory: "Inventory Ops", 
  quality: "Quality Assurance", 
  production: "Core Production",
  maintenance: "Asset Integrity", 
  procurement: "Supply Chain",
  logistics: "Logistics & Fleet", 
  hr: "Human Capital", 
  sales: "Revenue Ops", 
  admin: "Central Admin",
};

type Tab = "overview" | "budgets" | "expenses" | "payroll" | "costs" | "authority";

export default function Finance() {
  const { user: currentUser } = useAuth();
  const isFinanceOrAdmin = currentUser?.role === "admin" || currentUser?.role === "finance";

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [budgets, setBudgets] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [costs, setCosts] = useState<any[]>([]);
  const [payroll, setPayroll] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isAuthorityModalOpen, setIsAuthorityModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const [budgetForm, setBudgetForm] = useState({ 
    department: "inventory", 
    period: "monthly", 
    period_label: "", 
    total_budget: "", 
    auto_approve_limit: "5000" 
  });

  const [authorityLimit, setAuthorityLimit] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      const [summaryRes, budgetsRes, expensesRes, payrollRes, usersRes, costsRes] = await Promise.all([
        getFinanceDashboard(),
        getBudgets(),
        getExpenseRequests(),
        getFinancePayrollRecords(),
        getUsers(),
        getOperationalCosts()
      ]);
      
      setSummary(summaryRes.data);
      setBudgets(budgetsRes.data);
      setExpenses(expensesRes.data);
      setPayroll(payrollRes.data);
      setUsers(usersRes.data);
      setCosts(costsRes.data);
    } catch (e) {
      toast.error("Telemetry Link Failure: Unable to synchronize financial data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (isFinanceOrAdmin) load(); }, [isFinanceOrAdmin]);

  const handleSaveBudget = async () => {
    try {
      if (selectedItem?.id) {
        await updateBudget(selectedItem.id, budgetForm);
      } else {
        await createBudget(budgetForm);
      }
      toast.success("Budget Allocation Authorized");
      load();
      setIsBudgetModalOpen(false);
    } catch (e) {
      toast.error("Authorization Failed: Budget ledger write error");
    }
  };

  const handleUpdateAuthority = async () => {
    try {
      await updateUserAutoApproveLimit(selectedItem.id, parseFloat(authorityLimit));
      toast.success("Procurement Authority Updated");
      load();
      setIsAuthorityModalOpen(false);
    } catch (e) {
      toast.error("Authority Update Rejected: Core security exception");
    }
  };

  if (!isFinanceOrAdmin) return (
    <MainLayout title="Finance" subtitle="Access restricted to authorized personnel">
      <div className="flex flex-col items-center justify-center min-h-[400px] p-10 text-center">
        <div className="h-20 w-20 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500 mb-6 border border-rose-500/20 shadow-xl shadow-rose-500/10">
          <ShieldAlert className="h-10 w-10" />
        </div>
        <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white mb-2">Insufficient Clearance</h3>
        <p className="text-sm text-slate-400 font-bold max-w-sm">The Finance Hub is restricted to high-clearance Administrative and Financial personnel only.</p>
      </div>
    </MainLayout>
  );

  const handleExport = () => {
    const rows = [
      ["Type", "Title", "Department", "Amount", "Status/Date"],
      ...budgets.map(b => ["Budget", b.department, DEPT_LABELS[b.department], b.total_budget, b.period_label]),
      ...expenses.map(e => ["Expense", e.title, e.department, e.amount, e.status]),
      ...costs.map(c => ["Op-Cost", c.title, c.department, c.amount, c.date]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "finance_ledger_export.csv"; a.click();
    toast.success("Fiscal Ledger Exported");
  };

  return (
    <MainLayout 
      title="Finance" 
      subtitle="Budget, expenditure, P&L, and procurement spend"
      isLoading={loading}
    >
      <div className="space-y-8 pb-20">
        
        {/* Operational Banner */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden p-8 rounded-3xl bg-slate-900 border border-blue-900/30 shadow-2xl shadow-blue-900/20"
        >
           <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
              <Landmark className="h-64 w-64 text-blue-500" />
           </div>
           <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                 <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-600/30">
                       <TrendingUp className="h-5 w-5" />
                    </div>
                    <h2 className="text-2xl font-semibold tracking-tight text-white uppercase">Fiscal Strategy Center</h2>
                 </div>
                 <p className="max-w-xl text-slate-400 text-sm font-bold leading-relaxed">
                    Orchestrating capital flow across manufacturing units. Monitor operational costs, authorize procurement limits, and ensure budget compliance.
                 </p>
              </div>
              <div className="flex items-center gap-4">
                 <div className="px-6 py-3 rounded-2xl bg-emerald-600/10 border border-emerald-500/20 text-center min-w-[160px]">
                    <p className="text-[10px] font-semibold uppercase text-emerald-400 tracking-widest mb-1">Revenue Realized</p>
                    <p className="text-2xl font-semibold text-white">{fmt(summary?.total_revenue || 0)}</p>
                 </div>
                 <div className="px-6 py-3 rounded-2xl bg-blue-600/10 border border-blue-500/20 text-center min-w-[160px]">
                    <p className="text-[10px] font-semibold uppercase text-blue-400 tracking-widest mb-1">Total Liquidity</p>
                    <p className="text-2xl font-semibold text-white">{fmt(summary?.budget_remaining || 0)}</p>
                 </div>
                 <Button variant="premium" className="h-14 px-8 rounded-2xl font-semibold text-[11px] uppercase tracking-[0.2em]" onClick={load}>
                    Synchronize
                 </Button>
              </div>
           </div>
        </motion.div>

        {/* Operational Metrics */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Payroll Commitment", value: fmt(summary?.total_payroll_paid), icon: Users, trend: "Static", trendColor: "text-blue-500" },
            { label: "Op-Cost Velocity", value: fmt(summary?.total_operational_costs), icon: Layers, trend: "+4.2%", trendUp: true, inverse: true },
            { label: "Pending Requisitions", value: summary?.pending_approvals || 0, icon: Clock, trend: "Attention Required", trendColor: "text-amber-500" },
            { label: "Revenue Realized", value: fmt(summary?.total_revenue), icon: Activity, trend: "Fulfilled orders", trendColor: "text-emerald-500" },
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
                      <h3 className="text-2xl font-semibold tracking-tighter text-slate-900 dark:text-white">{stat.value}</h3>
                      <p className={cn("text-[10px] font-bold uppercase", stat.trendColor || (stat.trendUp ? (stat.inverse ? "text-rose-500" : "text-emerald-500") : (stat.inverse ? "text-emerald-500" : "text-rose-500")))}>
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
           <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              {[
                { id: "overview", label: "Intelligence", icon: BarChart3 },
                { id: "budgets", label: "Allocations", icon: Target },
                { id: "expenses", label: "Requisitions", icon: Receipt },
                { id: "costs", label: "Operational Costs", icon: Layers },
                { id: "payroll", label: "Human Capital", icon: Users },
                { id: "authority", label: "Clearance", icon: ShieldCheck },
              ].map(t => (
                <Button 
                  key={t.id} 
                  variant={activeTab === t.id ? "default" : "ghost"} 
                  size="sm" 
                  onClick={() => setActiveTab(t.id as Tab)}
                  className={cn(
                    "rounded-lg px-4 h-9 text-[11px] font-semibold uppercase tracking-wider transition-all",
                    activeTab === t.id ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-500 hover:text-blue-500"
                  )}
                >
                  <t.icon className="h-3.5 w-3.5 mr-2" />
                  {t.label}
                  {t.id === "expenses" && (summary?.pending_approvals || 0) > 0 && (
                    <span className="ml-2 bg-rose-500 text-white text-[8px] px-1.5 py-0.5 rounded-full font-semibold animate-pulse">
                      {summary.pending_approvals}
                    </span>
                  )}
                </Button>
              ))}
           </div>

           <div className="flex items-center gap-3">
             <div className="relative w-full sm:w-64">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  placeholder="Search Requisitions..." 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                  className="pl-12 h-10 bg-slate-100 dark:bg-slate-950 border-transparent rounded-lg text-xs font-bold"
                />
             </div>
             <Button 
              variant="outline" 
              className="h-10 px-4 rounded-lg border-blue-100 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 font-semibold text-[10px] uppercase tracking-widest"
              onClick={handleExport}
             >
                <Download className="mr-2 h-4 w-4" /> Export Ledger
             </Button>
          </div>
        </div>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {activeTab === "overview" && (
             <motion.div key="overview" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="grid gap-8 lg:grid-cols-2">
                <Card variant="glass" className="p-8 space-y-6">
                   <div className="flex items-center gap-3 mb-2">
                      <div className="h-10 w-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                         <Activity className="h-5 w-5" />
                      </div>
                      <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Cost Distribution</h3>
                   </div>
                   <div className="space-y-4">
                      {budgets.slice(0, 5).map((b, idx) => {
                         const pctVal = b.utilization_pct || 0;
                         return (
                            <div key={b.id} className="space-y-2">
                               <div className="flex justify-between items-center text-xs font-medium text-muted-foreground">
                                  <span className="text-slate-400">{DEPT_LABELS[b.department] || b.department}</span>
                                  <span className={cn(pctVal > 90 ? "text-rose-500" : pctVal > 70 ? "text-amber-500" : "text-emerald-500")}>{pct(pctVal)}</span>
                               </div>
                               <Progress value={pctVal} className={cn("h-2", pctVal > 90 ? "[&>div]:bg-rose-500" : pctVal > 70 ? "[&>div]:bg-amber-500" : "[&>div]:bg-blue-600")} />
                            </div>
                         );
                      })}
                   </div>
                </Card>
                <Card variant="glass" className="p-8 flex flex-col justify-center text-center">
                   <div className="space-y-2 mb-8">
                      <Sparkles className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                      <h4 className="text-2xl font-semibold uppercase tracking-tighter text-slate-900 dark:text-white">AI Fiscal Forecast</h4>
                      <p className="text-sm text-slate-400 font-bold max-w-xs mx-auto">Projected 12% increase in operational efficiency if procurement limits are decentralized.</p>
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="p-6 rounded-2xl bg-blue-600 text-white shadow-sm">
                         <p className="text-xs font-medium text-muted-foreground mb-1 opacity-70">Projected Savings</p>
                         <p className="text-2xl font-semibold">$24.2K</p>
                      </div>
                      <div className="p-6 rounded-2xl bg-slate-900 text-white border border-blue-900/30">
                         <p className="text-xs font-medium text-muted-foreground mb-1 opacity-70">Risk Index</p>
                         <p className="text-2xl font-semibold text-emerald-500">Low</p>
                      </div>
                   </div>
                </Card>
             </motion.div>
          )}

          {activeTab === "budgets" && (
            <motion.div key="budgets" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex justify-between items-center">
                 <h3 className="text-lg font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Departmental Allocations</h3>
                 <Button 
                  className="h-10 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] uppercase tracking-widest rounded-xl"
                  onClick={() => {
                    setSelectedItem(null);
                    setBudgetForm({ department: "inventory", period: "monthly", period_label: "", total_budget: "", auto_approve_limit: "5000" });
                    setIsBudgetModalOpen(true);
                  }}
                 >
                   <Plus className="mr-2 h-4 w-4" /> Initialize Budget
                 </Button>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {budgets.map(b => (
                  <Card key={b.id} variant="glass" className="p-6 group hover:border-blue-500/30 transition-all duration-300 relative overflow-hidden">
                    <div className="flex justify-between items-start mb-6">
                      <div className="space-y-1">
                        <Badge variant="glass" className="text-[9px] font-semibold uppercase mb-1">{b.period_label}</Badge>
                        <h4 className="text-base font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{DEPT_LABELS[b.department] || b.department}</h4>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600" onClick={() => { setSelectedItem(b); setBudgetForm(b); setIsBudgetModalOpen(true); }}>
                        <Edit2 className="h-4 w-4"/>
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="space-y-0.5">
                        <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest">Allocation</p>
                        <p className="text-lg font-semibold text-slate-900 dark:text-white">{fmt(b.total_budget)}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest">Drawdown</p>
                        <p className="text-lg font-semibold text-rose-500">{fmt(b.spent)}</p>
                      </div>
                    </div>
                    <div className="space-y-2 pt-6 border-t border-blue-50 dark:border-blue-900/10">
                      <div className="flex justify-between text-xs font-medium text-muted-foreground">
                        <span className="text-slate-400">Operational Utilization</span>
                        <span className="text-blue-600">{pct(b.utilization_pct)}</span>
                      </div>
                      <Progress value={b.utilization_pct} className="h-1.5 [&>div]:bg-blue-600" />
                    </div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === "expenses" && (
            <motion.div key="expenses" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card variant="glass" className="overflow-hidden border-none shadow-none">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Requisition ID</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Operational Objective</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Requested By</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Commitment</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">State</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                      {expenses.filter((e: any) => 
                        e.title?.toLowerCase().includes(searchQuery?.toLowerCase() || "") ||
                        e.department?.toLowerCase().includes(searchQuery?.toLowerCase() || "")
                      ).map(e => (
                        <tr key={e.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors group">
                          <td className="px-6 py-5 font-semibold text-xs text-blue-600">REQ-{e.id}</td>
                          <td className="px-6 py-5">
                             <span className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{e.title}</span>
                          </td>
                          <td className="px-6 py-5">
                             <div className="flex items-center gap-2">
                                <div className="h-7 w-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-semibold">{e.requested_by_info?.username.substring(0,2).toUpperCase()}</div>
                                <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase">{e.requested_by_info?.username}</span>
                             </div>
                          </td>
                          <td className="px-6 py-5">
                             <span className="text-sm font-semibold text-slate-900 dark:text-white">{fmt(e.amount)}</span>
                          </td>
                          <td className="px-6 py-5">
                            <Badge variant="glass" className={cn(
                               "h-5 px-2 text-[9px] font-semibold uppercase",
                               e.status.includes('approved') ? "text-emerald-500" : e.status === "rejected" ? "text-rose-500" : "text-amber-500"
                            )}>
                              {e.status}
                            </Badge>
                          </td>
                          <td className="px-6 py-5 text-right">
                            {e.status === "pending" && (
                              <div className="flex justify-end gap-2">
                                <Button size="sm" className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[9px] uppercase tracking-widest" onClick={async () => { await approveExpenseRequest(e.id, { status: "approved" }); load(); }}>Authorize</Button>
                                <Button size="sm" className="h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[9px] uppercase tracking-widest" onClick={async () => { await approveExpenseRequest(e.id, { status: "rejected" }); load(); }}>Reject</Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>
          )}

          {activeTab === "costs" && (
            <motion.div key="costs" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Timestamp</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Operational Unit</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Objective</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Fiscal Impact</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {costs.map(c => (
                          <tr key={c.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                            <td className="px-6 py-5 text-xs font-bold text-slate-400 uppercase">{c.date}</td>
                            <td className="px-6 py-5 capitalize">
                               <Badge variant="glass" className="text-[9px] font-semibold uppercase">{c.department}</Badge>
                            </td>
                            <td className="px-6 py-5">
                               <span className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{c.title}</span>
                            </td>
                            <td className="px-6 py-5">
                               <span className="text-sm font-semibold text-slate-900 dark:text-white">{fmt(c.amount)}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
               </Card>
            </motion.div>
          )}

          {activeTab === "payroll" && (
            <motion.div key="payroll" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card variant="glass" className="overflow-hidden border-none shadow-none">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Human Resource</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Clearance</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Cycle</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Net Commitment</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">State</th>
                        <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                      {payroll.map(p => (
                        <tr key={p.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                          <td className="px-6 py-5">
                             <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600 text-[10px] font-semibold">
                                   {p.employee_info?.username.substring(0,2).toUpperCase()}
                                </div>
                                <span className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{p.employee_info?.username}</span>
                             </div>
                          </td>
                          <td className="px-6 py-5">
                             <Badge variant="glass" className="text-[9px] font-semibold uppercase">{p.employee_info?.role}</Badge>
                          </td>
                          <td className="px-6 py-5">
                             <span className="text-xs font-bold text-slate-400 uppercase">{p.period_label}</span>
                          </td>
                          <td className="px-6 py-5">
                             <span className="text-sm font-semibold text-blue-600">{fmt(p.net_salary)}</span>
                          </td>
                          <td className="px-6 py-5">
                             <Badge variant={p.pay_status === "paid" ? "success" : "glass"} className="h-5 px-2 text-[9px] font-semibold uppercase">
                               {p.pay_status}
                             </Badge>
                          </td>
                          <td className="px-6 py-5 text-right">
                            {p.pay_status === "pending" && <Button size="sm" className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[9px] uppercase tracking-widest" onClick={async () => { await api.post(`/api/finance/payroll/${p.id}/process_payroll/`); load(); }}>Process</Button>}
                            {p.pay_status === "processed" && <Button size="sm" className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[9px] uppercase tracking-widest" onClick={async () => { await api.post(`/api/finance/payroll/${p.id}/mark_paid/`); load(); }}>Pay</Button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>
          )}

          {activeTab === "authority" && (
            <motion.div key="authority" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="p-8 rounded-3xl bg-blue-600/10 border border-blue-500/20 flex flex-col md:flex-row items-center gap-6">
                 <div className="h-16 w-16 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-sm shrink-0">
                    <ShieldCheck className="h-8 w-8" />
                 </div>
                 <div className="space-y-1">
                    <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Decentralized Authorization Governance</h3>
                    <p className="text-sm text-slate-400 font-bold">Configure autonomous procurement thresholds across departmental leadership. Limits allow bypassing administrative oversight for low-friction operational acquisition.</p>
                 </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {users.map(u => (
                  <Card key={u.id} variant="glass" className="p-6 group hover:border-blue-500/30 transition-all duration-300 relative overflow-hidden">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-semibold uppercase shadow-sm group-hover:bg-blue-600/10 group-hover:text-blue-600 transition-colors">{u.username.substring(0,2)}</div>
                        <div className="space-y-0.5">
                          <p className="text-base font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{u.username}</p>
                          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest">{u.role}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600" onClick={() => { setSelectedItem(u); setAuthorityLimit(u.auto_approve_limit?.toString() || "0"); setIsAuthorityModalOpen(true); }}>
                        <Edit2 className="h-4 w-4"/>
                      </Button>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-blue-50 dark:border-blue-900/10">
                      <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest mb-2">Auto-Approve Threshold</p>
                      <div className="flex items-center justify-between">
                        <p className="text-2xl font-semibold text-blue-600">{fmt(parseFloat(u.auto_approve_limit || 0))}</p>
                        {parseFloat(u.auto_approve_limit || 0) > 0 && <Badge variant="success" className="h-5 px-2 text-[8px] font-semibold uppercase">Active Clearance</Badge>}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Re-styled Dialogs */}
      <Dialog open={isBudgetModalOpen} onOpenChange={setIsBudgetModalOpen}>
        <DialogContent className="sm:max-w-[425px] bg-white dark:bg-card border border-border shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">{selectedItem ? "Edit Budget" : "New Budget"}</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">Set capital allocation for an operational unit</DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 py-4">
             <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">Department</Label>
                <Select value={budgetForm.department} onValueChange={(v) => setBudgetForm({...budgetForm, department: v})}>
                  <SelectTrigger className="h-10 bg-background border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                    {Object.entries(DEPT_LABELS).map(([k, v]) => <SelectItem key={k} value={k} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{v}</SelectItem>)}
                  </SelectContent>
                </Select>
             </div>
             <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">Period Label</Label>
                <Input
                  placeholder="e.g. Q2 2026"
                  className="h-10 bg-background border-border text-foreground"
                  value={budgetForm.period_label}
                  onChange={(e) => setBudgetForm({...budgetForm, period_label: e.target.value})}
                />
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Total Budget ($)</Label>
                  <Input
                    type="number"
                    className="h-10 bg-background border-border text-foreground"
                    value={budgetForm.total_budget}
                    onChange={(e) => setBudgetForm({...budgetForm, total_budget: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Auto-Approve Cap ($)</Label>
                  <Input
                    type="number"
                    className="h-10 bg-background border-border text-foreground"
                    value={budgetForm.auto_approve_limit}
                    onChange={(e) => setBudgetForm({...budgetForm, auto_approve_limit: e.target.value})}
                  />
                </div>
             </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsBudgetModalOpen(false)} className="h-10 rounded-lg">Cancel</Button>
            <Button
              className="h-10 flex-1 rounded-lg bg-primary hover:bg-primary/90 text-white"
              onClick={handleSaveBudget}
            >
              Save Budget
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAuthorityModalOpen} onOpenChange={setIsAuthorityModalOpen}>
        <DialogContent className="sm:max-w-[425px] bg-white dark:bg-card border border-border shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">Approval Authority</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">Set auto-approve threshold for {selectedItem?.username}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 py-4">
             <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-600/10 border border-blue-200 dark:border-blue-500/20 flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-white">
                   <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                   <p className="text-xs font-medium text-muted-foreground">Role</p>
                   <p className="text-sm font-semibold text-foreground">{selectedItem?.role}</p>
                </div>
             </div>
             <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">Auto-Approve Threshold ($)</Label>
                <Input
                  type="number"
                  className="h-10 bg-background border-border text-foreground"
                  value={authorityLimit}
                  onChange={(e) => setAuthorityLimit(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">Requests below this amount bypass manual review.</p>
             </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsAuthorityModalOpen(false)} className="h-10 rounded-lg">Cancel</Button>
            <Button
              className="h-10 flex-1 rounded-lg bg-primary hover:bg-primary/90 text-white"
              onClick={handleUpdateAuthority}
            >
              Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
