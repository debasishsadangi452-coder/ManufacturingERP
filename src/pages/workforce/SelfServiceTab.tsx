import { motion } from "framer-motion";
import { Clock, Check, X, AlertTriangle, Calendar, BookOpen, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getMyAttendance, getMyLeave, getMyShift, getMyNotifications, selfClockAction, applyMyLeave } from "@/lib/api";
import { useState } from "react";
import { Input } from "@/components/ui/input";

export default function EmployeeSelfService() {
  const qc = useQueryClient();
  const today = new Date().toISOString().split("T")[0];
  const [showLeave, setShowLeave] = useState(false);

  const { data: attendance = [] } = useQuery({ queryKey: ["my-attendance"], queryFn: async () => (await getMyAttendance()).data });
  const { data: leaveData = {} } = useQuery({ queryKey: ["my-leave"], queryFn: async () => (await getMyLeave()).data }) as any;
  const { data: shiftData = {} } = useQuery({ queryKey: ["my-shift"], queryFn: async () => (await getMyShift()).data }) as any;
  const { data: notifications = [] } = useQuery({ queryKey: ["my-notifications"], queryFn: async () => (await getMyNotifications()).data });

  const clockMut = useMutation({
    mutationFn: (action: "clock_in" | "clock_out") => selfClockAction(action),
    onSuccess: (_, action) => { qc.invalidateQueries({ queryKey: ["my-attendance"] }); toast.success(action === "clock_in" ? "Clocked In!" : "Clocked Out!"); }
  });

  const todayRecord = (attendance as any[]).find(r => r.date === today);
  const isClockedIn = todayRecord?.check_in && !todayRecord?.check_out;
  const isClockedOut = todayRecord?.check_out;

  const { data: leaveTypes = [] } = useQuery({ queryKey: ["leave-types"], queryFn: async () => (await getLeaveTypes()).data });
  const [leaveForm, setLeaveForm] = useState({ leave_type: "", start_date: "", end_date: "", reason: "" });

  const applyLeaveMut = useMutation({
    mutationFn: (data: any) => applyMyLeave(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-leave"] });
      toast.success("Leave application submitted!");
      setShowLeave(false);
      setLeaveForm({ leave_type: "", start_date: "", end_date: "", reason: "" });
    },
    onError: (err: any) => {
      toast.error("Failed to apply", { description: err.response?.data?.detail || "Something went wrong" });
    }
  });

  const leaveRequests: any[] = leaveData?.requests || [];
  const leaveBalances: any[] = leaveData?.balances || [];

  const notifTypeColors: Record<string, string> = {
    leave: "bg-blue-500/20 text-blue-400",
    shift: "bg-purple-500/20 text-purple-400",
    training: "bg-amber-500/20 text-amber-400",
    safety: "bg-red-500/20 text-red-400",
    general: "bg-slate-500/20 text-slate-400",
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">

        {/* Clock In/Out Card */}
        <Card variant="glass" className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-xl bg-primary/10"><Clock className="h-5 w-5 text-primary" /></div>
            <h3 className="font-semibold">Today's Attendance</h3>
          </div>
          <div className="space-y-2 text-sm mb-4">
            <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span>{today}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Check In</span><span className={isClockedIn || isClockedOut ? "text-emerald-400" : "text-muted-foreground"}>{todayRecord?.check_in ? new Date(todayRecord.check_in).toLocaleTimeString() : "—"}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Check Out</span><span>{todayRecord?.check_out ? new Date(todayRecord.check_out).toLocaleTimeString() : "—"}</span></div>
            {todayRecord?.working_hours > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Hours Worked</span><span className="text-emerald-400 font-medium">{todayRecord.working_hours}h</span></div>}
            {todayRecord?.overtime_hours > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Overtime</span><span className="text-amber-400 font-medium">+{todayRecord.overtime_hours}h</span></div>}
          </div>
          {!isClockedIn && !isClockedOut ? (
            <Button className="w-full" onClick={() => clockMut.mutate("clock_in")} disabled={clockMut.isPending}>
              <Clock className="mr-2 h-4 w-4" />Clock In
            </Button>
          ) : isClockedIn ? (
            <Button variant="outline" className="w-full" onClick={() => clockMut.mutate("clock_out")} disabled={clockMut.isPending}>
              <Clock className="mr-2 h-4 w-4" />Clock Out
            </Button>
          ) : (
            <div className="text-center"><Badge className="bg-emerald-500/20 text-emerald-400"><Check className="mr-1 h-3.5 w-3.5" />Day Complete</Badge></div>
          )}
        </Card>

        {/* My Shift Card */}
        <Card variant="glass" className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-xl bg-purple-500/10"><Calendar className="h-5 w-5 text-purple-400" /></div>
            <h3 className="font-semibold">My Shift</h3>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Shift Type</span><span className="capitalize font-medium">{shiftData?.current_shift || "—"}</span></div>
          </div>
          {(shiftData?.weekly_assignments || []).length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-muted-foreground font-medium">This Week</p>
              {shiftData.weekly_assignments.slice(0, 4).map((a: any) => (
                <div key={a.id} className="flex justify-between text-xs bg-muted/30 rounded-lg px-3 py-2">
                  <span>{a.date}</span><span className="text-primary">{a.shift_name}</span>
                </div>
              ))}
            </div>
          )}
          {(shiftData?.weekly_assignments || []).length === 0 && (
            <p className="text-sm text-muted-foreground mt-4 text-center">No assignments this week</p>
          )}
        </Card>

        {/* Notifications Card */}
        <Card variant="glass" className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-xl bg-amber-500/10"><AlertTriangle className="h-5 w-5 text-amber-400" /></div>
            <h3 className="font-semibold">Notifications</h3>
            {(notifications as any[]).filter(n => !n.is_read).length > 0 && (
              <Badge className="ml-auto bg-red-500/20 text-red-400 text-xs">{(notifications as any[]).filter(n => !n.is_read).length} new</Badge>
            )}
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {(notifications as any[]).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center">No notifications</p>
            ) : (notifications as any[]).slice(0, 6).map((n: any) => (
              <div key={n.id} className={`rounded-lg p-2.5 ${n.is_read ? "bg-muted/20" : "bg-muted/40 border border-border"}`}>
                <div className="flex items-start gap-2">
                  <Badge className={`text-[10px] shrink-0 ${notifTypeColors[n.notification_type] || notifTypeColors.general}`}>{n.notification_type}</Badge>
                  <p className="text-xs text-foreground leading-relaxed">{n.title}</p>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Leave Management Section */}
      <Card variant="glass" className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-500/10"><BookOpen className="h-5 w-5 text-blue-400" /></div>
            <h3 className="font-semibold">My Leave Management</h3>
          </div>
          <Button size="sm" onClick={() => setShowLeave(true)}>
            <Plus className="mr-2 h-4 w-4" /> Apply for Leave
          </Button>
        </div>

        {leaveBalances.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {leaveBalances.map((b: any) => (
              <motion.div key={b.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-xl bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground mb-1">{b.leave_type_name}</p>
                <p className="text-2xl font-bold text-foreground">{b.remaining_days}</p>
                <p className="text-xs text-muted-foreground">of {b.total_days} days remaining</p>
                <div className="mt-2 w-full bg-muted rounded-full h-1.5">
                  <div className="bg-primary h-1.5 rounded-full" style={{ width: `${Math.min((+b.remaining_days / Math.max(+b.total_days, 1)) * 100, 100)}%` }} />
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="bg-muted/20 rounded-xl p-8 text-center border border-dashed border-border">
            <Calendar className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-20" />
            <p className="text-sm text-muted-foreground">No leave balances allocated yet.</p>
            <p className="text-[10px] text-muted-foreground mt-1">Contact HR to initialize your leave quotas.</p>
          </div>
        )}
      </Card>

      {/* Recent Leave Requests */}
      <Card variant="glass" className="p-5">
        <h3 className="font-semibold mb-4">Recent Requests</h3>
        {leaveRequests.length > 0 ? (
          <div className="space-y-2">
            {leaveRequests.slice(0, 5).map((r: any) => (
              <div key={r.id} className="flex items-center justify-between bg-muted/20 rounded-lg px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{r.leave_type_name}</p>
                  <p className="text-xs text-muted-foreground">{r.start_date} → {r.end_date} ({r.duration_days}d)</p>
                </div>
                <Badge className={{ pending: "bg-amber-500/20 text-amber-400", approved: "bg-emerald-500/20 text-emerald-400", rejected: "bg-red-500/20 text-red-400", cancelled: "bg-slate-500/20 text-slate-400" }[r.status] || ""}>{r.status}</Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center py-6 text-sm text-muted-foreground bg-muted/10 rounded-lg italic">
            You haven't submitted any leave requests yet.
          </p>
        )}
      </Card>

      {/* Apply Leave Modal */}
      {showLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowLeave(false)}>
          <div className="w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <Card variant="glass" className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg">Apply for Leave</h3>
                <Button variant="ghost" size="icon-sm" onClick={() => setShowLeave(false)}><X className="h-4 w-4" /></Button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Leave Type</label>
                  <select 
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" 
                    value={leaveForm.leave_type} 
                    onChange={e => setLeaveForm(p => ({ ...p, leave_type: e.target.value }))}
                  >
                    <option value="">Select leave type...</option>
                    {(leaveTypes as any[]).map((lt: any) => <option key={lt.id} value={lt.id}>{lt.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Start Date</label>
                    <Input type="date" value={leaveForm.start_date} onChange={e => setLeaveForm(p => ({ ...p, start_date: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">End Date</label>
                    <Input type="date" value={leaveForm.end_date} onChange={e => setLeaveForm(p => ({ ...p, end_date: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Reason</label>
                  <textarea 
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]" 
                    value={leaveForm.reason} 
                    onChange={e => setLeaveForm(p => ({ ...p, reason: e.target.value }))} 
                    placeholder="Provide a reason for leave..."
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <Button variant="outline" className="flex-1" onClick={() => setShowLeave(false)}>Cancel</Button>
                <Button className="flex-1" disabled={applyLeaveMut.isPending} onClick={() => applyLeaveMut.mutate(leaveForm)}>
                  {applyLeaveMut.isPending ? "Submitting..." : "Submit Application"}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
