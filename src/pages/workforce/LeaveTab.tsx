import { useState } from "react";
import { motion } from "framer-motion";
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
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Pending", value: pending.length, color: "text-amber-400", bg: "bg-amber-500/10" },
          { label: "Approved", value: approved.length, color: "text-emerald-400", bg: "bg-emerald-500/10" },
          { label: "Today on Leave", value: (approved as any[]).filter(r => { const today = new Date().toISOString().split("T")[0]; return r.start_date <= today && r.end_date >= today; }).length, color: "text-blue-400", bg: "bg-blue-500/10" },
          { label: "Leave Types", value: (leaveTypes as any[]).length, color: "text-purple-400", bg: "bg-purple-500/10" },
        ].map(s => (
          <Card key={s.label} variant="glass" className="p-4">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className={cn("text-3xl font-bold mt-1", s.color)}>{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Leave Requests</h3>
        <Button size="sm" onClick={() => setShowApply(true)}><Plus className="mr-2 h-4 w-4" />Apply Leave</Button>
      </div>

      {/* Requests Table */}
      <Card variant="glass">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th><th>Leave Type</th><th>Period</th><th>Days</th>
                <th>Reason</th><th>Status</th>
                {canEdit && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
              ) : (requests as any[]).length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">No leave requests</td></tr>
              ) : (requests as any[]).map((r: any, i: number) => (
                <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}>
                  <td><span className="font-medium">{r.employee_name}</span><span className="block text-xs text-muted-foreground">{r.employee_department}</span></td>
                  <td>{r.leave_type_name}</td>
                  <td className="text-sm"><span>{r.start_date}</span><span className="text-muted-foreground mx-1">→</span><span>{r.end_date}</span></td>
                  <td>{r.duration_days}d</td>
                  <td className="max-w-[200px] truncate text-sm text-muted-foreground">{r.reason || "—"}</td>
                  <td><Badge className={statusColors[r.status] || statusColors.pending}>{r.status}</Badge></td>
                  {canEdit && (
                    <td className="text-right">
                      {r.status === "pending" && (
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="success" onClick={() => approveMut.mutate(r.id)} disabled={approveMut.isPending}><Check className="h-3.5 w-3.5" /></Button>
                          <Button size="sm" variant="destructive" onClick={() => setRejectId(r.id)}><X className="h-3.5 w-3.5" /></Button>
                        </div>
                      )}
                    </td>
                  )}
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
      {showApply && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowApply(false)}>
          <div className="w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <Card variant="glass" className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg">Apply for Leave</h3>
                <Button variant="ghost" size="icon-sm" onClick={() => setShowApply(false)}><X className="h-4 w-4" /></Button>
              </div>
              <div className="space-y-3">
                {canEdit && (
                  <div><label className="text-xs text-muted-foreground mb-1 block">Employee</label>
                    <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.employee} onChange={e => setForm(p => ({ ...p, employee: e.target.value }))}>
                      <option value="">Select employee...</option>
                      {(employees as any[]).map((emp: any) => <option key={emp.id} value={emp.id}>{emp.name || `${emp.first_name} ${emp.last_name}`}</option>)}
                    </select>
                  </div>
                )}
                <div><label className="text-xs text-muted-foreground mb-1 block">Leave Type</label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.leave_type} onChange={e => setForm(p => ({ ...p, leave_type: e.target.value }))}>
                    <option value="">Select type...</option>
                    {(leaveTypes as any[]).map((lt: any) => <option key={lt.id} value={lt.id}>{lt.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-xs text-muted-foreground mb-1 block">Start Date</label><Input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} /></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">End Date</label><Input type="date" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))} /></div>
                </div>
                <div><label className="text-xs text-muted-foreground mb-1 block">Reason</label><textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]" value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} placeholder="Optional reason..." /></div>
              </div>
              <div className="flex gap-3 mt-4">
                <Button variant="outline" className="flex-1" onClick={() => setShowApply(false)}>Cancel</Button>
                <Button className="flex-1" disabled={applyMut.isPending} onClick={() => applyMut.mutate(form)}>{applyMut.isPending ? "Applying..." : "Apply"}</Button>
              </div>
            </Card>
          </div>
        </div>
      )}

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
