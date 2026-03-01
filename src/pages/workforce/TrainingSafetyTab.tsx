import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, X, Check, Clock, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getTrainingPrograms, createTrainingProgram, getSafetyIncidents, createSafetyIncident, resolveSafetyIncident, getExpiringSoonSkills } from "@/lib/api";

const typeColors: Record<string, string> = {
  safety: "bg-red-500/20 text-red-400",
  technical: "bg-blue-500/20 text-blue-400",
  compliance: "bg-amber-500/20 text-amber-400",
  leadership: "bg-purple-500/20 text-purple-400",
};

const severityColors: Record<string, string> = {
  low: "bg-emerald-500/20 text-emerald-400",
  medium: "bg-amber-500/20 text-amber-400",
  high: "bg-orange-500/20 text-orange-400",
  critical: "bg-red-500/20 text-red-400",
};

export default function TrainingSafetyTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const [activeSection, setActiveSection] = useState<"training" | "safety">("training");
  const [showAdd, setShowAdd] = useState(false);
  const [trainingForm, setTrainingForm] = useState({ name: "", program_type: "safety", due_date: "", mandatory: false, description: "" });
  const [incidentForm, setIncidentForm] = useState({ title: "", description: "", severity: "low", incident_date: new Date().toISOString().slice(0, 16) });

  const { data: programs = [], isLoading: trainingLoading } = useQuery({ queryKey: ["training-programs"], queryFn: async () => (await getTrainingPrograms()).data });
  const { data: incidents = [], isLoading: incidentsLoading } = useQuery({ queryKey: ["safety-incidents"], queryFn: async () => (await getSafetyIncidents()).data });
  const { data: expiring = [] } = useQuery({ queryKey: ["expiring-skills"], queryFn: async () => (await getExpiringSoonSkills()).data });

  const addTrainingMut = useMutation({ mutationFn: createTrainingProgram, onSuccess: () => { qc.invalidateQueries({ queryKey: ["training-programs"] }); toast.success("Training created"); setShowAdd(false); } });
  const addIncidentMut = useMutation({ mutationFn: createSafetyIncident, onSuccess: () => { qc.invalidateQueries({ queryKey: ["safety-incidents"] }); toast.success("Incident reported"); setShowAdd(false); } });
  const resolveMut = useMutation({ mutationFn: ({ id, notes }: any) => resolveSafetyIncident(id, notes), onSuccess: () => { qc.invalidateQueries({ queryKey: ["safety-incidents"] }); toast.success("Incident resolved"); } });

  const openIncidents = (incidents as any[]).filter(i => i.status === "open" || i.status === "investigating");

  return (
    <div className="space-y-6">
      {/* Section Toggle */}
      <div className="flex gap-2 border-b border-border pb-3">
        {[["training", "Training Programs"], ["safety", "Safety & Compliance"]].map(([id, label]) => (
          <Button key={id} size="sm" variant={activeSection === id ? "default" : "ghost"} onClick={() => setActiveSection(id as any)}>{label}</Button>
        ))}
      </div>

      {activeSection === "training" && (
        <div className="space-y-4">
          {/* Expiring Certifications Alert */}
          {(expiring as any[]).length > 0 && (
            <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10">
              <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-300">{(expiring as any[]).length} Certification(s) Expiring Soon</p>
                <p className="text-xs text-amber-400/80 mt-0.5">{(expiring as any[]).map((e: any) => `${e.employee_name} – ${e.skill_name}`).join("; ")}</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Training Programs</h3>
            {canEdit && <Button size="sm" onClick={() => { setShowAdd(true); }}><Plus className="mr-2 h-4 w-4" />Create Program</Button>}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {trainingLoading ? <p className="text-muted-foreground col-span-2 text-center py-8">Loading...</p> :
              (programs as any[]).map((prog: any, i: number) => {
                const enrolled = prog.enrolled_count || 0;
                const completed = prog.completed_count || 0;
                const pct = enrolled > 0 ? Math.round((completed / enrolled) * 100) : 0;
                return (
                  <motion.div key={prog.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                    <Card variant="glass" className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold text-sm">{prog.name}</h4>
                            {prog.mandatory && <Badge variant="destructive" className="text-xs">Mandatory</Badge>}
                          </div>
                          <Badge className={cn("mt-1 text-xs", typeColors[prog.program_type] || typeColors.technical)}>{prog.program_type}</Badge>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs text-muted-foreground">Due</p>
                          <p className="text-sm font-medium">{prog.due_date}</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs"><span className="text-muted-foreground">Completion</span><span>{completed}/{enrolled}</span></div>
                        <Progress value={pct} className={cn("h-2", pct === 100 && "[&>div]:bg-emerald-500")} />
                      </div>
                      <div className="flex gap-2 mt-3 pt-3 border-t border-border">
                        <Button variant="outline" size="sm" className="flex-1">Details</Button>
                        {canEdit && <Button size="sm" className="flex-1">Manage</Button>}
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
          </div>

          {/* Add Training Modal */}
          {showAdd && activeSection === "training" && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
              <div className="w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg">New Training Program</h3>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowAdd(false)}><X className="h-4 w-4" /></Button>
                  </div>
                  <div className="space-y-3">
                    <div><label className="text-xs text-muted-foreground mb-1 block">Program Name</label><Input value={trainingForm.name} onChange={e => setTrainingForm(p => ({ ...p, name: e.target.value }))} /></div>
                    <div><label className="text-xs text-muted-foreground mb-1 block">Type</label>
                      <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={trainingForm.program_type} onChange={e => setTrainingForm(p => ({ ...p, program_type: e.target.value }))}>
                        {["safety","technical","compliance","leadership"].map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div><label className="text-xs text-muted-foreground mb-1 block">Due Date</label><Input type="date" value={trainingForm.due_date} onChange={e => setTrainingForm(p => ({ ...p, due_date: e.target.value }))} /></div>
                    <div><label className="text-xs text-muted-foreground mb-1 block">Description</label><textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[60px]" value={trainingForm.description} onChange={e => setTrainingForm(p => ({ ...p, description: e.target.value }))} /></div>
                    <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={trainingForm.mandatory} onChange={e => setTrainingForm(p => ({ ...p, mandatory: e.target.checked }))} className="rounded" /><span>Mandatory</span></label>
                  </div>
                  <div className="flex gap-3 mt-4">
                    <Button variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
                    <Button className="flex-1" disabled={addTrainingMut.isPending} onClick={() => addTrainingMut.mutate(trainingForm)}>{addTrainingMut.isPending ? "Creating..." : "Create"}</Button>
                  </div>
                </Card>
              </div>
            </div>
          )}
        </div>
      )}

      {activeSection === "safety" && (
        <div className="space-y-4">
          {/* Safety Overview */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card variant="glass" className="p-5 text-center">
              <p className="text-sm text-muted-foreground">Open Incidents</p>
              <p className={cn("text-4xl font-bold mt-1", openIncidents.length > 0 ? "text-red-400" : "text-emerald-400")}>{openIncidents.length}</p>
            </Card>
            <Card variant="glass" className="p-5 text-center">
              <p className="text-sm text-muted-foreground">Resolved</p>
              <p className="text-4xl font-bold mt-1 text-emerald-400">{(incidents as any[]).filter(i => i.status === "resolved" || i.status === "closed").length}</p>
            </Card>
            <Card variant="glass" className="p-5 text-center">
              <p className="text-sm text-muted-foreground">Expiring Certs</p>
              <p className={cn("text-4xl font-bold mt-1", (expiring as any[]).length > 0 ? "text-amber-400" : "text-emerald-400")}>{(expiring as any[]).length}</p>
            </Card>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Safety Incidents</h3>
            {canEdit && <Button size="sm" variant="destructive" onClick={() => setShowAdd(true)}><Plus className="mr-2 h-4 w-4" />Report Incident</Button>}
          </div>

          <Card variant="glass">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Title</th><th>Employee</th><th>Severity</th><th>Status</th><th>Date</th>{canEdit && <th className="text-right">Action</th>}</tr></thead>
                <tbody>
                  {incidentsLoading ? <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</td></tr> :
                  (incidents as any[]).length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-emerald-400">✓ No incidents recorded</td></tr> :
                  (incidents as any[]).map((inc: any) => (
                    <tr key={inc.id}>
                      <td className="font-medium">{inc.title}</td>
                      <td>{inc.employee_name || "—"}</td>
                      <td><Badge className={severityColors[inc.severity] || severityColors.low}>{inc.severity}</Badge></td>
                      <td><Badge variant="glass">{inc.status}</Badge></td>
                      <td className="text-sm text-muted-foreground">{new Date(inc.incident_date).toLocaleDateString()}</td>
                      {canEdit && <td className="text-right">{inc.status === "open" || inc.status === "investigating" ? <Button size="sm" variant="success" onClick={() => resolveMut.mutate({ id: inc.id, notes: "Resolved" })}><Check className="mr-1 h-3.5 w-3.5" />Resolve</Button> : null}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Report Incident Modal */}
          {showAdd && activeSection === "safety" && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
              <div className="w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg">Report Safety Incident</h3>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowAdd(false)}><X className="h-4 w-4" /></Button>
                  </div>
                  <div className="space-y-3">
                    <div><label className="text-xs text-muted-foreground mb-1 block">Title</label><Input value={incidentForm.title} onChange={e => setIncidentForm(p => ({ ...p, title: e.target.value }))} /></div>
                    <div><label className="text-xs text-muted-foreground mb-1 block">Description</label><textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]" value={incidentForm.description} onChange={e => setIncidentForm(p => ({ ...p, description: e.target.value }))} /></div>
                    <div><label className="text-xs text-muted-foreground mb-1 block">Severity</label>
                      <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={incidentForm.severity} onChange={e => setIncidentForm(p => ({ ...p, severity: e.target.value }))}>
                        {["low","medium","high","critical"].map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div><label className="text-xs text-muted-foreground mb-1 block">Incident Date & Time</label><Input type="datetime-local" value={incidentForm.incident_date} onChange={e => setIncidentForm(p => ({ ...p, incident_date: e.target.value }))} /></div>
                  </div>
                  <div className="flex gap-3 mt-4">
                    <Button variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
                    <Button variant="destructive" className="flex-1" disabled={addIncidentMut.isPending} onClick={() => addIncidentMut.mutate(incidentForm)}>{addIncidentMut.isPending ? "Reporting..." : "Report"}</Button>
                  </div>
                </Card>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
