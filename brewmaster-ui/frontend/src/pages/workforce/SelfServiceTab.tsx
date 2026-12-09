import { motion, AnimatePresence } from "framer-motion";
import { Clock, Check, X, AlertTriangle, Calendar, BookOpen, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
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
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Attendance Telemetry */}
        <Card variant="glass" className="p-6 relative group overflow-hidden bg-white dark:bg-slate-900/50 border-none shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Daily Telemetry</p>
              <h3 className="text-lg font-bold text-foreground uppercase tracking-tight text-white">Attendance Log</h3>
            </div>
            <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:rotate-12", isClockedIn ? "bg-emerald-500/10 text-emerald-500" : "bg-blue-500/10 text-blue-500")}>
              <Clock className="h-6 w-6" />
            </div>
          </div>
          
          <div className="space-y-4 mb-8">
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950/50 rounded-xl border border-slate-100 dark:border-slate-800">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest text-white">Sync Status</span>
              <Badge variant="glass" className={cn("h-6 px-3 text-[9px] font-black uppercase", isClockedIn ? "text-emerald-500" : isClockedOut ? "text-slate-400" : "text-blue-500")}>
                {isClockedIn ? "Active Deployment" : isClockedOut ? "Session Complete" : "Ready for Sync"}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 dark:bg-slate-950/50 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest text-white">Activation</p>
                <p className="text-xs font-bold text-foreground mt-1 text-white">{todayRecord?.check_in ? new Date(todayRecord.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "—:—"}</p>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950/50 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest text-white">Termination</p>
                <p className="text-xs font-bold text-foreground mt-1 text-white">{todayRecord?.check_out ? new Date(todayRecord.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "—:—"}</p>
              </div>
            </div>
          </div>

          {!isClockedIn && !isClockedOut ? (
            <Button className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-[0.2em] shadow-lg shadow-blue-600/20" onClick={() => clockMut.mutate("clock_in")} disabled={clockMut.isPending}>
              Initialize Session
            </Button>
          ) : isClockedIn ? (
            <Button variant="outline" className="w-full h-12 rounded-xl border-blue-200 dark:border-blue-900/30 text-blue-600 dark:text-blue-400 font-bold text-xs uppercase tracking-[0.2em] hover:bg-blue-50 dark:hover:bg-blue-900/10" onClick={() => clockMut.mutate("clock_out")} disabled={clockMut.isPending}>
              Terminate Session
            </Button>
          ) : (
            <div className="h-12 flex items-center justify-center bg-emerald-500/5 rounded-xl border border-emerald-500/20">
              <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-2">
                <Check className="h-4 w-4" /> Operational Window Closed
              </p>
            </div>
          )}
        </Card>

        {/* Deployment Metadata */}
        <Card variant="glass" className="p-6 bg-white dark:bg-slate-900/50 border-none shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Active Deployment</p>
              <h3 className="text-lg font-bold text-foreground uppercase tracking-tight text-white">Operational Shift</h3>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <Calendar className="h-6 w-6" />
            </div>
          </div>
          
          <div className="p-4 bg-slate-50 dark:bg-slate-950/50 rounded-xl border border-slate-100 dark:border-slate-800 mb-6">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 text-white">Current Protocol</p>
            <p className="text-sm font-bold text-purple-500 uppercase tracking-tight">{shiftData?.current_shift || "STANDBY MODE"}</p>
          </div>

          <div className="space-y-2">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest text-white">Upcoming Assignments</p>
            <div className="space-y-1.5">
              {(shiftData?.weekly_assignments || []).slice(0, 3).map((a: any) => (
                <div key={a.id} className="flex items-center justify-between p-3 bg-slate-50/50 dark:bg-slate-950/30 rounded-xl border border-slate-100 dark:border-slate-900/50">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">{a.date}</span>
                  <span className="text-[10px] font-black text-blue-500 uppercase tracking-tighter">{a.shift_name}</span>
                </div>
              ))}
              {(shiftData?.weekly_assignments || []).length === 0 && (
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest py-8 text-center italic text-white opacity-50">No assigned protocols</p>
              )}
            </div>
          </div>
        </Card>

        {/* Intelligence Feed */}
        <Card variant="glass" className="p-6 bg-white dark:bg-slate-900/50 border-none shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Intelligence Feed</p>
              <h3 className="text-lg font-bold text-foreground uppercase tracking-tight text-white">Notifications</h3>
            </div>
            {(notifications as any[]).filter(n => !n.is_read).length > 0 && (
              <Badge className="bg-rose-500 text-white text-[9px] font-black px-2 h-5 border-none shadow-lg shadow-rose-500/20">{(notifications as any[]).filter(n => !n.is_read).length} NEW</Badge>
            )}
          </div>
          
          <div className="space-y-3 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
            {(notifications as any[]).length === 0 ? (
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest py-12 text-center text-white opacity-50">No incoming intelligence</p>
            ) : (notifications as any[]).slice(0, 5).map((n: any) => (
              <motion.div key={n.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className={cn("p-3 rounded-xl border transition-all cursor-pointer hover:bg-blue-50/50 dark:hover:bg-blue-900/10", n.is_read ? "bg-slate-50 dark:bg-slate-950/20 border-slate-100 dark:border-slate-800/50 opacity-60" : "bg-white dark:bg-slate-950/50 border-blue-100/50 dark:border-blue-900/30")}>
                <div className="flex items-center gap-2 mb-1.5">
                  <Badge className={cn("h-4 px-1.5 text-[7px] font-black uppercase border-none", notifTypeColors[n.notification_type] || notifTypeColors.general)}>
                    {n.notification_type}
                  </Badge>
                  <p className="text-[8px] font-bold text-slate-400 uppercase">{new Date(n.created_at).toLocaleDateString()}</p>
                </div>
                <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 leading-tight uppercase tracking-tight">{n.title}</p>
              </motion.div>
            ))}
          </div>
        </Card>
      </div>

      {/* Absence Intelligence Section */}
      <Card variant="glass" className="p-8 border-none bg-blue-600/5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="space-y-1">
            <h3 className="text-xl font-bold uppercase tracking-tight text-foreground text-white">Personnel Absence Protocols</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Authorized entitlement management and balance tracking</p>
          </div>
          <Button 
            className="h-10 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-[0.1em] shadow-lg shadow-blue-600/20" 
            onClick={() => setShowLeave(true)}
          >
            <Plus className="mr-2 h-4 w-4" /> Request Protocol Activation
          </Button>
        </div>

        {leaveBalances.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {leaveBalances.map((b: any, idx: number) => (
              <motion.div key={b.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }} className="rounded-2xl bg-white dark:bg-slate-900/80 p-6 shadow-xl border border-blue-100/20 dark:border-blue-900/10 group hover:border-blue-500/30 transition-all">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1 text-white">{b.leave_type_name}</p>
                <div className="flex items-end gap-2 mb-4">
                  <p className="text-3xl font-black text-blue-600 tracking-tighter">{b.remaining_days}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1.5 text-white">Days Authorized</p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 uppercase tracking-widest text-white">
                    <span>Utilization</span>
                    <span>{b.used_days} / {b.total_days} UNIT</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }} 
                      animate={{ width: `${Math.min((+b.remaining_days / Math.max(+b.total_days, 1)) * 100, 100)}%` }} 
                      className="h-full bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.4)]"
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="bg-white/40 dark:bg-slate-900/40 rounded-2xl p-12 text-center border border-dashed border-blue-200 dark:border-blue-900/30">
            <Calendar className="h-12 w-12 text-blue-400/30 mx-auto mb-4" />
            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest text-white">Protocol Sync Pending</p>
            <p className="text-[10px] text-slate-400 uppercase mt-2 text-white opacity-50">Personal entitlement matrices have not been initialized by command center.</p>
          </div>
        )}
      </Card>

      {/* Strategic Absence History */}
      <Card variant="glass" className="p-8 bg-white dark:bg-slate-900/50 border-none shadow-xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-8 w-8 rounded-lg bg-blue-600/10 flex items-center justify-center text-blue-600">
            <BookOpen className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-foreground text-white">Operational Absence Registry</h3>
        </div>
        
        {leaveRequests.length > 0 ? (
          <div className="space-y-3">
            {leaveRequests.slice(0, 5).map((r: any, idx: number) => (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }} key={r.id} className="flex items-center justify-between bg-slate-50 dark:bg-slate-950/50 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 rounded-2xl px-6 py-4 border border-slate-100 dark:border-slate-800 transition-all group">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-foreground uppercase tracking-tight group-hover:text-blue-600 transition-colors text-white">{r.leave_type_name}</p>
                  <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white opacity-60">
                    <span>{r.start_date}</span>
                    <span className="text-blue-500">→</span>
                    <span>{r.end_date}</span>
                    <span className="h-1 w-1 rounded-full bg-slate-300 mx-1" />
                    <span>{r.duration_days} Days Authorized</span>
                  </div>
                </div>
                <Badge className={cn("h-7 px-4 text-[9px] font-black uppercase border-none shadow-sm", { pending: "bg-amber-500/10 text-amber-500", approved: "bg-emerald-500/10 text-emerald-400", rejected: "bg-rose-500/10 text-rose-500", cancelled: "bg-slate-500/10 text-slate-400" }[r.status] || "")}>
                  {r.status}
                </Badge>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center bg-slate-50/50 dark:bg-slate-950/20 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic opacity-50 text-white">Personnel deployment history is currently empty</p>
          </div>
        )}
      </Card>

      {/* Application Modals */}
      <AnimatePresence>
        {showLeave && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowLeave(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg mx-4" onClick={e => e.stopPropagation()}>
              <Card variant="glass" className="p-8 border-blue-900/20 bg-slate-900/95 text-white">
                <div className="flex items-center justify-between mb-8">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-bold uppercase tracking-tight text-white">Strategic Absence Log</h3>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Resource deployment adjustment and entitlement reduction</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-400 hover:bg-white/10" onClick={() => setShowLeave(false)}>
                    <X className="h-6 w-6" />
                  </Button>
                </div>
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Protocol Selection</p>
                    <select 
                      className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400 focus:border-blue-500 transition-colors" 
                      value={leaveForm.leave_type} 
                      onChange={e => setLeaveForm(p => ({ ...p, leave_type: e.target.value }))}
                    >
                      <option value="" className="bg-slate-900">Select Protocol Type...</option>
                      {(leaveTypes as any[]).map((lt: any) => <option key={lt.id} value={lt.id} className="bg-slate-900">{lt.name}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Protocol Activation</p>
                      <Input type="date" value={leaveForm.start_date} onChange={e => setLeaveForm(p => ({ ...p, start_date: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Protocol Termination</p>
                      <Input type="date" value={leaveForm.end_date} onChange={e => setLeaveForm(p => ({ ...p, end_date: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Contextual Justification</p>
                    <textarea 
                      className="w-full rounded-xl border border-blue-900/30 bg-slate-950 px-4 py-3 text-sm font-medium text-blue-400 min-h-[100px] focus:border-blue-500 transition-colors placeholder:text-slate-700" 
                      value={leaveForm.reason} 
                      onChange={e => setLeaveForm(p => ({ ...p, reason: e.target.value }))} 
                      placeholder="Specify mission context..." 
                    />
                  </div>
                </div>
                <div className="flex gap-4 mt-8">
                  <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold uppercase text-xs tracking-widest text-slate-400 hover:bg-white/5" onClick={() => setShowLeave(false)}>Abort</Button>
                  <Button className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase text-xs tracking-[0.2em] shadow-2xl shadow-blue-600/30" disabled={applyLeaveMut.isPending} onClick={() => applyLeaveMut.mutate(leaveForm)}>{applyLeaveMut.isPending ? "Syncing..." : "Authorize Absence"}</Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
