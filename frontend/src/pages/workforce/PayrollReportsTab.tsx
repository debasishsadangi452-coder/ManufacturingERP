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
      {/* Operational Readiness Analytics */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div className="space-y-1">
            <h3 className="text-lg font-bold uppercase tracking-tight text-foreground text-white">Operational Readiness Feed</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Real-time personnel deployment and capacity intelligence</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {(availability as any[]).map((sh: any, idx: number) => (
            <motion.div key={sh.shift} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}>
              <Card variant="glass" className="p-6 relative group overflow-hidden bg-white dark:bg-slate-900/50 border-none shadow-xl hover:ring-2 hover:ring-blue-500/30 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold text-sm text-foreground uppercase tracking-tight group-hover:text-blue-600 transition-colors text-white">{sh.shift} Protocol</h4>
                  <Badge variant="glass" className="h-5 px-2 text-[8px] font-black uppercase text-white">{sh.shift_type}</Badge>
                </div>
                
                <div className="flex items-end justify-between mb-4">
                  <div className="space-y-1">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest text-white">Active Assets</p>
                    <span className="text-4xl font-black text-blue-600 tracking-tighter">{sh.available}</span>
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase mb-2 text-white">/ {sh.capacity} Unit</span>
                </div>

                <div className="space-y-2">
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner">
                    <motion.div 
                      initial={{ width: 0 }} 
                      animate={{ width: `${Math.min((sh.available / Math.max(sh.capacity, 1)) * 100, 100)}%` }} 
                      className={cn("h-full transition-all duration-1000 shadow-[0_0_10px_rgba(37,99,235,0.3)]", sh.shortage > 0 ? "bg-amber-500" : "bg-emerald-500")}
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    {sh.shortage > 0 ? (
                      <p className="text-[9px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-1.5">
                        <AlertTriangle className="h-3 w-3" /> {sh.shortage} Assets Missing
                      </p>
                    ) : (
                      <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1.5">
                        <Check className="h-3 w-3" /> Fully Deployed
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
          {(availability as any[]).length === 0 && (
            <div className="col-span-3 py-16 text-center bg-slate-50/50 dark:bg-slate-950/20 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic opacity-50 text-white">Operational protocols have not been initialized</p>
            </div>
          )}
        </div>
      </div>

      {/* Structural Distribution Analysis */}
      {(deptData as any[]).length > 0 && (
        <Card variant="glass" className="p-8 bg-white dark:bg-slate-900/50 border-none shadow-xl">
          <div className="flex items-center gap-3 mb-10">
            <div className="h-10 w-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
              <BarChart2 className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold uppercase tracking-tight text-foreground text-white">Structural Asset Distribution</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Personnel allocation across tactical divisions</p>
            </div>
          </div>
          
          <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
            {(deptData as any[]).slice(0, 10).map((dept: any, idx: number) => {
              const max = Math.max(...(deptData as any[]).map((d: any) => d.count));
              const pct = max > 0 ? (dept.count / max) * 100 : 0;
              return (
                <motion.div key={dept.department__name} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }} className="space-y-2 group">
                  <div className="flex justify-between items-end">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest group-hover:text-blue-600 transition-colors text-white">{dept.department__name || "Unassigned Unit"}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-black text-foreground text-white">{dept.count} <span className="text-slate-400 font-bold ml-1">TOTAL</span></span>
                      <Badge variant="glass" className="h-5 px-2 text-[8px] font-black text-emerald-500">{dept.active} ACTIVE</Badge>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner">
                    <motion.div 
                      initial={{ width: 0 }} 
                      animate={{ width: `${pct}%` }} 
                      className="h-full bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.3)] transition-all duration-1000"
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Financial Registry Section */}
      <div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm mb-6">
          <div className="space-y-1">
            <h3 className="text-lg font-bold uppercase tracking-tight text-foreground text-white">Compensation Registry</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Authorized payroll disbursements and financial synchronization</p>
          </div>
          
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-inner">
              <select className="h-9 rounded-lg bg-white dark:bg-slate-900 px-3 text-[10px] font-black uppercase tracking-widest text-blue-600 border border-blue-100/50 dark:border-blue-900/30" value={month} onChange={e => setMonth(+e.target.value)}>
                {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1} className="bg-slate-900">{new Date(2000, i).toLocaleString("default", { month: "long" })}</option>)}
              </select>
              <select className="h-9 rounded-lg bg-white dark:bg-slate-900 px-3 text-[10px] font-black uppercase tracking-widest text-blue-600 border border-blue-100/50 dark:border-blue-900/30" value={year} onChange={e => setYear(+e.target.value)}>
                {[2024, 2025, 2026].map(y => <option key={y} value={y} className="bg-slate-900">{y}</option>)}
              </select>
            </div>
            
            {canEdit && (
              <div className="flex items-center gap-3">
                <Button 
                  className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-blue-600/20" 
                  onClick={() => generateMut.mutate()} 
                  disabled={generateMut.isPending}
                >
                  <TrendingUp className="mr-2 h-3.5 w-3.5" /> {generateMut.isPending ? "Calculating..." : "Execute Payroll"}
                </Button>
                <Button 
                  variant="outline" 
                  className="h-10 px-5 rounded-xl border-blue-200 dark:border-blue-900/30 text-blue-600 dark:text-blue-400 font-bold text-[10px] uppercase tracking-widest hover:bg-blue-50 dark:hover:bg-blue-900/10" 
                  onClick={handleExport}
                >
                  <Download className="mr-2 h-3.5 w-3.5" /> Export Intelligence
                </Button>
              </div>
            )}
          </div>
        </div>

        <Card variant="glass" className="overflow-hidden border-none shadow-none bg-white dark:bg-slate-900/50">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-white">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-950/50 border-b border-blue-50 dark:border-blue-900/10">
                  <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Personnel Identifier</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Structural Unit</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Duration</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Variable Comp</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Absence Sync</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Net Disbursement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                {isLoading ? (
                  <tr><td colSpan={6} className="text-center py-24 text-slate-400 font-bold uppercase tracking-widest animate-pulse">Synchronizing Financial Data...</td></tr>
                ) : (payrollList as any[]).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-24 px-8">
                      <div className="max-w-md mx-auto space-y-4">
                        <TrendingUp className="h-12 w-12 text-slate-300 mx-auto opacity-50" />
                        <p className="text-sm font-bold text-slate-500 uppercase tracking-widest leading-relaxed">
                          Registry empty for protocol window {month}/{year}. 
                          <span className="block mt-2 font-medium text-xs opacity-60">
                            {canEdit ? "Initiate 'Execute Payroll' to synchronize attendance data with financial protocols." : "Authorized command center intervention required for initialization."}
                          </span>
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (payrollList as any[]).map((p: any, idx: number) => (
                  <motion.tr key={p.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.03 }} className="group hover:bg-blue-50/30 dark:hover:bg-blue-900/5 transition-colors">
                    <td className="px-8 py-5">
                      <p className="font-bold text-sm text-foreground uppercase tracking-tight group-hover:text-blue-600 transition-colors text-white">{p.employee_name}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] mt-0.5 text-white opacity-60">{p.employee_id_display}</p>
                    </td>
                    <td className="px-8 py-5">
                      <Badge variant="glass" className="h-6 px-3 text-[9px] font-black uppercase text-slate-500 dark:text-slate-400">{p.department_name || "UNASSIGNED"}</Badge>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-foreground text-white">{p.total_working_hours}H</span>
                        {p.total_overtime_hours > 0 && (
                          <Badge className="bg-amber-500/10 text-amber-500 text-[8px] font-black uppercase h-5 border-none">+{p.total_overtime_hours}H OVERTIME</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-5 text-right">
                      {p.overtime_pay > 0 ? (
                        <span className="text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-tighter">${parseFloat(p.overtime_pay).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 uppercase opacity-40">N/A</span>
                      )}
                    </td>
                    <td className="px-8 py-5 text-center">
                      {p.total_leaves > 0 ? (
                        <Badge className="bg-purple-500/10 text-purple-500 text-[8px] font-black uppercase h-5 border-none">{p.total_leaves} DAYS</Badge>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 uppercase opacity-40">0</span>
                      )}
                    </td>
                    <td className="px-8 py-5 text-right">
                      <span className="text-sm font-black text-blue-600 dark:text-blue-400 tracking-tighter">${parseFloat(p.net_pay).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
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
