import { useState } from "react";
import { motion } from "framer-motion";
import { Download, BarChart2, TrendingUp, Users, AlertTriangle, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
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
      {/* Operational Readiness */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div className="space-y-1">
            <h3 className="text-lg font-bold uppercase tracking-tight text-slate-900 dark:text-white">Operational Readiness Feed</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Real-time personnel deployment and capacity intelligence</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {(availability as any[]).map((sh: any, idx: number) => (
            <motion.div key={sh.shift} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}>
              <Card variant="glass" className="p-6 relative group overflow-hidden border border-blue-50 dark:border-blue-900/20 shadow-sm hover:border-blue-300 dark:hover:border-blue-700 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-white uppercase tracking-tight">{sh.shift} Shift</h4>
                  <Badge variant="outline" className="h-5 px-2 text-[8px] font-bold uppercase text-slate-500">{sh.shift_type || sh.shift}</Badge>
                </div>

                <div className="flex items-end justify-between mb-4">
                  <div className="space-y-1">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Active Staff</p>
                    <span className="text-4xl font-black text-blue-600 tracking-tighter">{sh.available}</span>
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase mb-2">/ {sh.capacity} capacity</span>
                </div>

                <div className="space-y-2">
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((sh.available / Math.max(sh.capacity, 1)) * 100, 100)}%` }}
                      className={cn("h-full transition-all duration-1000", sh.shortage > 0 ? "bg-amber-500" : "bg-emerald-500")}
                    />
                  </div>
                  {sh.shortage > 0 ? (
                    <p className="text-[9px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
                      <AlertTriangle className="h-3 w-3" /> {sh.shortage} short
                    </p>
                  ) : (
                    <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1.5">
                      <Check className="h-3 w-3" /> Fully staffed
                    </p>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
          {(availability as any[]).length === 0 && (
            <div className="col-span-3 py-16 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No shift data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Department Distribution */}
      {(deptData as any[]).length > 0 && (
        <Card variant="glass" className="p-8 border border-blue-50 dark:border-blue-900/20 shadow-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
              <BarChart2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-white">Staff by Department</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Personnel allocation across divisions</p>
            </div>
          </div>

          <div className="grid gap-x-12 gap-y-5 md:grid-cols-2">
            {(deptData as any[]).slice(0, 10).map((dept: any, idx: number) => {
              const max = Math.max(...(deptData as any[]).map((d: any) => d.count));
              const pct = max > 0 ? (dept.count / max) * 100 : 0;
              return (
                <motion.div key={dept.department__name} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }} className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest">{dept.department__name || "Unassigned"}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-800 dark:text-white">{dept.count} <span className="text-slate-400 font-semibold text-[9px]">total</span></span>
                      <Badge variant="outline" className="h-5 px-2 text-[8px] font-bold text-emerald-600 border-emerald-200">{dept.active} active</Badge>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      className="h-full bg-blue-600 transition-all duration-1000"
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Payroll Table */}
      <div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 shadow-sm mb-6">
          <div>
            <h3 className="text-base font-bold uppercase tracking-tight text-slate-900 dark:text-white">Payroll Register</h3>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mt-0.5">Payroll disbursements and compensation details</p>
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            <select
              className="h-10 rounded-xl bg-white dark:bg-slate-900 px-4 text-xs font-bold uppercase text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              value={month}
              onChange={e => setMonth(+e.target.value)}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{new Date(2000, i).toLocaleString("default", { month: "long" })}</option>
              ))}
            </select>
            <select
              className="h-10 rounded-xl bg-white dark:bg-slate-900 px-4 text-xs font-bold uppercase text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              value={year}
              onChange={e => setYear(+e.target.value)}
            >
              {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>

            {canEdit && (
              <>
                <Button
                  className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] uppercase tracking-widest"
                  onClick={() => generateMut.mutate()}
                  disabled={generateMut.isPending}
                >
                  <TrendingUp className="mr-2 h-3.5 w-3.5" />
                  {generateMut.isPending ? "Generating..." : "Execute Payroll"}
                </Button>
                <Button
                  variant="outline"
                  className="h-10 px-5 rounded-xl border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[10px] uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-800"
                  onClick={handleExport}
                >
                  <Download className="mr-2 h-3.5 w-3.5" /> Export
                </Button>
              </>
            )}
          </div>
        </div>

        <Card variant="glass" className="overflow-hidden border border-blue-50 dark:border-blue-900/20 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Employee</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Department</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Working Hours</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Overtime Pay</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Leave Days</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Net Pay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                {isLoading ? (
                  <tr><td colSpan={6} className="text-center py-20 text-slate-400 text-sm font-medium animate-pulse">Loading payroll data...</td></tr>
                ) : (payrollList as any[]).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-20 px-8">
                      <TrendingUp className="h-10 w-10 text-slate-300 mx-auto mb-4" />
                      <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest">No payroll data for {new Date(year, month - 1).toLocaleString("default", { month: "long" })} {year}</p>
                      {canEdit && <p className="text-xs text-slate-400 mt-2">Click "Execute Payroll" to generate records</p>}
                    </td>
                  </tr>
                ) : (payrollList as any[]).map((p: any, idx: number) => (
                  <motion.tr key={p.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.03 }} className="hover:bg-blue-50/30 dark:hover:bg-blue-900/5 transition-colors group">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">{p.employee_name}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{p.employee_id_display}</p>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className="text-[9px] font-bold uppercase text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700">{p.department_name || "Unassigned"}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-800 dark:text-white">{p.total_working_hours}h</span>
                        {p.total_overtime_hours > 0 && (
                          <Badge className="bg-amber-100 text-amber-700 text-[8px] font-bold border-none">+{p.total_overtime_hours}h OT</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {p.overtime_pay > 0 ? (
                        <span className="text-sm font-bold text-amber-600">${parseFloat(p.overtime_pay).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {p.total_leaves > 0 ? (
                        <Badge className="bg-purple-100 text-purple-700 text-[9px] font-bold border-none">{p.total_leaves} days</Badge>
                      ) : (
                        <span className="text-xs text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="text-sm font-black text-blue-600 dark:text-blue-400">${parseFloat(p.net_pay).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
