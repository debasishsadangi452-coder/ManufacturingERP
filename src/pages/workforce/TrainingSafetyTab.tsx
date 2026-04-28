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
      {/* Strategic Section Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-2xl">
          {[
            { id: "training", label: "Strategic Training", icon: Clock },
            { id: "safety", label: "Response & Compliance", icon: AlertTriangle }
          ].map(tab => (
            <button 
              key={tab.id} 
              onClick={() => setActiveSection(tab.id as any)}
              className={cn(
                "relative px-5 h-10 text-[10px] font-bold uppercase tracking-widest transition-colors duration-300 rounded-xl flex items-center gap-2",
                activeSection === tab.id ? "text-blue-600 dark:text-blue-400" : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              )}
            >
              {activeSection === tab.id && (
                <motion.div 
                  layoutId="activeSubSection"
                  className="absolute inset-0 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-blue-100/50 dark:border-blue-900/30"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <tab.icon className={cn("relative z-10 h-4 w-4 transition-transform", activeSection === tab.id && "scale-110")} />
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Intelligence Feed</p>
          <p className="text-xs font-bold text-blue-600 uppercase tracking-tighter">Personnel Readiness & Safety Layer</p>
        </div>
      </div>

      {activeSection === "training" && (
        <div className="space-y-4">
          {/* Readiness Alerts */}
          {(expiring as any[]).length > 0 && (
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-4 p-5 rounded-2xl border border-amber-500/30 bg-amber-500/5 backdrop-blur-md">
              <div className="h-10 w-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-amber-500 uppercase tracking-widest">Certification Expiry Imminent</p>
                <p className="text-[10px] font-medium text-slate-400 uppercase mt-1">{(expiring as any[]).map((e: any) => `${e.employee_name} [${e.skill_name}]`).join(" • ")}</p>
              </div>
              <Button variant="ghost" size="sm" className="text-amber-500 hover:bg-amber-500/10 font-bold text-[9px] uppercase tracking-widest">Review Personnel</Button>
            </motion.div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold uppercase tracking-tight text-foreground">Active Readiness Modules</h3>
            {canEdit && (
              <Button 
                className="h-9 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-blue-600/20" 
                onClick={() => setShowAdd(true)}
              >
                <Plus className="mr-2 h-3.5 w-3.5" /> Initialize Program
              </Button>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {trainingLoading ? (
              <div className="col-span-2 py-20 text-center text-slate-400 font-bold uppercase tracking-widest animate-pulse">Syncing Readiness Data...</div>
            ) : (programs as any[]).map((prog: any, i: number) => {
              const enrolled = prog.enrolled_count || 0;
              const completed = prog.completed_count || 0;
              const pct = enrolled > 0 ? Math.round((completed / enrolled) * 100) : 0;
              return (
                <motion.div key={prog.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                  <Card variant="glass" className="p-6 relative group overflow-hidden bg-white dark:bg-slate-900/50 border-none shadow-xl hover:ring-2 hover:ring-blue-500/30 transition-all">
                    <div className="flex items-start justify-between mb-6">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-foreground uppercase tracking-tight group-hover:text-blue-600 transition-colors">{prog.name}</h4>
                          {prog.mandatory && <Badge className="bg-rose-500/10 text-rose-500 text-[8px] font-black uppercase tracking-tighter h-5 border-none">Critical</Badge>}
                        </div>
                        <Badge className={cn("h-5 px-2 text-[9px] font-bold uppercase border-none", typeColors[prog.program_type] || typeColors.technical)}>
                          {prog.program_type} Protocol
                        </Badge>
                      </div>
                      <div className="text-right shrink-0 bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Deadline</p>
                        <p className="text-xs font-bold text-blue-500 mt-0.5">{prog.due_date}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between items-end">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Protocol Completion</span>
                          <span className="text-xs font-bold text-foreground">{completed} / {enrolled} UNIT</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }} 
                            animate={{ width: `${pct}%` }} 
                            className={cn("h-full transition-all duration-1000", pct === 100 ? "bg-emerald-500" : "bg-blue-600")}
                          />
                        </div>
                      </div>

                      <div className="flex gap-3 pt-2">
                        <Button variant="ghost" className="flex-1 h-9 rounded-xl text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors">Details</Button>
                        {canEdit && <Button className="flex-1 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-600 dark:text-slate-300 font-bold text-[10px] uppercase tracking-widest border border-slate-200 dark:border-slate-700 transition-all">Manage Personnel</Button>}
                      </div>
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
          {/* Safety & Compliance Metrics */}
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              { label: "Active Incidents", value: openIncidents.length, color: openIncidents.length > 0 ? "text-rose-500" : "text-emerald-500", icon: AlertTriangle, bg: openIncidents.length > 0 ? "bg-rose-500/10" : "bg-emerald-500/10" },
              { label: "Protocol Resolutions", value: (incidents as any[]).filter(i => i.status === "resolved" || i.status === "closed").length, color: "text-emerald-500", icon: Check, bg: "bg-emerald-500/10" },
              { label: "Imminent Expiries", value: (expiring as any[]).length, color: (expiring as any[]).length > 0 ? "text-amber-500" : "text-blue-500", icon: Clock, bg: (expiring as any[]).length > 0 ? "bg-amber-500/10" : "bg-blue-500/10" },
            ].map((s, idx) => (
              <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}>
                <Card variant="glass" className="p-6 relative group overflow-hidden hover:border-blue-500/50 transition-all duration-300">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{s.label}</p>
                      <h3 className={cn("text-3xl font-bold tracking-tighter", s.color)}>{s.value}</h3>
                    </div>
                    <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:rotate-12", s.bg, s.color)}>
                      <s.icon className="h-6 w-6" />
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold uppercase tracking-tight text-foreground text-white">Incident Response Registry</h3>
            {canEdit && (
              <Button 
                className="h-9 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-rose-600/20" 
                onClick={() => setShowAdd(true)}
              >
                <Plus className="mr-2 h-3.5 w-3.5" /> Report Incident
              </Button>
            )}
          </div>

          <Card variant="glass" className="overflow-hidden border-none shadow-none bg-white dark:bg-slate-900/50">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-white">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Strategic Identifier</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Affected Personnel</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Severity Layer</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Resolution Status</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Incident Sync</th>
                    {canEdit && <th className="px-8 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                  {incidentsLoading ? (
                    <tr><td colSpan={6} className="text-center py-20 text-slate-400 font-bold uppercase tracking-widest">Accessing Registry...</td></tr>
                  ) : (incidents as any[]).length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-20 text-emerald-500 font-bold uppercase tracking-widest italic">All systems operational • No incidents detected</td></tr>
                  ) : (incidents as any[]).map((inc: any, i: number) => (
                    <motion.tr key={inc.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="group hover:bg-blue-50/30 dark:hover:bg-blue-900/5 transition-colors">
                      <td className="px-8 py-5">
                        <p className="font-bold text-sm text-foreground uppercase tracking-tight group-hover:text-blue-600 transition-colors">{inc.title}</p>
                      </td>
                      <td className="px-8 py-5 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest">
                        {inc.employee_name || "— SYSTEM —"}
                      </td>
                      <td className="px-8 py-5">
                        <Badge className={cn("h-6 px-3 text-[9px] font-black uppercase border-none shadow-sm shadow-black/10", severityColors[inc.severity] || severityColors.low)}>
                          {inc.severity}
                        </Badge>
                      </td>
                      <td className="px-8 py-5">
                        <Badge variant="glass" className="h-6 px-3 text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400">
                          {inc.status}
                        </Badge>
                      </td>
                      <td className="px-8 py-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        {new Date(inc.incident_date).toLocaleDateString()}
                      </td>
                      {canEdit && (
                        <td className="px-8 py-5 text-right">
                          {(inc.status === "open" || inc.status === "investigating") && (
                            <Button 
                              size="sm" 
                              className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] uppercase tracking-widest shadow-lg shadow-emerald-600/20 opacity-0 group-hover:opacity-100 transition-opacity" 
                              onClick={() => resolveMut.mutate({ id: inc.id, notes: "Resolution Protocol Initialized" })}
                            >
                              <Check className="mr-1.5 h-3 w-3" /> Resolve
                            </Button>
                          )}
                        </td>
                      )}
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Response Modals */}
          <AnimatePresence>
            {showAdd && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
                <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg mx-4" onClick={e => e.stopPropagation()}>
                  <Card variant="glass" className="p-8 border-rose-900/20 bg-slate-900/95 text-white">
                    {activeSection === "training" ? (
                      <>
                        <div className="flex items-center justify-between mb-8">
                          <div className="space-y-1">
                            <h3 className="text-2xl font-bold uppercase tracking-tight text-white">Initialize Readiness Protocol</h3>
                            <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Deploy strategic personnel training and compliance modules</p>
                          </div>
                          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-400 hover:bg-white/10" onClick={() => setShowAdd(false)}>
                            <X className="h-6 w-6" />
                          </Button>
                        </div>
                        <div className="space-y-6">
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Module Identifier</p>
                            <Input value={trainingForm.name} onChange={e => setTrainingForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. ADVANCED-BREW-SAFETY-B" className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                          </div>
                          <div className="grid grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Protocol Category</p>
                              <select className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400" value={trainingForm.program_type} onChange={e => setTrainingForm(p => ({ ...p, program_type: e.target.value }))}>
                                {["safety","technical","compliance","leadership"].map(t => <option key={t} value={t} className="bg-slate-900 uppercase">{t}</option>)}
                              </select>
                            </div>
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Compliance Deadline</p>
                              <Input type="date" value={trainingForm.due_date} onChange={e => setTrainingForm(p => ({ ...p, due_date: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Module Briefing</p>
                            <textarea className="w-full rounded-xl border border-blue-900/30 bg-slate-950 px-4 py-3 text-sm font-medium text-blue-400 min-h-[80px] focus:border-blue-500 transition-colors" value={trainingForm.description} onChange={e => setTrainingForm(p => ({ ...p, description: e.target.value }))} placeholder="Specify tactical objectives..." />
                          </div>
                          <label className="flex items-center gap-3 cursor-pointer group">
                            <input type="checkbox" checked={trainingForm.mandatory} onChange={e => setTrainingForm(p => ({ ...p, mandatory: e.target.checked }))} className="h-5 w-5 rounded border-blue-900/30 bg-slate-950 text-blue-600 focus:ring-offset-slate-900" />
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest group-hover:text-blue-400 transition-colors">Classify as Critical/Mandatory Deployment</span>
                          </label>
                        </div>
                        <div className="flex gap-4 mt-8">
                          <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold uppercase text-xs tracking-widest text-slate-400 hover:bg-white/5" onClick={() => setShowAdd(false)}>Abort</Button>
                          <Button className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase text-xs tracking-[0.2em] shadow-2xl shadow-blue-600/30" disabled={addTrainingMut.isPending} onClick={() => addTrainingMut.mutate(trainingForm)}>{addTrainingMut.isPending ? "Syncing..." : "Authorize Module"}</Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between mb-8">
                          <div className="space-y-1">
                            <h3 className="text-2xl font-bold uppercase tracking-tight text-white text-rose-500">Report Safety Incident</h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Initialize emergency response and investigation protocol</p>
                          </div>
                          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-400 hover:bg-white/10" onClick={() => setShowAdd(false)}>
                            <X className="h-6 w-6" />
                          </Button>
                        </div>
                        <div className="space-y-6">
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Incident Identifier / Title</p>
                            <Input value={incidentForm.title} onChange={e => setIncidentForm(p => ({ ...p, title: e.target.value }))} placeholder="Brief tactical description..." className="h-11 bg-slate-950 border-rose-900/30 rounded-xl font-medium text-rose-400" />
                          </div>
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Operational Analysis / Description</p>
                            <textarea className="w-full rounded-xl border border-rose-900/30 bg-slate-950 px-4 py-3 text-sm font-medium text-rose-400 min-h-[100px] focus:border-rose-500 transition-colors" value={incidentForm.description} onChange={e => setIncidentForm(p => ({ ...p, description: e.target.value }))} placeholder="Detailed mission failure report..." />
                          </div>
                          <div className="grid grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Severity Layer</p>
                              <select className="w-full h-11 rounded-xl border border-rose-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-rose-400" value={incidentForm.severity} onChange={e => setIncidentForm(p => ({ ...p, severity: e.target.value }))}>
                                {["low","medium","high","critical"].map(s => <option key={s} value={s} className="bg-slate-900 uppercase">{s}</option>)}
                              </select>
                            </div>
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-white">Incident Sync Time</p>
                              <Input type="datetime-local" value={incidentForm.incident_date} onChange={e => setIncidentForm(p => ({ ...p, incident_date: e.target.value }))} className="h-11 bg-slate-950 border-rose-900/30 rounded-xl font-medium text-rose-400" />
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-4 mt-8">
                          <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold uppercase text-xs tracking-widest text-slate-400 hover:bg-white/5" onClick={() => setShowAdd(false)}>Abort</Button>
                          <Button className="flex-1 h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold uppercase text-xs tracking-[0.2em] shadow-2xl shadow-rose-600/30" disabled={addIncidentMut.isPending} onClick={() => addIncidentMut.mutate(incidentForm)}>{addIncidentMut.isPending ? "Syncing..." : "Authorize Report"}</Button>
                        </div>
                      </>
                    )}
                  </Card>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
