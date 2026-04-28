import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Check, X, Clock, Calendar, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLeaveRequests, getLeaveTypes, approveLeave, rejectLeave, createLeaveRequest, getLeaveBalances, getEmployees } from "@/lib/api";

const statusColors: Record<string, string> = {
  pending: "bg-amber-500/20 text-amber-400",
  approved: "bg-emerald-500/20 text-emerald-400",
  rejected: "bg-red-500/20 text-red-400",
  cancelled: "bg-slate-500/20 text-slate-400",
};

export default function LeaveTab({ canEdit, isEmployee }: { canEdit: boolean; isEmployee?: boolean }) {
  const qc = useQueryClient();
  const [showApply, setShowApply] = useState(false);
  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [form, setForm] = useState({ employee: "", leave_type: "", start_date: "", end_date: "", reason: "" });

  const { data: requests = [], isLoading } = useQuery({ queryKey: ["leave-requests"], queryFn: async () => (await getLeaveRequests()).data });
  const { data: leaveTypes = [] } = useQuery({ queryKey: ["leave-types"], queryFn: async () => (await getLeaveTypes()).data });
  const { data: employees = [] } = useQuery({ queryKey: ["employees"], queryFn: async () => (await getEmployees()).data });
  const { data: balances = [] } = useQuery({ queryKey: ["leave-balances"], queryFn: async () => (await getLeaveBalances()).data });

  const approveMut = useMutation({ mutationFn: (id: number) => approveLeave(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-requests"] }); toast.success("Leave approved"); } });
  const rejectMut = useMutation({ mutationFn: ({ id, reason }: any) => rejectLeave(id, reason), onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-requests"] }); toast.success("Leave rejected"); setRejectId(null); setRejectReason(""); } });
  const applyMut = useMutation({ mutationFn: (d: any) => createLeaveRequest(d), onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-requests"] }); toast.success("Leave applied"); setShowApply(false); }, onError: () => toast.error("Failed to apply") });

  const pending = (requests as any[]).filter(r => r.status === "pending");
  const approved = (requests as any[]).filter(r => r.status === "approved");

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid gap-6 sm:grid-cols-4">
        {[
          { label: "Pending Review", value: pending.length, color: "text-amber-500", icon: Clock, bg: "bg-amber-500/10" },
          { label: "Total Approved", value: approved.length, color: "text-emerald-500", icon: Check, bg: "bg-emerald-500/10" },
          { label: "Active Absence", value: (approved as any[]).filter(r => { const today = new Date().toISOString().split("T")[0]; return r.start_date <= today && r.end_date >= today; }).length, color: "text-blue-500", icon: Calendar, bg: "bg-blue-500/10" },
          { label: "Policy Types", value: (leaveTypes as any[]).length, color: "text-purple-500", icon: AlertTriangle, bg: "bg-purple-500/10" },
        ].map((s, idx) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}>
            <Card variant="glass" className="p-6 relative group overflow-hidden hover:border-blue-500/50 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{s.label}</p>
                  <h3 className={cn("text-3xl font-bold tracking-tighter", s.color)}>{s.value}</h3>
                </div>
                <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:rotate-12", s.bg, s.color)}>
                  <s.icon className="h-6 w-6" />
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
        <div className="space-y-1">
          <h3 className="text-xl font-bold uppercase tracking-tight text-foreground">Absence Management</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Employee leave requests and entitlement tracking</p>
        </div>
        <div className="flex items-center gap-3">
          {canEdit && (
            <Button 
              variant="ghost" 
              className="h-10 px-5 rounded-xl text-slate-600 dark:text-slate-300 font-bold text-xs uppercase tracking-widest hover:bg-black/5 dark:hover:bg-white/5"
              onClick={() => {
                setForm({ employee: "", leave_type: "", start_date: "", end_date: "", reason: "" });
                setShowApply(true);
              }}
            >
              <Calendar className="mr-2 h-4 w-4" /> Record Absence
            </Button>
          )}
          <Button 
            className="h-10 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-[0.1em] shadow-lg shadow-blue-600/20" 
            onClick={() => {
              setForm({ employee: "", leave_type: "", start_date: "", end_date: "", reason: "" });
              setShowApply(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" /> Request Leave
          </Button>
        </div>
      </div>

      {/* Requests Table */}
      <Card variant="glass" className="overflow-hidden border-none shadow-none bg-white dark:bg-slate-900/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Employee</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Leave Type</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Period</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Days</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Reason</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-20 text-slate-400 font-bold uppercase tracking-widest">Accessing Requests...</td></tr>
              ) : (requests as any[]).length === 0 ? (
                <tr><td colSpan={7} className="text-center py-20 text-slate-400 font-bold uppercase tracking-widest">No active requests found</td></tr>
              ) : (requests as any[]).map((r: any, i: number) => (
                <motion.tr key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="group hover:bg-blue-50/30 dark:hover:bg-blue-900/5 transition-colors">
                  <td className="px-8 py-5">
                    <div className="space-y-0.5">
                      <p className="font-bold text-sm text-foreground uppercase tracking-tight group-hover:text-blue-600 transition-colors">{r.employee_name}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{r.employee_department}</p>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <Badge variant="glass" className="h-6 px-3 text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300">{r.leave_type_name}</Badge>
                  </td>
                  <td className="px-8 py-5 text-xs font-bold text-foreground uppercase tracking-widest">
                    <span>{r.start_date}</span>
                    <span className="text-slate-400 mx-2 font-normal">→</span>
                    <span>{r.end_date}</span>
                  </td>
                  <td className="px-8 py-5">
                    <span className="text-xs font-bold text-blue-600">{r.duration_days} Days</span>
                  </td>
                  <td className="px-8 py-5">
                    <p className="max-w-[180px] truncate text-[11px] font-medium text-slate-500 dark:text-slate-400 italic">"{r.reason || "No reason specified"}"</p>
                  </td>
                  <td className="px-8 py-5">
                    <Badge className={cn("h-6 px-3 text-[10px] font-bold uppercase border-none shadow-sm", statusColors[r.status] || statusColors.pending)}>
                      {r.status}
                    </Badge>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {canEdit && r.status === "pending" && (
                        <>
                          <Button size="sm" className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] uppercase tracking-widest shadow-lg shadow-emerald-600/20" onClick={() => approveMut.mutate(r.id)} disabled={approveMut.isPending}>
                            <Check className="mr-1.5 h-3 w-3" /> Approve
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 rounded-lg text-rose-500 hover:bg-rose-500/10 font-bold text-[9px] uppercase tracking-widest" onClick={() => setRejectId(r.id)}>
                            <X className="mr-1.5 h-3 w-3" /> Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Leave Balances */}
      {(balances as any[]).length > 0 && (
        <Card variant="glass" className="p-5">
          <h4 className="font-semibold mb-4">Leave Balances ({new Date().getFullYear()})</h4>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(balances as any[]).map((b: any) => (
              <div key={b.id} className="rounded-lg bg-muted/30 p-3">
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium">{b.leave_type_name}</span>
                  <Badge variant="glass">{b.remaining_days}/{b.total_days}</Badge>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5">
                  <div className="bg-primary h-1.5 rounded-full" style={{ width: `${Math.min((b.remaining_days / Math.max(b.total_days, 1)) * 100, 100)}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-1">{b.used_days} used</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Apply Leave Modal */}
      <AnimatePresence>
        {showApply && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowApply(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg mx-4" onClick={e => e.stopPropagation()}>
              <Card variant="glass" className="p-8 border-blue-900/20 bg-slate-900/95 text-white">
                <div className="flex items-center justify-between mb-8">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-bold uppercase tracking-tight text-white">Strategic Absence Log</h3>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Resource deployment adjustment and entitlement reduction</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-400 hover:bg-white/10" onClick={() => setShowApply(false)}>
                    <X className="h-6 w-6" />
                  </Button>
                </div>
                <div className="space-y-6">
                  {canEdit && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Target Personnel</p>
                      <select 
                        className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400 focus:border-blue-500 transition-colors" 
                        value={form.employee} 
                        onChange={e => setForm(p => ({ ...p, employee: e.target.value }))}
                      >
                        <option value="" className="bg-slate-900">Select Resource...</option>
                        {(employees as any[]).map((emp: any) => <option key={emp.id} value={emp.id} className="bg-slate-900">{emp.name || `${emp.first_name} ${emp.last_name}`}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Leave Protocol Type</p>
                    <select 
                      className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400 focus:border-blue-500 transition-colors" 
                      value={form.leave_type} 
                      onChange={e => setForm(p => ({ ...p, leave_type: e.target.value }))}
                    >
                      <option value="" className="bg-slate-900 text-slate-500">Select Protocol...</option>
                      {(leaveTypes as any[]).map((lt: any) => <option key={lt.id} value={lt.id} className="bg-slate-900 text-blue-400">{lt.name}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Protocol Start</p>
                      <Input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Protocol End</p>
                      <Input type="date" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Context / Reason</p>
                    <textarea 
                      className="w-full rounded-xl border border-blue-900/30 bg-slate-950 px-4 py-3 text-sm font-medium text-blue-400 min-h-[100px] focus:border-blue-500 transition-colors placeholder:text-slate-700" 
                      value={form.reason} 
                      onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} 
                      placeholder="Specify mission context..." 
                    />
                  </div>
                </div>
                <div className="flex gap-4 mt-8">
                  <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold uppercase text-xs tracking-widest text-slate-400 hover:bg-white/5" onClick={() => setShowApply(false)}>Abort</Button>
                  <Button className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase text-xs tracking-[0.2em] shadow-2xl shadow-blue-600/30" disabled={applyMut.isPending} onClick={() => applyMut.mutate(form)}>{applyMut.isPending ? "Syncing..." : "Authorize Absence"}</Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reject Reason Modal */}
      {rejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setRejectId(null)}>
          <div className="w-full max-w-sm mx-4" onClick={e => e.stopPropagation()}>
            <Card variant="glass" className="p-6">
              <h3 className="font-bold mb-3">Rejection Reason</h3>
              <textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]" value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Reason for rejection..." />
              <div className="flex gap-3 mt-3">
                <Button variant="outline" className="flex-1" onClick={() => setRejectId(null)}>Cancel</Button>
                <Button variant="destructive" className="flex-1" onClick={() => rejectMut.mutate({ id: rejectId, reason: rejectReason })}>Reject</Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
