import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Users, Edit2, X, Clock } from "lucide-react";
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
      {/* Week Navigator */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Weekly Schedule</h3>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setWeekOffset(w => w - 1)}>← Prev</Button>
          <span className="text-sm text-muted-foreground px-2">{weekOffset === 0 ? "This Week" : weekOffset > 0 ? `+${weekOffset}w` : `${weekOffset}w`}</span>
          <Button variant="outline" size="sm" onClick={() => setWeekOffset(w => w + 1)}>Next →</Button>
          <Button variant="outline" size="sm" onClick={() => setWeekOffset(0)}>Today</Button>
          {canEdit && <Button size="sm" onClick={() => setShowAdd(true)}><Plus className="mr-2 h-4 w-4" />Add Shift</Button>}
        </div>
      </div>

      {/* Shift Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {isLoading ? <p className="text-muted-foreground col-span-3 text-center py-8">Loading...</p> :
          (shifts as any[]).map((shift: any, i: number) => {
            const empInShift = (employees as any[]).filter(e => e.shift === shift.shift_type && e.status === "active").length;
            const fillPct = Math.min((empInShift / shift.capacity) * 100, 100);
            return (
              <motion.div key={shift.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                <Card variant="glass" className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-semibold">{shift.name}</h4>
                      <p className="text-sm text-muted-foreground mt-0.5">{shift.start_time} – {shift.end_time}</p>
                    </div>
                    <Badge className={cn("border", shiftColors[shift.shift_type] || shiftColors.morning, shift.status === "active" ? "ring-1 ring-emerald-500/40" : "")}>
                      {shift.status}
                    </Badge>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">Staffing</span>
                        <span className={fillPct < 70 ? "text-amber-400" : "text-emerald-400"}>{empInShift}/{shift.capacity}</span>
                      </div>
                      <Progress value={fillPct} className={cn("h-2", fillPct < 70 && "[&>div]:bg-amber-500")} />
                    </div>
                    {fillPct < 70 && <p className="text-xs text-amber-400">⚠ Short-staffed – {shift.capacity - empInShift} more needed</p>}
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Supervisor</span>
                      <span>{shift.supervisor_name || "Unassigned"}</span>
                    </div>
                  </div>
                  {canEdit && (
                    <div className="flex gap-2 mt-4 pt-3 border-t border-border">
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => toast.info(`Managing team for ${shift.name}`)}><Users className="mr-1 h-3.5 w-3.5" />Team</Button>
                      <Button size="sm" className="flex-1" onClick={() => {
                        setForm({ name: shift.name, shift_type: shift.shift_type, start_time: shift.start_time, end_time: shift.end_time, capacity: shift.capacity });
                        setEditingShift(shift);
                      }}><Edit2 className="mr-1 h-3.5 w-3.5" />Edit</Button>
                    </div>
                  )}
                </Card>
              </motion.div>
            );
          })}
      </div>

      {/* Weekly Calendar */}
      <Card variant="glass" className="p-5">
        <h4 className="font-semibold mb-4">Week Overview</h4>
        <div className="grid grid-cols-7 gap-2">
          {weekDates.map(({ day, date, fullDate }) => {
            const dayAssignments = (roster as any[]).filter((r: any) => r.date === fullDate);
            const isWeekend = day === "Sat" || day === "Sun";
            return (
              <div key={day} className="text-center">
                <p className="text-xs text-muted-foreground mb-1">{day}</p>
                <div className={cn("text-sm font-medium py-2 rounded-lg mb-2", isWeekend ? "bg-muted/50 text-muted-foreground" : "bg-primary/10 text-primary")}>{date}</div>
                <div className="space-y-0.5">
                  {!isWeekend && (shifts as any[]).map((sh: any) => (
                    <div key={sh.id} className={cn("text-[10px] rounded px-1 py-0.5 border truncate", shiftColors[sh.shift_type] || shiftColors.morning)}>
                      {sh.name.split(" ")[0]}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Add Shift Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
          <div className="w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <Card variant="glass" className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">Create Shift</h3>
                <Button variant="ghost" size="icon-sm" onClick={() => setShowAdd(false)}><X className="h-4 w-4" /></Button>
              </div>
              <div className="space-y-3">
                <div><label className="text-xs text-muted-foreground mb-1 block">Shift Name</label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Morning Shift A" /></div>
                <div><label className="text-xs text-muted-foreground mb-1 block">Type</label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.shift_type} onChange={e => setForm(p => ({ ...p, shift_type: e.target.value }))}>
                    <option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="night">Night</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-xs text-muted-foreground mb-1 block">Start Time</label><Input type="time" value={form.start_time} onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))} /></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">End Time</label><Input type="time" value={form.end_time} onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))} /></div>
                </div>
                <div><label className="text-xs text-muted-foreground mb-1 block">Capacity</label><Input type="number" value={form.capacity} onChange={e => setForm(p => ({ ...p, capacity: +e.target.value }))} /></div>
              </div>
              <div className="flex gap-3 mt-4">
                <Button variant="outline" className="flex-1" onClick={() => setShowAdd(false)}>Cancel</Button>
                <Button className="flex-1" disabled={addShiftMut.isPending} onClick={() => addShiftMut.mutate(form)}>{addShiftMut.isPending ? "Creating..." : "Create Shift"}</Button>
              </div>
            </Card>
          </div>
        </div>
      )}
      {/* Edit Shift Modal */}
      {editingShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setEditingShift(null)}>
          <div className="w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <Card variant="glass" className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">Edit Shift: {editingShift.name}</h3>
                <Button variant="ghost" size="icon-sm" onClick={() => setEditingShift(null)}><X className="h-4 w-4" /></Button>
              </div>
              <div className="space-y-3">
                <div><label className="text-xs text-muted-foreground mb-1 block">Shift Name</label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-xs text-muted-foreground mb-1 block">Start Time</label><Input type="time" value={form.start_time} onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))} /></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">End Time</label><Input type="time" value={form.end_time} onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))} /></div>
                </div>
                <div><label className="text-xs text-muted-foreground mb-1 block">Capacity</label><Input type="number" value={form.capacity} onChange={e => setForm(p => ({ ...p, capacity: +e.target.value }))} /></div>
              </div>
              <div className="flex gap-3 mt-4">
                <Button variant="outline" className="flex-1" onClick={() => setEditingShift(null)}>Cancel</Button>
                <Button className="flex-1" disabled={updateShiftMut.isPending} onClick={() => updateShiftMut.mutate({ id: editingShift.id, data: form })}>{updateShiftMut.isPending ? "Saving..." : "Save Changes"}</Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
