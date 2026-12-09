import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Search, Plus, Filter, Download, UserCheck, UserX, Calendar, GraduationCap, Clock, MoreHorizontal, X, Phone, Mail, Edit2, Shield, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getEmployees, clockIn, clockOut, createEmployee, updateEmployee, deleteEmployee, getDepartments, getShifts } from "@/lib/api";
import { Label } from "@/components/ui/label";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  active: { label: "Active", color: "bg-emerald-500/20 text-emerald-400", icon: UserCheck },
  "on-leave": { label: "On Leave", color: "bg-amber-500/20 text-amber-400", icon: Calendar },
  training: { label: "Training", color: "bg-blue-500/20 text-blue-400", icon: GraduationCap },
  "off-duty": { label: "Off Duty", color: "bg-slate-500/20 text-slate-400", icon: UserX },
  resigned: { label: "Resigned", color: "bg-red-500/20 text-red-400", icon: UserX },
  terminated: { label: "Terminated", color: "bg-red-700/20 text-red-500", icon: UserX },
};

export default function EmployeesTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ first_name: "", last_name: "", username: "", password: "", email: "", phone: "", role: "", department: "", shift: "morning", employment_type: "full-time" });
  const [editForm, setEditForm] = useState<any>({});

  const { data: employees = [], isLoading } = useQuery({ queryKey: ["employees"], queryFn: async () => (await getEmployees()).data });
  const { data: departments = [] } = useQuery({ queryKey: ["departments"], queryFn: async () => (await getDepartments()).data });
  const { data: shifts = [] } = useQuery({ queryKey: ["shifts"], queryFn: async () => (await getShifts()).data });

  const clockInMut = useMutation({ mutationFn: (id: number) => clockIn(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ["employees"] }); toast.success("Clocked In"); } });
  const clockOutMut = useMutation({ mutationFn: (id: number) => clockOut(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ["employees"] }); toast.success("Clocked Out"); } });
  const addMut = useMutation({ mutationFn: (d: any) => createEmployee(d), onSuccess: () => { qc.invalidateQueries({ queryKey: ["employees"] }); qc.invalidateQueries({ queryKey: ["workforce-stats"] }); toast.success("Employee added"); setShowAdd(false); setForm({ first_name: "", last_name: "", username: "", password: "", email: "", phone: "", role: "", department: "", shift: "morning", employment_type: "full-time" }); }, onError: (e: any) => toast.error(e.response?.data?.detail || "Failed to add employee") });
  const updateMut = useMutation({ mutationFn: ({ id, data }: any) => updateEmployee(id, data), onSuccess: () => { qc.invalidateQueries({ queryKey: ["employees"] }); toast.success("Employee updated"); setSelected(null); setIsEditing(false); }, onError: () => toast.error("Update failed") });
  const deleteMut = useMutation({ mutationFn: (id: number) => deleteEmployee(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ["employees"] }); qc.invalidateQueries({ queryKey: ["workforce-stats"] }); toast.success("Employee removed"); setSelected(null); }, onError: () => toast.error("Deletion failed") });

  const filtered = (employees as any[]).filter(e =>
    (e.name || `${e.first_name} ${e.last_name}`).toLowerCase().includes(search.toLowerCase()) ||
    (e.role || "").toLowerCase().includes(search.toLowerCase()) ||
    (e.department_name || e.department || "").toLowerCase().includes(search.toLowerCase())
  );

  const handleExport = () => {
    const rows = [
      ["Employee ID", "Name", "Department", "Role", "Shift", "Status", "Performance", "Safety Score"],
      ...employees.map((e: any) => [
        e.employee_id,
        e.name || `${e.first_name} ${e.last_name}`,
        e.department_name || e.department,
        e.role || e.job_role_name,
        e.shift,
        e.status,
        e.performance,
        e.safety_score
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `personnel_registry_${new Date().toISOString().split('T')[0]}.csv`; a.click();
    toast.success("Personnel Registry Exported", { description: "Strategic asset data has been compiled into CSV." });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Search enterprise registry..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            className="pl-10 h-11 bg-slate-50 dark:bg-slate-950 border-none rounded-xl font-medium text-sm" 
          />
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" className="h-11 px-5 rounded-xl text-slate-600 dark:text-slate-300 font-semibold text-xs uppercase tracking-widest hover:bg-black/5 dark:hover:bg-white/5" onClick={() => toast.info("Advanced filtering active", { description: "Showing all active and tactical units." })}>
            <Filter className="mr-2 h-4 w-4" /> Filter
          </Button>
          <Button variant="ghost" className="h-11 px-5 rounded-xl text-slate-600 dark:text-slate-300 font-semibold text-xs uppercase tracking-widest hover:bg-black/5 dark:hover:bg-white/5" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" /> Export
          </Button>
          {canEdit && (
            <Button 
              className="h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs uppercase tracking-[0.1em] shadow-lg shadow-blue-600/20 transition-all active:scale-95" 
              onClick={() => setShowAdd(true)}
            >
              <Plus className="mr-2 h-4 w-4" /> Add Personnel
            </Button>
          )}
        </div>
      </div>

      <Card variant="glass">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Employee</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Department</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Shift</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Performance</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Safety</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                {isLoading ? (
                  <tr><td colSpan={7} className="text-center py-20 text-slate-400 font-semibold uppercase tracking-widest">Synchronizing Registry...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-20 text-slate-400 font-semibold uppercase tracking-widest">No matching personnel records</td></tr>
                ) : filtered.map((emp: any, i: number) => {
                  const cfg = statusConfig[emp.status] || statusConfig["off-duty"];
                  const StatusIcon = cfg.icon;
                  const name = emp.name || `${emp.first_name} ${emp.last_name}`;
                  return (
                    <motion.tr 
                      key={emp.id} 
                      initial={{ opacity: 0, x: -10 }} 
                      animate={{ opacity: 1, x: 0 }} 
                      transition={{ delay: i * 0.03 }} 
                      className="group cursor-pointer hover:bg-blue-50/30 dark:hover:bg-blue-900/5 transition-colors" 
                      onClick={() => setSelected(emp)}
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-4">
                          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform">
                            {name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                          </div>
                          <div className="space-y-0.5">
                            <p className="font-bold text-sm text-foreground uppercase tracking-tight group-hover:text-blue-600 transition-colors">{name}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{emp.employee_id} • {emp.role || emp.job_role_name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <Badge variant="glass" className="h-6 px-3 text-[10px] font-bold uppercase border-blue-500/10 text-slate-600 dark:text-slate-300">
                          {emp.department_name || emp.department || "—"}
                        </Badge>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{emp.shift}</span>
                      </td>
                      <td className="px-6 py-5">
                        <Badge className={cn("h-6 px-3 text-[10px] font-bold uppercase border-none shadow-sm", cfg.color)}>
                          <StatusIcon className="mr-1.5 h-3 w-3" /> {cfg.label}
                        </Badge>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                            <div className={cn("h-full rounded-full transition-all duration-500", emp.performance >= 90 ? "bg-emerald-500" : emp.performance >= 70 ? "bg-amber-500" : "bg-rose-500")} style={{ width: `${emp.performance}%` }} />
                          </div>
                          <span className={cn("text-[10px] font-bold", emp.performance >= 90 ? "text-emerald-500" : emp.performance >= 70 ? "text-amber-500" : "text-rose-500")}>{emp.performance}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className={cn("h-4 w-4", emp.safety_score >= 90 ? "text-emerald-500" : "text-amber-500")} />
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{emp.safety_score}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          {canEdit && emp.status === "off-duty" && (
                            <Button size="sm" className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] uppercase tracking-widest shadow-lg shadow-emerald-600/20" onClick={() => clockInMut.mutate(emp.id)}>
                              <Clock className="mr-1.5 h-3 w-3" /> IN
                            </Button>
                          )}
                          {canEdit && emp.status === "active" && (
                            <Button size="sm" variant="ghost" className="h-8 rounded-lg text-rose-500 hover:bg-rose-500/10 font-bold text-[9px] uppercase tracking-widest" onClick={() => clockOutMut.mutate(emp.id)}>
                              <Clock className="mr-1.5 h-3 w-3" /> OUT
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-600/5 transition-all" onClick={() => { 
                            setEditForm({ ...emp });
                            setSelected(emp); 
                            setIsEditing(true); 
                          }}>
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Employee Detail Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setSelected(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
              <Card variant="glass" className="p-6">
                <div className="flex items-start justify-between mb-8">
                  <div className="flex items-center gap-5">
                    <div className="h-20 w-20 rounded-[2rem] bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-2xl font-bold text-white shadow-xl shadow-blue-500/30">
                      {(selected.name || `${selected.first_name} ${selected.last_name}`).split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-xl font-bold text-foreground uppercase tracking-tight">{selected.name || `${selected.first_name} ${selected.last_name}`}</h3>
                      <p className="text-xs font-bold text-blue-600 uppercase tracking-widest">{selected.role || selected.job_role_name}</p>
                      <Badge className={cn("h-5 px-2 text-[8px] font-bold uppercase mt-2 shadow-sm border-none", (statusConfig[selected.status] || statusConfig["off-duty"]).color)}>
                        {(statusConfig[selected.status] || statusConfig["off-duty"]).label}
                      </Badge>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setSelected(null)}>
                    <X className="h-5 w-5" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-6 text-sm mb-8">
                  {isEditing ? (
                    <>
                      <div className="col-span-2 space-y-1.5">
                        <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Strategic Job Title</Label>
                        <Input value={editForm.role || ""} onChange={e => setEditForm({ ...editForm, role: e.target.value })} className="h-11 bg-slate-50 dark:bg-slate-950 border-none rounded-xl font-medium" />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block">Department</label>
                        <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editForm.department} onChange={e => setEditForm({ ...editForm, department: e.target.value })}>
                          {(departments as any[]).map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block">Shift</label>
                        <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editForm.shift} onChange={e => setEditForm({ ...editForm, shift: e.target.value })}>
                          <option value="morning">Morning</option>
                          <option value="afternoon">Afternoon</option>
                          <option value="night">Night</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block">Status</label>
                        <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value })}>
                          {Object.keys(statusConfig).map(s => <option key={s} value={s}>{statusConfig[s].label}</option>)}
                        </select>
                      </div>
                    </>
                  ) : (
                    [["Employee ID", selected.employee_id], ["Login Username", selected.username], ["Department", selected.department_name || selected.department], ["Shift", selected.shift], ["Type", selected.employment_type], ["Joined", selected.date_joined], ["Attendance", `${selected.attendance}%`]].map(([k, v]) => (
                      <div key={k}><p className="text-xs text-muted-foreground">{k}</p><p className="font-medium capitalize">{v || "—"}</p></div>
                    ))
                  )}
                </div>
                <div className="space-y-2 mb-4">
                  {[["Performance", selected.performance], ["Safety Score", selected.safety_score]].map(([k, v]) => (
                    <div key={k}><div className="flex justify-between text-xs mb-1"><span className="text-muted-foreground">{k}</span><span>{v}%</span></div><Progress value={v} className="h-1.5" /></div>
                  ))}
                </div>
                <div className="flex gap-2 pt-3 border-t border-border">
                  {isEditing ? (
                    <>
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => setIsEditing(false)}>Cancel</Button>
                      <Button size="sm" className="flex-1" onClick={() => updateMut.mutate({ id: selected.id, data: editForm })}>Save Changes</Button>
                    </>
                  ) : (
                    <>
                      {canEdit && <Button variant="destructive" size="sm" className="flex-1" onClick={() => { if(confirm("Remove employee?")) deleteMut.mutate(selected.id) }}>Remove</Button>}
                      {canEdit && <Button size="sm" className="flex-1" onClick={() => { setEditForm({ ...selected }); setIsEditing(true); }}>Edit Profile</Button>}
                    </>
                  )}
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Employee Modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg mx-4" onClick={e => e.stopPropagation()}>
              <Card variant="glass" className="p-8 border-blue-900/20 bg-slate-900/95 text-white">
                <div className="flex items-center justify-between mb-8">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-bold uppercase tracking-tight text-white">Personnel Onboarding</h3>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Strategic resource allocation and system integration</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-400 hover:bg-white/10" onClick={() => setShowAdd(false)}>
                    <X className="h-6 w-6" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-5">
                  {[["first_name", "First Name"], ["last_name", "Last Name"], ["username", "ID Username"], ["password", "Access Token"], ["email", "Enterprise Email"], ["phone", "Contact Line"], ["role", "Job Title"]].map(([k, label]) => (
                    <div key={k} className={(k === "email" || k === "username" || k === "password") ? "col-span-2 space-y-1.5" : "space-y-1.5"}>
                      <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</Label>
                      <Input 
                        type={k === "password" ? "password" : "text"}
                        value={(form as any)[k]} 
                        onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} 
                        placeholder={label} 
                        className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400 placeholder:text-slate-700"
                      />
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Departmental Hub</Label>
                    <select className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))}>
                      <option value="">Select Domain...</option>
                      {(departments as any[]).map((d: any) => <option key={d.id} value={d.id} className="bg-slate-900">{d.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Assigned Shift</Label>
                    <select className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400" value={form.shift} onChange={e => setForm(p => ({ ...p, shift: e.target.value }))}>
                      <option value="morning">Morning Operations</option>
                      <option value="afternoon">Afternoon Operations</option>
                      <option value="night">Night Operations</option>
                    </select>
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Employment Framework</Label>
                    <select className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400" value={form.employment_type} onChange={e => setForm(p => ({ ...p, employment_type: e.target.value }))}>
                      {[["full-time","Enterprise Full Time"],["part-time","Partial Deployment"],["contract","External Contractor"],["intern","Associate Intern"]].map(([v,l]) => <option key={v} value={v} className="bg-slate-900">{l}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-4 mt-8">
                  <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold uppercase text-xs tracking-widest text-slate-400 hover:bg-white/5" onClick={() => setShowAdd(false)}>Abort</Button>
                  <Button className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase text-xs tracking-[0.2em] shadow-2xl shadow-blue-600/30" disabled={addMut.isPending} onClick={() => addMut.mutate(form)}>{addMut.isPending ? "Syncing..." : "Authorize Personnel"}</Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
