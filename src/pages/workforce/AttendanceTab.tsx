import { useState } from "react";
import { motion } from "framer-motion";
import { Check, X, Clock, AlertTriangle, Edit2, Plus } from "lucide-react";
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Present", value: summaryData.present, color: "text-emerald-400", bg: "bg-emerald-500/10" },
          { label: "Absent", value: summaryData.absent, color: "text-red-400", bg: "bg-red-500/10" },
          { label: "Late", value: summaryData.late, color: "text-amber-400", bg: "bg-amber-500/10" },
          { label: "Avg Hours/Day", value: summaryData.avg_working_hours ? `${summaryData.avg_working_hours}h` : "—", color: "text-blue-400", bg: "bg-blue-500/10" },
        ].map(s => (
          <Card key={s.label} variant="glass" className="p-4">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className={cn("text-3xl font-bold mt-1", s.color)}>{s.value ?? "—"}</p>
          </Card>
        ))}
      </div>

      {/* Month Selector */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Attendance Records</h3>
        <div className="flex items-center gap-2">
          {canEdit && <Button size="sm" onClick={() => setShowAdd(true)}><Plus className="mr-2 h-4 w-4" />Manual Entry</Button>}
          <select className="rounded-md border border-input bg-background px-3 py-1.5 text-sm" value={month} onChange={e => setMonth(+e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{new Date(2000, i).toLocaleString("default", { month: "long" })}</option>)}
          </select>
          <select className="rounded-md border border-input bg-background px-3 py-1.5 text-sm" value={year} onChange={e => setYear(+e.target.value)}>
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Today's Attendance Table */}
      <Card variant="glass">
        <div className="px-5 py-3 border-b border-border flex items-center justify-between">
          <h4 className="font-medium">Today's Check-in Status</h4>
          <Badge variant="glass">{new Date().toLocaleDateString()}</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th><th>Department</th><th>Check In</th><th>Check Out</th>
                <th>Hours</th><th>Overtime</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {todayLoading ? (
                <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
              ) : (todayRecords as any[]).length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">No attendance records for today</td></tr>
              ) : (todayRecords as any[]).map((r: any, i: number) => (
                <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}>
                  <td>
                    <div>
                      <p className="font-medium">{r.employee_name}</p>
                      <p className="text-xs text-muted-foreground">{r.employee_id_display}</p>
                    </div>
                  </td>
                  <td>{r.department_name || "—"}</td>
                  <td className="text-sm">{r.check_in ? new Date(r.check_in).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : <span className="text-muted-foreground">—</span>}</td>
                  <td className="text-sm">{r.check_out ? new Date(r.check_out).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : <span className="text-muted-foreground">—</span>}</td>
                  <td>
                    {r.working_hours > 0 ? (
                      <span className="text-sm text-emerald-400 font-medium">{r.working_hours}h</span>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td>
                    {r.overtime_hours > 0 ? (
                      <span className="text-sm text-amber-400 font-medium">+{r.overtime_hours}h</span>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td><Badge className={statusColors[r.status] || statusColors.present}>{r.status}</Badge></td>
                  {canEdit && (
                    <td className="text-right">
                       <Button variant="ghost" size="icon-sm" onClick={() => {
                         const time = r.check_in ? new Date(r.check_in).toISOString().slice(0, 16) : "";
                         const newTime = prompt("Update Check-in Time (YYYY-MM-DDTHH:MM):", time);
                         if (newTime) {
                           import("@/lib/api").then(api => {
                             api.correctAttendance(r.id, { check_in: newTime }).then(() => {
                               toast.success("Attendance corrected");
                               window.location.reload(); 
                             }).catch(() => toast.error("Update failed"));
                           });
                         }
                       }}><Edit2 className="h-4 w-4" /></Button>
                    </td>
                  )}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Monthly Summary */}
      {summaryData.total_records > 0 && (
        <Card variant="glass" className="p-5">
          <h4 className="font-semibold mb-4">Monthly Summary ({month}/{year})</h4>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Total Records", value: summaryData.total_records },
              { label: "Avg Working Hours", value: `${summaryData.avg_working_hours}h` },
              { label: "Total Overtime", value: `${summaryData.total_overtime_hours}h` },
            ].map(item => (
              <div key={item.label} className="bg-muted/30 rounded-xl p-4">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-2xl font-bold mt-1">{item.value}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
      {/* Manual Entry Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
          <div className="w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <Card variant="glass" className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg">Manual Attendance Entry</h3>
                <Button variant="ghost" size="icon-sm" onClick={() => setShowAdd(false)}><X className="h-4 w-4" /></Button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Employee</label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={addForm.employee} onChange={e => setAddForm(p => ({ ...p, employee: e.target.value }))}>
                    <option value="">Select employee...</option>
                    {(employees as any[]).map(emp => <option key={emp.id} value={emp.id}>{emp.name || `${emp.first_name} ${emp.last_name}`}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Date</label>
                  <Input type="date" value={addForm.date} onChange={e => setAddForm(p => ({ ...p, date: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Check-in Time (Full Timestamp)</label>
                  <Input type="datetime-local" value={addForm.check_in} onChange={e => setAddForm(p => ({ ...p, check_in: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Status Override</label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={addForm.status} onChange={e => setAddForm(p => ({ ...p, status: e.target.value }))}>
                    {Object.keys(statusColors).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
                <Button className="flex-1" onClick={async () => {
                  try {
                    await createAttendance(addForm);
                    toast.success("Attendance record created");
                    setShowAdd(false);
                    refetch();
                  } catch (e: any) {
                    toast.error(e.response?.data?.detail || "Failed to create record");
                  }
                }}>Save Entry</Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
