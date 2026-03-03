import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DollarSign, BarChart3, Receipt, Users, Layers, ShieldCheck,
  Target, Plus, CheckCircle, XCircle, Edit2, Wallet, Clock
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const API = "http://127.0.0.1:8000/api/finance";

function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("access_token")}`,
  };
}

const fmt = (n: number) => `$${(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (v: number) => `${(v ?? 0).toFixed(1)}%`;

const DEPT_LABELS: Record<string, string> = {
  inventory: "Inventory", quality: "Quality Control", production: "Production",
  maintenance: "Maintenance", procurement: "Procurement",
  logistics: "Logistics", hr: "Human Resources", sales: "Sales", admin: "Administration",
};

type Tab = "overview" | "budgets" | "expenses" | "payroll" | "costs" | "authority";

function Modal({ open, onClose, title, children }: any) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-card border border-border shadow-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-foreground">{title}</h3>
          <Button variant="ghost" size="sm" onClick={onClose}><XCircle className="h-5 w-5" /></Button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: any) {
  return (
    <div className="space-y-1.5 mb-4">
      <label className="text-xs font-semibold text-muted-foreground uppercase">{label}</label>
      {children}
    </div>
  );
}

function BudgetModal({ open, onClose, budget, onSave }: any) {
  const [form, setForm] = useState({ department: "inventory", period: "monthly", period_label: "", total_budget: "", auto_approve_limit: "5000" });
  useEffect(() => {
    if (budget) setForm(budget);
    else setForm({ department: "inventory", period: "monthly", period_label: "", total_budget: "", auto_approve_limit: "5000" });
  }, [budget, open]);

  const save = async () => {
    const method = budget?.id ? "PUT" : "POST";
    const url = budget?.id ? `${API}/budgets/${budget.id}/` : `${API}/budgets/`;
    const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(form) });
    if (res.ok) { toast.success("Saved"); onSave(); onClose(); } else toast.error("Error saving budget");
  };

  return (
    <Modal open={open} onClose={onClose} title={budget ? "Edit Budget" : "New Budget"}>
      <Field label="Department">
        <select className="w-full p-2 rounded border border-border bg-background text-foreground" value={form.department} onChange={e => setForm({...form, department: e.target.value})}>
          {Object.entries(DEPT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Field>
      <Field label="Period Label (e.g. March 2026)"><input type="text" className="w-full p-2 rounded border border-border bg-background text-foreground" value={form.period_label} onChange={e => setForm({...form, period_label: e.target.value})} /></Field>
      <Field label="Total Budget ($)"><input type="number" className="w-full p-2 rounded border border-border bg-background text-foreground" value={form.total_budget} onChange={e => setForm({...form, total_budget: e.target.value})} /></Field>
      <Field label="Dept Auto Approve Limit ($)"><input type="number" className="w-full p-2 rounded border border-border bg-background text-foreground" value={form.auto_approve_limit} onChange={e => setForm({...form, auto_approve_limit: e.target.value})} /></Field>
      <div className="flex justify-end gap-2 mt-4"><Button variant="default" onClick={save}>Save Budget</Button></div>
    </Modal>
  );
}

function UserLimitModal({ open, onClose, user, onSave }: any) {
  const [limit, setLimit] = useState("");
  useEffect(() => { if (user) setLimit(user.auto_approve_limit?.toString() || "0"); }, [user, open]);

  const save = async () => {
    const res = await fetch(`http://127.0.0.1:8000/api/auth/users/${user.id}/`, { 
      method: "PATCH", headers: authHeaders(), body: JSON.stringify({ auto_approve_limit: limit }) 
    });
    if (res.ok) { toast.success("Authority updated"); onSave(); onClose(); } else toast.error("Error updating authority");
  };

  return (
    <Modal open={open} onClose={onClose} title={`Set Authority Limit for ${user?.username}`}>
      <Field label="Auto Approve Limit ($)">
        <input type="number" className="w-full p-2 rounded border border-border bg-background text-foreground" value={limit} onChange={e => setLimit(e.target.value)} />
      </Field>
      <p className="text-xs text-muted-foreground mt-2 mb-4">Orders below this amount will bypass admin review.</p>
      <div className="flex justify-end gap-2 mt-4"><Button variant="default" onClick={save}>Update Authority</Button></div>
    </Modal>
  );
}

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
  
  const [modal, setModal] = useState<{type: "budget"|"limit"|null, data: any}>({type: null, data: null});

  const load = async () => {
    try {
      const urls = [
        `${API}/budgets/dashboard/`, `${API}/budgets/`, `${API}/expenses/`,
        `${API}/operational-costs/`, `${API}/payroll/`, `http://127.0.0.1:8000/api/auth/users/`
      ];
      // Note: Use /operational-costs/ or /costs/ depending on your router. Let's try /operational-costs/ based on recent changes.
      // Wait, earlier the endpoint was /costs/, but then changed to /operational-costs/. I will try handling both or just what we had.
      const res = await Promise.all(urls.map(u => fetch(u, {headers: authHeaders()}).catch(() => ({ok: false})) as Promise<any>));
      
      if (res[0].ok) setSummary(await res[0].json());
      if (res[1].ok) setBudgets(await res[1].json());
      if (res[2].ok) setExpenses(await res[2].json());
      if (res[3].ok) setCosts(await res[3].json());
      if (res[4].ok) setPayroll(await res[4].json());
      if (res[5].ok) setUsers(await res[5].json());
    } catch (e) { toast.error("Failed to load Finance data"); }
  };

  useEffect(() => { if (isFinanceOrAdmin) load(); }, [isFinanceOrAdmin]);

  if (!isFinanceOrAdmin) return <MainLayout title="Access Denied" subtitle="Insufficient Permissions"><div className="p-10 text-center text-muted-foreground">Finance Area is for Admin and Finance users only.</div></MainLayout>;

  return (
    <MainLayout title="Finance Hub" subtitle="Corporate financial planning, budgeting and authority management">
      <div className="space-y-6 pb-10">
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-muted/30 border border-border/50">
          {[
            { id: "overview", label: "Overview", icon: BarChart3 },
            { id: "budgets", label: "Budgets", icon: Target },
            { id: "expenses", label: "Expenses", icon: Receipt },
            { id: "costs", label: "Op Costs", icon: Layers },
            { id: "payroll", label: "Payroll", icon: Users },
            { id: "authority", label: "Authority", icon: ShieldCheck },
          ].map(t => (
            <Button key={t.id} variant={activeTab === t.id ? "secondary" : "ghost"} size="sm" onClick={() => setActiveTab(t.id as Tab)} className="gap-2">
              <t.icon className="h-4 w-4" /> {t.label}
            </Button>
          ))}
          <Button className="ml-auto" variant="outline" size="sm" onClick={load}><Clock className="mr-2 h-4 w-4" />Sync Data</Button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "overview" && (
            <motion.div key="ov" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-4 bg-primary/5 border border-primary/20"><p className="text-xs uppercase text-primary font-bold">Remaining Budget</p><p className="text-2xl font-bold mt-1 text-foreground">{fmt(summary?.budget_remaining)}</p></Card>
              <Card className="p-4 bg-success/5 border border-success/20"><p className="text-xs uppercase text-success font-bold">Payroll Total</p><p className="text-2xl font-bold mt-1 text-foreground">{fmt(summary?.total_payroll_paid)}</p></Card>
              <Card className="p-4 bg-warning/5 border border-warning/20"><p className="text-xs uppercase text-warning font-bold">Pending Requests</p><p className="text-2xl font-bold mt-1 text-foreground">{summary?.pending_approvals || 0}</p></Card>
              <Card className="p-4 bg-info/5 border border-info/20"><p className="text-xs uppercase text-info font-bold">Op Costs</p><p className="text-2xl font-bold mt-1 text-foreground">{fmt(summary?.total_operational_costs)}</p></Card>
            </motion.div>
          )}

          {activeTab === "budgets" && (
            <motion.div key="bg" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="space-y-4">
              <div className="flex justify-between items-center bg-card p-4 rounded-xl border border-border/50">
                <h3 className="font-bold text-foreground">Departmental Budgets Overview</h3>
                <Button size="sm" onClick={() => setModal({type: "budget", data: null})}><Plus className="h-4 w-4 mr-2" />New Budget</Button>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {budgets.map(b => (
                  <Card key={b.id} className="p-5 border-border/40 hover:border-primary/50 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <Badge variant="outline" className="mb-2 bg-primary/10 text-primary border-none">{b.period_label}</Badge>
                        <h4 className="font-bold text-lg text-foreground">{DEPT_LABELS[b.department] || b.department}</h4>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setModal({type: "budget", data: b})}><Edit2 className="h-4 w-4 text-primary"/></Button>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div><p className="text-[10px] text-muted-foreground uppercase">Budgeted</p><p className="font-bold text-foreground">{fmt(b.total_budget)}</p></div>
                      <div><p className="text-[10px] text-muted-foreground uppercase">Spent</p><p className="font-bold text-foreground">{fmt(b.spent)}</p></div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1"><span className="text-muted-foreground">Available: {fmt(b.remaining)}</span><span className="font-bold text-primary">{pct(b.utilization_pct)}</span></div>
                      <Progress value={b.utilization_pct} indicatorClassName="bg-primary" />
                    </div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === "expenses" && (
            <motion.div key="ex" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
              <Card className="rounded-2xl border border-border/50 bg-card overflow-hidden">
                <div className="p-5 border-b border-border/50"><h3 className="font-bold text-foreground">Pending & Approved Expense Requests</h3></div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="bg-muted/30 text-muted-foreground font-mono text-[11px] uppercase"><th className="px-5 py-3">ID</th><th className="px-5 py-3">Title</th><th className="px-5 py-3">Req By</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr></thead>
                    <tbody className="divide-y divide-border/50 text-foreground">
                      {expenses.map(e => (
                        <tr key={e.id} className="hover:bg-muted/10">
                          <td className="px-5 py-3 font-medium">#{e.id}</td>
                          <td className="px-5 py-3">{e.title}</td>
                          <td className="px-5 py-3">{e.requested_by_info?.username}</td>
                          <td className="px-5 py-3 font-bold">{fmt(e.amount)}</td>
                          <td className="px-5 py-3">
                            <Badge variant={e.status.includes('approved') ? "glass" : "outline"} className={e.status.includes('approved') ? "bg-success/20 text-success" : e.status === "rejected" ? "bg-destructive/20 text-destructive" : ""}>
                              {e.status}
                            </Badge>
                          </td>
                          <td className="px-5 py-3 text-right">
                            {e.status === "pending" && (
                              <div className="flex justify-end gap-2">
                                <Button size="sm" variant="outline" className="text-success border-success/30 hover:bg-success/10" onClick={async () => { await fetch(`${API}/expenses/${e.id}/approve/`, {method:"POST", headers:authHeaders(), body:JSON.stringify({status:"approved"})}); load(); }}><CheckCircle className="w-4 h-4" /></Button>
                                <Button size="sm" variant="outline" className="text-destructive border-destructive/30 hover:bg-destructive/10" onClick={async () => { await fetch(`${API}/expenses/${e.id}/approve/`, {method:"POST", headers:authHeaders(), body:JSON.stringify({status:"rejected"})}); load(); }}><XCircle className="w-4 h-4" /></Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                      {expenses.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">No expense requests found.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>
          )}

          {activeTab === "costs" && (
            <motion.div key="co" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
              <Card className="rounded-2xl border border-border/50 bg-card overflow-hidden">
                <div className="p-5 border-b border-border/50"><h3 className="font-bold text-foreground">Operational Costs History</h3></div>
                <div className="overflow-x-auto">
                 <table className="w-full text-left text-sm">
                  <thead><tr className="bg-muted/30 text-muted-foreground font-mono text-[11px] uppercase"><th className="px-5 py-3">Date</th><th className="px-5 py-3">Dept</th><th className="px-5 py-3">Title</th><th className="px-5 py-3">Amount</th></tr></thead>
                  <tbody className="divide-y divide-border/50 text-foreground">
                    {costs.map(c => <tr key={c.id} className="hover:bg-muted/10"><td className="px-5 py-3">{c.date}</td><td className="px-5 py-3 capitalize">{c.department}</td><td className="px-5 py-3">{c.title}</td><td className="px-5 py-3 font-bold">{fmt(c.amount)}</td></tr>)}
                    {costs.length === 0 && <tr><td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">No cost records found.</td></tr>}
                  </tbody>
                 </table>
                </div>
              </Card>
            </motion.div>
          )}

          {activeTab === "payroll" && (
            <motion.div key="py" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
              <Card className="rounded-2xl border border-border/50 bg-card overflow-hidden">
                <div className="p-5 border-b border-border/50"><h3 className="font-bold text-foreground">Payroll Processing</h3></div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead><tr className="bg-muted/30 text-muted-foreground font-mono text-[11px] uppercase"><th className="px-5 py-3">Employee</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Period</th><th className="px-5 py-3">Net Salary</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr></thead>
                    <tbody className="divide-y divide-border/50 text-foreground">
                      {payroll.map(p => (
                        <tr key={p.id} className="hover:bg-muted/10">
                          <td className="px-5 py-3 font-medium">{p.employee_info?.username}</td>
                          <td className="px-5 py-3 uppercase text-[10px]"><Badge variant="outline">{p.employee_info?.role}</Badge></td>
                          <td className="px-5 py-3">{p.period_label}</td>
                          <td className="px-5 py-3 font-bold font-mono text-primary">{fmt(p.net_salary)}</td>
                          <td className="px-5 py-3">
                             <Badge variant={p.pay_status === "paid" ? "glass" : "outline"} className={p.pay_status === "paid" ? "bg-success/20 text-success" : p.pay_status === "processed" ? "bg-info/20 text-info" : ""}>
                               {p.pay_status}
                             </Badge>
                          </td>
                          <td className="px-5 py-3 text-right">
                            {p.pay_status === "pending" && <Button size="sm" onClick={async () => { await fetch(`${API}/payroll/${p.id}/process_payroll/`, {method:"POST", headers:authHeaders()}); load();}}>Process</Button>}
                            {p.pay_status === "processed" && <Button size="sm" className="bg-success text-white hover:bg-success/90" onClick={async () => { await fetch(`${API}/payroll/${p.id}/mark_paid/`, {method:"POST", headers:authHeaders()}); load();}}>Pay</Button>}
                          </td>
                        </tr>
                      ))}
                      {payroll.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">No payroll items found.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>
          )}

          {activeTab === "authority" && (
            <motion.div key="at" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="space-y-4">
              <div className="p-5 rounded-2xl bg-primary/5 border border-primary/20 backdrop-blur-sm flex items-center gap-4">
                 <div className="p-3 rounded-xl bg-primary/20 text-primary"><ShieldCheck className="h-6 w-6" /></div>
                 <div><h3 className="text-base font-bold text-foreground">Procurement Authority Management</h3><p className="text-xs text-muted-foreground">Set individual auto-approve limits for users to allow autonomous decentralized purchasing.</p></div>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {users.map(u => (
                  <Card key={u.id} className="p-5 border border-border/40 hover:border-primary/50 transition-all">
                    <div className="flex justify-between items-center mb-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center font-bold uppercase">{u.username.substring(0,2)}</div>
                        <div>
                          <p className="font-bold leading-tight">{u.username}</p>
                          <p className="text-[10px] text-muted-foreground uppercase">{u.role}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setModal({type: "limit", data: u})}><Edit2 className="h-4 w-4"/></Button>
                    </div>
                    <div className="bg-muted/30 p-3 rounded-xl border border-border/50">
                      <p className="text-[10px] text-muted-foreground uppercase mb-1">Auto-Approve Threshold</p>
                      <div className="flex items-center justify-between">
                        <p className="text-2xl font-mono text-primary font-bold">{fmt(parseFloat(u.auto_approve_limit || 0))}</p>
                        {parseFloat(u.auto_approve_limit || 0) > 0 && <Badge variant="glass" className="bg-success/20 text-success border-none text-[9px] px-1.5 h-5 uppercase">Active</Badge>}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        <BudgetModal open={modal.type === "budget"} budget={modal.data} onClose={() => setModal({type: null, data: null})} onSave={load} />
        <UserLimitModal open={modal.type === "limit"} user={modal.data} onClose={() => setModal({type: null, data: null})} onSave={load} />
      </div>
    </MainLayout>
  );
}
