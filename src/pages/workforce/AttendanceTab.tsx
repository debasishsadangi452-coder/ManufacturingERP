import { useState } from "react";
import { motion } from "framer-motion";
import { Check, X, Clock, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { getTodayAttendance, getAttendanceSummary } from "@/lib/api";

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

  const { data: todayRecords = [], isLoading: todayLoading } = useQuery({ queryKey: ["attendance-today"], queryFn: async () => (await getTodayAttendance()).data });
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
      <div className="flex items-center gap-3">
        <h3 className="text-lg font-semibold">Attendance Records</h3>
        <div className="flex gap-2 ml-auto">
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
    </div>
  );
}
