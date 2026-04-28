import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Clock, AlertTriangle, Edit2, Plus, BarChart2, Users, Activity, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { getTodayAttendance, getAttendanceSummary, getEmployees, createAttendance, correctAttendance } from "@/lib/api";

const statusColors: Record<string, string> = {
  present: "bg-emerald-500/20 text-emerald-400",
  absent: "bg-red-500/20 text-red-400",
  late: "bg-amber-500/20 text-amber-400",
  "half-day": "bg-blue-500/20 text-blue-400",
  "on-leave": "bg-purple-500/20 text-purple-400",
};

export default function AttendanceTab({ canEdit }: { canEdit: boolean }) {
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());

  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ employee: "", date: new Date().toISOString().split("T")[0], check_in: "", status: "present" });

  const { data: todayRecords = [], isLoading: todayLoading, refetch } = useQuery({ queryKey: ["attendance-today"], queryFn: async () => (await getTodayAttendance()).data });
  const { data: employees = [] } = useQuery({ queryKey: ["employees"], queryFn: async () => (await getEmployees()).data });
  const { data: summary = {} } = useQuery({ queryKey: ["attendance-summary", month, year], queryFn: async () => (await getAttendanceSummary(month, year)).data }) as any;

  const summaryData = summary as any;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Present Assets", value: summaryData.present, color: "text-emerald-500", icon: Check, bg: "bg-emerald-500/10" },
          { label: "Deployment Gaps", value: summaryData.absent, color: "text-rose-500", icon: X, bg: "bg-rose-500/10" },
          { label: "Latency Index", value: summaryData.late, color: "text-amber-500", icon: AlertTriangle, bg: "bg-amber-500/10" },
          { label: "Resource Utilization", value: summaryData.avg_working_hours ? `${summaryData.avg_working_hours}h` : "—", color: "text-blue-500", icon: Clock, bg: "bg-blue-500/10" },
        ].map((s, idx) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}>
            <Card variant="glass" className="p-6 relative group overflow-hidden hover:border-blue-500/50 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{s.label}</p>
                  <h3 className={cn("text-3xl font-bold tracking-tighter", s.color)}>{s.value ?? "0"}</h3>
                </div>
                <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:rotate-12", s.bg, s.color)}>
                  <s.icon className="h-6 w-6" />
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Month Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
        <div className="space-y-1">
          <h3 className="text-xl font-bold uppercase tracking-tight text-foreground">Biometric Registry</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Real-time attendance telemetry and compliance logs</p>
        </div>
        <div className="flex items-center gap-3">
          <select className="h-10 rounded-xl border border-blue-100 dark:border-blue-900/30 bg-slate-50 dark:bg-slate-950 px-4 text-xs font-bold uppercase text-slate-600 dark:text-slate-300" value={month} onChange={e => setMonth(+e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{new Date(2000, i).toLocaleString("default", { month: "long" })}</option>)}
          </select>
          <select className="h-10 rounded-xl border border-blue-100 dark:border-blue-900/30 bg-slate-50 dark:bg-slate-950 px-4 text-xs font-bold uppercase text-slate-600 dark:text-slate-300" value={year} onChange={e => setYear(+e.target.value)}>
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          {canEdit && (
            <Button 
              className="h-10 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-widest shadow-lg shadow-blue-600/20" 
              onClick={() => setShowAdd(true)}
            >
              <Plus className="mr-2 h-4 w-4" /> Manual Entry
            </Button>
          )}
        </div>
      </div>

      {/* Today's Attendance Table */}
      <Card variant="glass" className="overflow-hidden border-none shadow-none bg-white dark:bg-slate-900/50">
        <div className="px-8 py-5 border-b border-blue-50 dark:border-blue-900/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-blue-600/10 flex items-center justify-center text-blue-600">
              <Clock className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold uppercase tracking-tight text-foreground">Operational Check-in Status</h4>
          </div>
          <Badge variant="glass" className="h-6 px-3 text-[10px] font-bold uppercase text-blue-600 border-blue-500/20">{new Date().toLocaleDateString()}</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Employee</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Department</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Check In</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Check Out</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Hours</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Overtime</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
              {todayLoading ? (
                <tr><td colSpan={8} className="text-center py-20 text-slate-400 font-bold uppercase tracking-widest">Accessing Logs...</td></tr>
              ) : (todayRecords as any[]).length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-20">
                    <div className="space-y-3 opacity-20">
                      <Clock className="h-12 w-12 mx-auto" />
                      <p className="text-sm font-bold uppercase tracking-widest">No active logs for today</p>
                    </div>
                  </td>
                </tr>
              ) : (todayRecords as any[]).map((r: any, i: number) => (
                <motion.tr key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="group hover:bg-blue-50/30 dark:hover:bg-blue-900/5 transition-colors">
                  <td className="px-8 py-5">
                    <div className="space-y-0.5">
                      <p className="font-bold text-sm text-foreground uppercase tracking-tight">{r.employee_name}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{r.employee_id_display}</p>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <Badge variant="glass" className="h-5 px-2 text-[9px] font-bold uppercase text-slate-500">{r.department_name || "General Ops"}</Badge>
                  </td>
                  <td className="px-8 py-5 text-xs font-bold text-foreground">
                    {r.check_in ? new Date(r.check_in).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-8 py-5 text-xs font-bold text-foreground">
                    {r.check_out ? new Date(r.check_out).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-8 py-5">
                    {r.working_hours > 0 ? (
                      <span className="text-xs text-emerald-500 font-bold tracking-tight">{r.working_hours}H</span>
                    ) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-8 py-5">
                    {r.overtime_hours > 0 ? (
                      <span className="text-xs text-amber-500 font-bold tracking-tight">+{r.overtime_hours}H</span>
                    ) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-8 py-5">
                    <Badge className={cn("h-6 px-3 text-[10px] font-bold uppercase border-none", statusColors[r.status] || statusColors.present)}>
                      {r.status}
                    </Badge>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {canEdit && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-600/5 transition-all" onClick={() => {
                          const time = r.check_in ? new Date(r.check_in).toISOString().slice(0, 16) : "";
                          const newTime = prompt("Update Check-in Time (YYYY-MM-DDTHH:MM):", time);
                          if (newTime) {
                            import("@/lib/api").then(api => {
                              api.correctAttendance(r.id, { check_in: newTime }).then(() => {
                                toast.success("Attendance corrected");
                                refetch(); 
                              }).catch(() => toast.error("Update failed"));
                            });
                          }
                        }}>
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Monthly Telemetry Summary */}
      {summaryData.total_records > 0 && (
        <Card variant="glass" className="p-8 border-none bg-blue-600/5">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-8 w-8 rounded-lg bg-blue-600/10 flex items-center justify-center text-blue-600">
              <BarChart2 className="h-4 w-4" />
            </div>
            <h4 className="text-sm font-bold uppercase tracking-tight text-foreground">Strategic Monthly Intelligence ({month}/{year})</h4>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Deployment Log Total", value: summaryData.total_records, icon: Users },
              { label: "Mean Asset Utilization", value: `${summaryData.avg_working_hours}H`, icon: Activity },
              { label: "Cumulative Overtime", value: `${summaryData.total_overtime_hours}H`, icon: Zap },
            ].map((item, idx) => (
              <div key={item.label} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-blue-50 dark:border-blue-900/10 shadow-sm group hover:border-blue-500/30 transition-all">
                <div className="flex justify-between items-start mb-2">
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.label}</p>
                   <item.icon className="h-3.5 w-3.5 text-blue-500 opacity-50 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-2xl font-bold tracking-tighter text-foreground">{item.value}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
      {/* Manual Entry Modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg mx-4" onClick={e => e.stopPropagation()}>
              <Card variant="glass" className="p-8 border-blue-900/20 bg-slate-900/95 text-white">
                <div className="flex items-center justify-between mb-8">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-bold uppercase tracking-tight text-white">Attendance Override</h3>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Manual biometric log and resource deployment entry</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-400 hover:bg-white/10" onClick={() => setShowAdd(false)}>
                    <X className="h-6 w-6" />
                  </Button>
                </div>
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Target Personnel</p>
                    <select className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400" value={addForm.employee} onChange={e => setAddForm(p => ({ ...p, employee: e.target.value }))}>
                      <option value="">Select Resource...</option>
                      {(employees as any[]).map(emp => <option key={emp.id} value={emp.id} className="bg-slate-900">{emp.name || `${emp.first_name} ${emp.last_name}`}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Operational Date</p>
                      <Input type="date" value={addForm.date} onChange={e => setAddForm(p => ({ ...p, date: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Check-in Timestamp</p>
                      <Input type="datetime-local" value={addForm.check_in} onChange={e => setAddForm(p => ({ ...p, check_in: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Strategic Status Override</p>
                    <select className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400" value={addForm.status} onChange={e => setAddForm(p => ({ ...p, status: e.target.value }))}>
                      {Object.keys(statusColors).map(s => <option key={s} value={s} className="bg-slate-900 uppercase">{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-4 mt-8">
                  <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold uppercase text-xs tracking-widest text-slate-400 hover:bg-white/5" onClick={() => setShowAdd(false)}>Abort</Button>
                  <Button className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase text-xs tracking-[0.2em] shadow-2xl shadow-blue-600/30" onClick={async () => {
                    try {
                      await createAttendance(addForm);
                      toast.success("Attendance record created");
                      setShowAdd(false);
                      refetch();
                    } catch (e: any) {
                      toast.error(e.response?.data?.detail || "Failed to create record");
                    }
                  }}>Sync Record</Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
