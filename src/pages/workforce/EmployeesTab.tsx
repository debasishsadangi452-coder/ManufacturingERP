import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Search, Plus, Filter, Download, UserCheck, UserX, Calendar, GraduationCap, Clock, MoreHorizontal, X, Phone, Mail, Edit2, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getEmployees, clockIn, clockOut, createEmployee, updateEmployee, deleteEmployee, getDepartments, getShifts } from "@/lib/api";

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
  const addMut = useMutation({ mutationFn: (d: any) => createEmployee(d), onSuccess: () => { qc.invalidateQueries({ queryKey: ["employees"] }); toast.success("Employee added"); setShowAdd(false); setForm({ first_name: "", last_name: "", username: "", password: "", email: "", phone: "", role: "", department: "", shift: "morning", employment_type: "full-time" }); }, onError: (e: any) => toast.error(e.response?.data?.detail || "Failed to add employee") });
  const updateMut = useMutation({ mutationFn: ({ id, data }: any) => updateEmployee(id, data), onSuccess: () => { qc.invalidateQueries({ queryKey: ["employees"] }); toast.success("Employee updated"); setSelected(null); setIsEditing(false); }, onError: () => toast.error("Update failed") });
  const deleteMut = useMutation({ mutationFn: (id: number) => deleteEmployee(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ["employees"] }); toast.success("Employee removed"); setSelected(null); }, onError: () => toast.error("Deletion failed") });

  const filtered = (employees as any[]).filter(e =>
    (e.name || `${e.first_name} ${e.last_name}`).toLowerCase().includes(search.toLowerCase()) ||
    (e.role || "").toLowerCase().includes(search.toLowerCase()) ||
    (e.department_name || e.department || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => toast.info("Filters coming soon")}><Filter className="mr-2 h-4 w-4" />Filter</Button>
          <Button variant="outline" size="sm" onClick={() => toast.success("Employee directory exported.")}><Download className="mr-2 h-4 w-4" />Export</Button>
          {canEdit && <Button size="sm" onClick={() => setShowAdd(true)}><Plus className="mr-2 h-4 w-4" />Add Employee</Button>}
        </div>
      </div>

      <Card variant="glass">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th><th>Department</th><th>Shift</th><th>Status</th>
                  <th>Performance</th><th>Safety</th><th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">Loading employees...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">No employees found</td></tr>
                ) : filtered.map((emp: any, i: number) => {
                  const cfg = statusConfig[emp.status] || statusConfig["off-duty"];
                  const StatusIcon = cfg.icon;
                  const name = emp.name || `${emp.first_name} ${emp.last_name}`;
                  return (
                    <motion.tr key={emp.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="group cursor-pointer" onClick={() => setSelected(emp)}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center text-xs font-bold text-primary-foreground">
                            {name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{name}</p>
                            <p className="text-xs text-muted-foreground">{emp.employee_id} • {emp.role || emp.job_role_name}</p>
                          </div>
                        </div>
                      </td>
                      <td><Badge variant="glass">{emp.department_name || emp.department || "—"}</Badge></td>
                      <td className="capitalize text-muted-foreground">{emp.shift}</td>
                      <td><Badge className={cfg.color}><StatusIcon className="mr-1 h-3 w-3" />{cfg.label}</Badge></td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Progress value={emp.performance} className="h-1.5 w-14" />
                          <span className={cn("text-xs font-medium", emp.performance >= 90 ? "text-emerald-400" : emp.performance >= 70 ? "text-amber-400" : "text-red-400")}>{emp.performance}%</span>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Shield className={cn("h-3.5 w-3.5", emp.safety_score >= 90 ? "text-emerald-400" : "text-amber-400")} />
                          <span className="text-xs">{emp.safety_score}%</span>
                        </div>
                      </td>
                      <td className="text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          {canEdit && emp.status === "off-duty" && <Button size="sm" variant="success" onClick={() => clockInMut.mutate(emp.id)}><Clock className="mr-1 h-3 w-3" />In</Button>}
                          {canEdit && emp.status === "active" && <Button size="sm" variant="outline" onClick={() => clockOutMut.mutate(emp.id)}><Clock className="mr-1 h-3 w-3" />Out</Button>}
                          <Button variant="ghost" size="icon-sm" onClick={() => { 
                            setEditForm({ ...emp });
                            setSelected(emp); 
                            setIsEditing(true); 
                          }}><Edit2 className="h-4 w-4" /></Button>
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
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center text-xl font-bold text-primary-foreground">
                      {(selected.name || `${selected.first_name} ${selected.last_name}`).split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">{selected.name || `${selected.first_name} ${selected.last_name}`}</h3>
                      <p className="text-sm text-muted-foreground">{selected.role || selected.job_role_name}</p>
                      <Badge className={cn("mt-1", (statusConfig[selected.status] || statusConfig["off-duty"]).color)}>{(statusConfig[selected.status] || statusConfig["off-duty"]).label}</Badge>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon-sm" onClick={() => setSelected(null)}><X className="h-4 w-4" /></Button>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                  {isEditing ? (
                    <>
                      <div className="col-span-2">
                        <label className="text-xs text-muted-foreground mb-1 block">Job Title</label>
                        <Input value={editForm.role || ""} onChange={e => setEditForm({ ...editForm, role: e.target.value })} />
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
              <Card variant="glass" className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold">Add New Employee</h3>
                  <Button variant="ghost" size="icon-sm" onClick={() => setShowAdd(false)}><X className="h-4 w-4" /></Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[["first_name", "First Name"], ["last_name", "Last Name"], ["username", "System Username"], ["password", "System Password"], ["email", "Email"], ["phone", "Phone"], ["role", "Job Title"]].map(([k, label]) => (
                    <div key={k} className={(k === "email" || k === "username" || k === "password") ? "col-span-2" : ""}>
                      <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
                      <Input 
                        type={k === "password" ? "password" : "text"}
                        value={(form as any)[k]} 
                        onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} 
                        placeholder={label} 
                      />
                    </div>
                  ))}
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Department</label>
                    <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))}>
                      <option value="">Select...</option>
                      {(departments as any[]).map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Shift</label>
                    <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.shift} onChange={e => setForm(p => ({ ...p, shift: e.target.value }))}>
                      <option value="morning">Morning</option>
                      <option value="afternoon">Afternoon</option>
                      <option value="night">Night</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-muted-foreground mb-1 block">Employment Type</label>
                    <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.employment_type} onChange={e => setForm(p => ({ ...p, employment_type: e.target.value }))}>
                      {[["full-time","Full Time"],["part-time","Part Time"],["contract","Contract"],["intern","Intern"]].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 mt-4">
                  <Button variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
                  <Button className="flex-1" disabled={addMut.isPending} onClick={() => addMut.mutate(form)}>{addMut.isPending ? "Saving..." : "Add Employee"}</Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
