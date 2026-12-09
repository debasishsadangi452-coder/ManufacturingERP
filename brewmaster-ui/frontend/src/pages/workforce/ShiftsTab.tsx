import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Users, Edit2, X, Clock, Calendar, AlertTriangle, UserCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getShifts, createShift, updateShift, getShiftAssignments, getWeeklyRoster, getEmployees } from "@/lib/api";

const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getWeekDates(offset = 0) {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - today.getDay() + 1 + offset * 7);
  return weekDays.map((_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { day: weekDays[i], date: d.getDate(), fullDate: d.toISOString().split("T")[0] };
  });
}

export default function ShiftsTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const [weekOffset, setWeekOffset] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [viewPersonnel, setViewPersonnel] = useState<any>(null);
  const [editingShift, setEditingShift] = useState<any>(null);
  const [form, setForm] = useState({ name: "", shift_type: "morning", start_time: "06:00", end_time: "14:00", capacity: 20 });

  const { data: shifts = [], isLoading } = useQuery({ queryKey: ["shifts"], queryFn: async () => (await getShifts()).data });
  const { data: employees = [] } = useQuery({ queryKey: ["employees"], queryFn: async () => (await getEmployees()).data });

  const weekDates = getWeekDates(weekOffset);
  const weekStart = weekDates[0].fullDate;

  const { data: roster = [] } = useQuery({
    queryKey: ["weekly-roster", weekStart],
    queryFn: async () => (await getWeeklyRoster(weekStart)).data
  });

  const addShiftMut = useMutation({
    mutationFn: (d: any) => createShift(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["shifts"] }); toast.success("Shift created"); setShowAdd(false); },
    onError: () => toast.error("Failed to create shift"),
  });

  const updateShiftMut = useMutation({
     mutationFn: ({ id, data }: any) => updateShift(id, data),
     onSuccess: () => { 
       qc.invalidateQueries({ queryKey: ["shifts"] }); 
       toast.success("Shift updated"); 
       setEditingShift(null);
     },
     onError: () => toast.error("Failed to update shift"),
  });

  const shiftColors: Record<string, string> = {
    morning: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    afternoon: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    night: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  };

  return (
    <div className="space-y-6">
      {/* Operational Week Navigator */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
        <div className="space-y-1">
          <h3 className="text-xl font-bold uppercase tracking-tight text-foreground">Operational Roster</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Weekly personnel deployment and capacity monitoring</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setWeekOffset(w => w - 1)}>←</Button>
            <div className="px-4 text-[10px] font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300 min-w-[100px] text-center">
              {weekOffset === 0 ? "Current Phase" : weekOffset > 0 ? `Phase +${weekOffset}` : `Phase ${weekOffset}`}
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setWeekOffset(w => w + 1)}>→</Button>
          </div>
          <Button variant="ghost" className="h-9 px-4 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-slate-100 dark:hover:bg-white/5" onClick={() => setWeekOffset(0)}>Today</Button>
          {canEdit && (
            <Button className="h-9 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-blue-600/20" onClick={() => setShowAdd(true)}>
              <Plus className="mr-2 h-3.5 w-3.5" /> Deploy Shift
            </Button>
          )}
        </div>
      </div>

      {/* Shift Intelligence Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {isLoading ? (
          <div className="col-span-3 py-20 text-center text-slate-400 font-bold uppercase tracking-[0.2em] animate-pulse">Accessing Roster...</div>
        ) : (shifts as any[]).map((shift: any, i: number) => {
          const shiftEmployees = (employees as any[]).filter(e => e.shift === shift.shift_type);
          const activeInShift = shiftEmployees.filter(e => e.status === "active").length;
          const fillPct = Math.min((activeInShift / shift.capacity) * 100, 100);
          return (
            <motion.div key={shift.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <Card variant="glass" className="p-6 relative group overflow-hidden border-none shadow-xl bg-white dark:bg-slate-900/50 hover:ring-2 hover:ring-blue-500/30 transition-all">
                <div className="flex items-start justify-between mb-6">
                  <div className="space-y-1">
                    <h4 className="text-lg font-bold text-foreground uppercase tracking-tight">{shift.name}</h4>
                    <div className="flex items-center gap-2 text-slate-400">
                      <Clock className="h-3 w-3" />
                      <p className="text-[10px] font-bold uppercase tracking-widest">{shift.start_time} – {shift.end_time}</p>
                    </div>
                  </div>
                  <Badge className={cn("h-6 px-3 text-[9px] font-bold uppercase border-none", shiftColors[shift.shift_type] || shiftColors.morning)}>
                    {shift.shift_type}
                  </Badge>
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="flex justify-between items-end">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Staffing Level</span>
                      <span className={cn("text-xs font-bold", fillPct < 70 ? "text-amber-500" : "text-emerald-500")}>
                        {activeInShift} / {shift.capacity} UNIT
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }} 
                        animate={{ width: `${fillPct}%` }} 
                        className={cn("h-full transition-all duration-1000", fillPct < 70 ? "bg-amber-500" : "bg-emerald-500")}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950/50 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Supervisor</span>
                    <span className="text-[10px] font-bold text-blue-500 uppercase tracking-tight">{shift.supervisor_name || "PENDING"}</span>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Button variant="ghost" className="flex-1 h-9 rounded-xl text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors" onClick={() => setViewPersonnel(shift)}>
                      <Users className="mr-2 h-3.5 w-3.5" /> Personnel
                    </Button>
                    {canEdit && (
                      <Button className="flex-1 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-600 dark:text-slate-300 font-bold text-[10px] uppercase tracking-widest border border-slate-200 dark:border-slate-700 transition-all" onClick={() => {
                        setForm({ name: shift.name, shift_type: shift.shift_type, start_time: shift.start_time, end_time: shift.end_time, capacity: shift.capacity });
                        setEditingShift(shift);
                      }}>
                        <Edit2 className="mr-2 h-3.5 w-3.5" /> Modify
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Weekly Intelligence Grid */}
      <Card variant="glass" className="p-8 border-none bg-blue-600/5">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-8 w-8 rounded-lg bg-blue-600/10 flex items-center justify-center text-blue-600">
            <Calendar className="h-4 w-4" />
          </div>
          <h4 className="text-sm font-bold uppercase tracking-tight text-foreground">Strategic Weekly Deployment Overview</h4>
        </div>
        <div className="grid grid-cols-7 gap-4">
          {weekDates.map(({ day, date }) => {
            const isWeekend = day === "Sat" || day === "Sun";
            return (
              <div key={day} className="space-y-3">
                <div className="text-center space-y-1">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{day}</p>
                  <div className={cn(
                    "h-10 w-10 mx-auto flex items-center justify-center rounded-xl text-xs font-bold transition-all",
                    isWeekend ? "bg-slate-200 dark:bg-slate-800 text-slate-400" : "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  )}>
                    {date}
                  </div>
                </div>
                <div className="space-y-1.5">
                  {!isWeekend && (shifts as any[]).map((sh: any) => (
                    <motion.div 
                      key={sh.id} 
                      whileHover={{ scale: 1.05 }}
                      className={cn("text-[9px] font-bold uppercase tracking-tighter rounded-lg px-2 py-1.5 border text-center shadow-sm", shiftColors[sh.shift_type] || shiftColors.morning)}
                    >
                      {sh.name.split(" ")[0]}
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Deployment Modals */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg mx-4" onClick={e => e.stopPropagation()}>
              <Card variant="glass" className="p-8 border-blue-900/20 bg-slate-900/95 text-white">
                <div className="flex items-center justify-between mb-8">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-bold uppercase tracking-tight text-white">Shift Deployment Authorization</h3>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Authorized operational window and resource capacity log</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-400 hover:bg-white/10" onClick={() => setShowAdd(false)}>
                    <X className="h-6 w-6" />
                  </Button>
                </div>
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Deployment Identifier</p>
                    <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. ALPHA-OPERATIONS-A" className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400 placeholder:text-slate-700" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Deployment Protocol</p>
                    <select className="w-full h-11 rounded-xl border border-blue-900/30 bg-slate-950 px-3 py-2 text-sm font-medium text-blue-400" value={form.shift_type} onChange={e => setForm(p => ({ ...p, shift_type: e.target.value }))}>
                      <option value="morning" className="bg-slate-900 uppercase">Morning Window</option>
                      <option value="afternoon" className="bg-slate-900 uppercase">Afternoon Window</option>
                      <option value="night" className="bg-slate-900 uppercase">Night Window</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Activation Time</p>
                      <Input type="time" value={form.start_time} onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Termination Time</p>
                      <Input type="time" value={form.end_time} onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Maximum Unit Capacity</p>
                    <Input type="number" value={form.capacity} onChange={e => setForm(p => ({ ...p, capacity: +e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                  </div>
                </div>
                <div className="flex gap-4 mt-8">
                  <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold uppercase text-xs tracking-widest text-slate-400 hover:bg-white/5" onClick={() => setShowAdd(false)}>Abort</Button>
                  <Button className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase text-xs tracking-[0.2em] shadow-2xl shadow-blue-600/30" disabled={addShiftMut.isPending} onClick={() => addShiftMut.mutate(form)}>{addShiftMut.isPending ? "Syncing..." : "Authorize Deployment"}</Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}

        {editingShift && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setEditingShift(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-lg mx-4" onClick={e => e.stopPropagation()}>
              <Card variant="glass" className="p-8 border-blue-900/20 bg-slate-900/95 text-white">
                <div className="flex items-center justify-between mb-8">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-bold uppercase tracking-tight text-white">Modify Deployment: {editingShift.name}</h3>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Update authorized operational window and resource capacity</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-400 hover:bg-white/10" onClick={() => setEditingShift(null)}>
                    <X className="h-6 w-6" />
                  </Button>
                </div>
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Deployment Identifier</p>
                    <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                  </div>
                  <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Activation Time</p>
                      <Input type="time" value={form.start_time} onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Termination Time</p>
                      <Input type="time" value={form.end_time} onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Maximum Unit Capacity</p>
                    <Input type="number" value={form.capacity} onChange={e => setForm(p => ({ ...p, capacity: +e.target.value }))} className="h-11 bg-slate-950 border-blue-900/30 rounded-xl font-medium text-blue-400" />
                  </div>
                </div>
                <div className="flex gap-4 mt-8">
                  <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold uppercase text-xs tracking-widest text-slate-400 hover:bg-white/5" onClick={() => setEditingShift(null)}>Abort</Button>
                  <Button className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase text-xs tracking-[0.2em] shadow-2xl shadow-blue-600/30" disabled={updateShiftMut.isPending} onClick={() => updateShiftMut.mutate({ id: editingShift.id, data: form })}>{updateShiftMut.isPending ? "Syncing..." : "Update Roster"}</Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}

        {viewPersonnel && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setViewPersonnel(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="w-full max-w-2xl mx-4" onClick={e => e.stopPropagation()}>
              <Card variant="glass" className="p-8 border-blue-900/20 bg-slate-900/95 text-white max-h-[80vh] overflow-hidden flex flex-col">
                <div className="flex items-center justify-between mb-8">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-bold uppercase tracking-tight text-white">{viewPersonnel.name} Personnel</h3>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Active unit deployment for this operational window</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-400 hover:bg-white/10" onClick={() => setViewPersonnel(null)}>
                    <X className="h-6 w-6" />
                  </Button>
                </div>
                <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                  {(employees as any[]).filter(e => e.shift === viewPersonnel.shift_type).length === 0 ? (
                    <div className="py-10 text-center text-slate-500 font-bold uppercase tracking-widest">No personnel assigned to this shift protocol</div>
                  ) : (employees as any[]).filter(e => e.shift === viewPersonnel.shift_type).map((emp: any) => (
                    <div key={emp.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-blue-500/30 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-blue-600/20">
                          {(emp.name || `${emp.first_name} ${emp.last_name}`).split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                        </div>
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm text-white uppercase tracking-tight">{emp.name || `${emp.first_name} ${emp.last_name}`}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{emp.role || "Operator"}</p>
                        </div>
                      </div>
                      <Badge className={cn("h-6 px-3 text-[9px] font-bold uppercase border-none", emp.status === "active" ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-500/20 text-slate-400")}>
                        {emp.status === "active" && <UserCheck className="mr-1.5 h-3 w-3" />} {emp.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
