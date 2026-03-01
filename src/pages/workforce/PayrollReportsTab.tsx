import { useState } from "react";
import { Download, BarChart2, TrendingUp, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getPayrollRecords, generatePayroll, exportPayroll, getWorkforceAvailability, getEmployeesByDept } from "@/lib/api";

export default function PayrollReportsTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());

  const { data: payrollList = [], isLoading } = useQuery({ queryKey: ["payroll", month, year], queryFn: async () => (await getPayrollRecords({ month, year })).data });
  const { data: deptData = [] } = useQuery({ queryKey: ["employees-by-dept"], queryFn: async () => (await getEmployeesByDept()).data });
  const { data: availability = [] } = useQuery({ queryKey: ["workforce-availability"], queryFn: async () => (await getWorkforceAvailability()).data });

  const generateMut = useMutation({
    mutationFn: () => generatePayroll(month, year),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["payroll"] }); toast.success(`Payroll generated for ${month}/${year}`); }
  });

  const handleExport = async () => {
    try {
      const res = await exportPayroll(month, year);
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = `payroll-${year}-${month}.json`; a.click();
      toast.success("Payroll exported");
    } catch { toast.error("Export failed"); }
  };

  return (
    <div className="space-y-6">
      {/* Workforce Availability */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Real-Time Workforce Availability</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {(availability as any[]).map((sh: any) => (
            <Card key={sh.shift} variant="glass" className="p-5">
              <h4 className="font-semibold capitalize">{sh.shift}</h4>
              <p className="text-xs text-muted-foreground mb-3">{sh.shift_type} shift</p>
              <div className="flex items-end justify-between mb-2">
                <span className="text-3xl font-bold text-foreground">{sh.available}</span>
                <span className="text-sm text-muted-foreground">/ {sh.capacity}</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 mb-2">
                <div className={`h-2 rounded-full transition-all ${sh.shortage > 0 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${Math.min((sh.available / Math.max(sh.capacity, 1)) * 100, 100)}%` }} />
              </div>
              {sh.shortage > 0 ? (
                <p className="text-xs text-amber-400">⚠ {sh.shortage} short</p>
              ) : (
                <p className="text-xs text-emerald-400">✓ Fully staffed</p>
              )}
            </Card>
          ))}
          {(availability as any[]).length === 0 && (
            <p className="text-muted-foreground col-span-3 text-center py-8">No shift data available. Create shifts first.</p>
          )}
        </div>
      </div>

      {/* Department Breakdown */}
      {(deptData as any[]).length > 0 && (
        <Card variant="glass" className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Employees by Department</h3>
          </div>
          <div className="space-y-3">
            {(deptData as any[]).slice(0, 8).map((dept: any) => {
              const max = Math.max(...(deptData as any[]).map((d: any) => d.count));
              const pct = max > 0 ? (dept.count / max) * 100 : 0;
              return (
                <div key={dept.department__name} className="flex items-center gap-3">
                  <span className="text-sm w-36 shrink-0 truncate">{dept.department__name || "Unassigned"}</span>
                  <div className="flex-1 bg-muted rounded-full h-2">
                    <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-sm font-medium w-12 text-right">{dept.count} <span className="text-muted-foreground text-xs">({dept.active} active)</span></span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Payroll */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-lg font-semibold">Payroll Inputs</h3>
          <div className="flex flex-wrap gap-2 items-center">
            <select className="rounded-md border border-input bg-background px-3 py-1.5 text-sm" value={month} onChange={e => setMonth(+e.target.value)}>
              {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{new Date(2000, i).toLocaleString("default", { month: "long" })}</option>)}
            </select>
            <select className="rounded-md border border-input bg-background px-3 py-1.5 text-sm" value={year} onChange={e => setYear(+e.target.value)}>
              {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            {canEdit && (
              <>
                <Button size="sm" onClick={() => generateMut.mutate()} disabled={generateMut.isPending}><TrendingUp className="mr-2 h-4 w-4" />{generateMut.isPending ? "Generating..." : "Generate"}</Button>
                <Button size="sm" variant="outline" onClick={handleExport}><Download className="mr-2 h-4 w-4" />Export</Button>
              </>
            )}
          </div>
        </div>

        <Card variant="glass">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th><th>Department</th><th>Working Hrs</th>
                  <th>Overtime Hrs</th><th>Overtime Pay</th><th>Leaves</th><th>Net Pay</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
                ) : (payrollList as any[]).length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">
                    No payroll records for {month}/{year}. {canEdit ? "Click 'Generate' to create from attendance data." : "Contact HR to generate payroll."}
                  </td></tr>
                ) : (payrollList as any[]).map((p: any) => (
                  <tr key={p.id}>
                    <td>
                      <p className="font-medium">{p.employee_name}</p>
                      <p className="text-xs text-muted-foreground">{p.employee_id_display}</p>
                    </td>
                    <td>{p.department_name || "—"}</td>
                    <td className="font-medium">{p.total_working_hours}h</td>
                    <td className={p.total_overtime_hours > 0 ? "text-amber-400 font-medium" : ""}>{p.total_overtime_hours > 0 ? `+${p.total_overtime_hours}h` : "—"}</td>
                    <td>{p.overtime_pay > 0 ? `$${parseFloat(p.overtime_pay).toFixed(2)}` : "—"}</td>
                    <td>{p.total_leaves > 0 ? <Badge className="bg-purple-500/20 text-purple-400">{p.total_leaves}d</Badge> : "—"}</td>
                    <td className="font-semibold">{p.net_pay > 0 ? `$${parseFloat(p.net_pay).toFixed(2)}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
