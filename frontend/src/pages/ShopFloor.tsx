import { MainLayout } from "@/components/layout/MainLayout";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Activity, AlertTriangle, CheckCircle2, Cog, Factory, FileText, Gauge, Pause, Play, Plus, Printer,
  Trash2, Users, Wrench,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { getProductionLines, getRecipes } from "@/lib/api";
import {
  apiError, closeProductionOrder, createResource, createRoutingStep, deleteResource, deleteRoutingStep,
  getCapacityPlan, getOrderCosting, getOrderMaterials, getOrderOperations, getResources, getRoutingSteps,
  getWipBoard, openDocument, pauseOperation, reportOperation, reportOutput, resumeOperation,
  scheduleAll, scheduleOrder, startOperation, startProductionOrder, completeAllOperations, completeOperation,
  type DocumentType,
} from "@/lib/trackB";
import ManufacturingSettingsPanel from "@/components/shopfloor/ManufacturingSettingsPanel";
import { useAuth } from "@/contexts/AuthContext";

const STATUS_CLS: Record<string, string> = {
  material_pending: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300",
  scheduled: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300",
  running: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300",
  partially_completed: "bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-300",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300",
  in_progress: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300",
  paused: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300",
  failed: "bg-red-100 text-red-800 border-red-300 dark:bg-red-950/40 dark:text-red-300",
  rework_required: "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/40 dark:text-orange-300",
};

const fmtDate = (d: any) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" }) : "—");
const fmt = (n: any) => (n === null || n === undefined ? "—" : Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 }));

function StatusBadge({ code, label }: { code: string; label?: string }) {
  return <Badge variant="outline" className={STATUS_CLS[code] || ""}>{label || code.replace(/_/g, " ")}</Badge>;
}

async function printDoc(type: DocumentType, id: number) {
  try {
    await openDocument(type, id);
  } catch (e) {
    toast.error("Could not open document", { description: apiError(e) });
  }
}

// ---------------------------------------------------------------------------
// WIP board (TB-02)
// ---------------------------------------------------------------------------
function WipBoard({ onOpen }: { onOpen: (row: any) => void }) {
  const [showDone, setShowDone] = useState(false);
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["wip", showDone],
    queryFn: async () => (await getWipBoard(showDone ? { include_completed: "1" } : undefined)).data,
    refetchInterval: 15000,
  });
  const delayed = rows.filter((r: any) => r.delayed).length;
  const bottlenecks = rows.filter((r: any) => r.bottleneck).length;
  const subRows = rows.filter((r: any) => r.is_sub_product);
  const finalRows = rows.filter((r: any) => !r.is_sub_product);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Open work orders" value={rows.length} icon={Factory} />
        <Stat label="In production" value={rows.filter((r: any) => r.status === "running").length} icon={Activity} />
        <Stat label="Bottlenecks" value={bottlenecks} icon={AlertTriangle} tone={bottlenecks ? "warn" : undefined} />
        <Stat label="Delayed" value={delayed} icon={AlertTriangle} tone={delayed ? "bad" : undefined} />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="done" checked={showDone} onCheckedChange={(v) => setShowDone(!!v)} />
        <Label htmlFor="done" className="text-sm">Show completed work orders too</Label>
      </div>
      {isLoading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>
      ) : (
        // Two panels: sub-products are made first and feed the final products.
        <div className="grid gap-4 lg:grid-cols-2">
          <WipPanel
            title="Sub-Products (Semi-Finished)"
            hint="Made first. When finished they go straight into inventory — no QA — ready for the final product."
            tone="amber"
            rows={subRows}
            empty="No sub-product work orders. Start one from a plan's materials view (Make sub-product)."
            onOpen={onOpen}
          />
          <WipPanel
            title="Final Products"
            hint="Uses the sub-products. When finished, output goes to QA before it becomes sellable stock."
            tone="emerald"
            rows={finalRows}
            empty="No final-product work orders. Create one from Production Plan Orders."
            onOpen={onOpen}
          />
        </div>
      )}
    </div>
  );
}

function WipPanel({ title, hint, tone, rows, empty, onOpen }: {
  title: string; hint: string; tone: "amber" | "emerald"; rows: any[]; empty: string; onOpen: (row: any) => void;
}) {
  const head = tone === "amber"
    ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
    : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200";
  return (
    <Card className="overflow-hidden">
      <div className={`border-b px-4 py-3 ${head}`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">{title}</h3>
          <Badge variant="outline" className="bg-background/60">{rows.length}</Badge>
        </div>
        <p className="mt-0.5 text-xs opacity-80">{hint}</p>
      </div>
      <CardContent className="space-y-2 p-3">
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>
        ) : rows.map((r: any) => (
          <button key={r.id} type="button" onClick={() => onOpen(r)}
            className="w-full rounded-lg border border-border p-3 text-left transition hover:bg-muted/30">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold">{r.order_number}</span>
              <span className="text-sm">{r.product}</span>
              {r.customer_order && <Badge variant="secondary">{r.customer_order} · {r.customer}</Badge>}
              {r.is_rework && <Badge variant="outline" className={STATUS_CLS.rework_required}>Rework</Badge>}
              <span className="flex-1" />
              {r.delayed && <Badge variant="destructive">Delayed</Badge>}
              <StatusBadge code={r.status} label={r.status_display} />
            </div>
            <div className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between gap-2 text-muted-foreground">
                <span className="truncate">
                  {r.current_operation
                    ? `Now: Step ${r.current_operation.sequence} — ${r.current_operation.name}`
                    : "All steps complete"}
                </span>
                <span className="tabular-nums shrink-0">{fmt(r.completed_quantity)} / {fmt(r.planned_quantity)} {r.unit}</span>
              </div>
              <Progress value={r.stage_progress_percent} className="h-2" />
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                <span>Steps {r.operations_completed}/{r.operations_total}</span>
                <span>Output {fmt(r.production_completion_percent)}%</span>
                {r.qa_pending_quantity > 0 && <span className="text-amber-600">QA pending {fmt(r.qa_pending_quantity)}</span>}
                {r.material_status !== "available" && <span className="text-amber-600">Material {r.material_status}</span>}
              </div>
            </div>
            {r.bottleneck && (
              <p className="mt-1 text-xs text-orange-600">Waiting at {r.bottleneck.operation} — {r.bottleneck.reason}</p>
            )}
          </button>
        ))}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, icon: Icon, tone }: { label: string; value: any; icon: any; tone?: "warn" | "bad" }) {
  const cls = tone === "bad" ? "text-red-600" : tone === "warn" ? "text-amber-600" : "text-primary";
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <Icon className={`h-5 w-5 ${cls}`} />
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold tabular-nums">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Order detail: operations, materials, output, costing, documents
// ---------------------------------------------------------------------------
function OrderSheet({ row, onClose }: { row: any | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const id = row?.id;
  const ops = useQuery({ queryKey: ["ops", id], queryFn: async () => (await getOrderOperations(id)).data, enabled: !!id });
  const mats = useQuery({ queryKey: ["mats", id], queryFn: async () => (await getOrderMaterials(id)).data, enabled: !!id });
  const cost = useQuery({ queryKey: ["cost", id], queryFn: async () => (await getOrderCosting(id)).data, enabled: !!id });
  const [reporting, setReporting] = useState<any | null>(null);
  const [outputQty, setOutputQty] = useState("");

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["ops", id] });
    qc.invalidateQueries({ queryKey: ["mats", id] });
    qc.invalidateQueries({ queryKey: ["cost", id] });
    qc.invalidateQueries({ queryKey: ["wip"] });
  };
  const run = useMutation({
    mutationFn: (fn: () => Promise<any>) => fn(),
    onSuccess: () => { refresh(); toast.success("Saved"); },
    onError: (e) => toast.error("Not saved", { description: apiError(e) }),
  });
  // One-click "Complete" for a single step. On the last step it also finishes
  // the work order, so surface where the output went (or why it couldn't).
  const completeStep = useMutation({
    mutationFn: (opId: number) => completeOperation(opId),
    onSuccess: (res: any) => {
      refresh();
      const note = res?.data?.output_note;
      if (note) {
        toast.warning("Step completed", { description: note });
      } else if (res?.data?.order_status === "completed") {
        toast.success("Work order finished", {
          description: row?.is_sub_product
            ? "Sub-product added to inventory — ready for the final product."
            : "Finished goods sent to QA.",
        });
      } else {
        toast.success("Step completed");
      }
    },
    onError: (e) => toast.error("Could not complete step", { description: apiError(e) }),
  });

  return (
    <Sheet open={!!row} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
        {row && (
          <>
            <SheetHeader>
              <SheetTitle className="font-mono">{row.order_number} · {row.product}</SheetTitle>
              <SheetDescription>
                {row.customer_order ? `${row.customer_order} for ${row.customer}` : "Make to stock"}
                {row.production_plan_ref ? ` · Plan ${row.production_plan_ref}` : ""} · {row.status_display}
                {!row.is_sub_product ? ` · QA ${row.qa_status}` : ""}
              </SheetDescription>
            </SheetHeader>

            <div className={`mt-3 rounded-md border px-3 py-2 text-xs ${row.is_sub_product
              ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
              : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"}`}>
              {row.is_sub_product
                ? "Sub-product: press Complete on each step. When the last step is completed, the output goes straight into inventory (no QA) and is ready for the final product."
                : "Final product: press Complete on each step. When the last step is completed, the output is sent to QA; after QA passes it becomes finished-goods stock."}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {["scheduled", "material_pending", "approved", "delayed"].includes(row.status) && (
                <Button size="sm" onClick={() => run.mutate(() => startProductionOrder(id))}><Play className="mr-1 h-4 w-4" />Start</Button>
              )}
              {["running", "partially_completed"].includes(row.status) && (
                <Button size="sm" variant="outline" onClick={() => {
                  if (window.confirm("Close this work order short? The remaining planned quantity will not be produced. Units already reported still go through QA.")) {
                    run.mutate(() => closeProductionOrder(id));
                  }
                }}>Close short (under-run)</Button>
              )}
              {row.status !== "completed" && (
                <Button size="sm" variant="outline" onClick={() => run.mutate(() => scheduleOrder(id))}>
                  <Gauge className="mr-1 h-4 w-4" />Schedule
                </Button>
              )}
              {(["production_order", "traveler", "pick_list", "material_requisition"] as DocumentType[]).map((d) => (
                <Button key={d} size="sm" variant="outline" onClick={() => printDoc(d, id)}>
                  <Printer className="mr-1 h-4 w-4" />{d.replace(/_/g, " ")}
                </Button>
              ))}
            </div>

            <Card className="mt-4">
              <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-sm">Operations</CardTitle>
                {isAdmin && row?.status !== "completed" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs border-indigo-300 text-indigo-700 hover:bg-indigo-50 dark:text-indigo-300"
                    title="Admin: run every remaining operation to full quantity in sequence, then report output to QA"
                    onClick={() => {
                      if (window.confirm(`Auto-complete ALL remaining steps for this work order (admin)? Each step is driven to its full planned quantity in sequence, then the output is ${row.is_sub_product ? "added to inventory" : "sent to QA"}.`)) {
                        run.mutate(() => completeAllOperations(id));
                      }
                    }}
                  >
                    Auto-complete all operations
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-2">
                {(ops.data || []).map((op: any) => (
                  <div key={op.id} className="rounded-md border border-border p-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">Op {op.sequence} · {op.name}</span>
                      <StatusBadge code={op.status} label={op.status_display} />
                      <span className="text-muted-foreground">
                        {[op.machine_name, op.manpower_name, op.location].filter(Boolean).join(" · ")}
                      </span>
                      <span className="flex-1" />
                      {["ready", "not_started"].includes(op.status) && (
                        <Button size="sm" variant="outline" className="h-7" onClick={() => run.mutate(() => startOperation(op.id))}>
                          <Play className="mr-1 h-3 w-3" />Start
                        </Button>
                      )}
                      {op.status !== "completed" && (
                        <Button size="sm" variant="outline" className="h-7" onClick={() => setReporting(op)}
                          title="Report a partial quantity, rejects, scrap or rework">
                          Report qty
                        </Button>
                      )}
                      {op.status !== "completed" && (
                        <Button
                          size="sm"
                          className="h-7 bg-emerald-600 text-white hover:bg-emerald-700"
                          disabled={completeStep.isPending}
                          onClick={() => completeStep.mutate(op.id)}
                          title="Finish this step with all units that have reached it"
                        >
                          <CheckCircle2 className="mr-1 h-3 w-3" />Complete
                        </Button>
                      )}
                      {op.status === "in_progress" && (
                        <Button size="sm" variant="ghost" className="h-7" onClick={() => run.mutate(() => pauseOperation(op.id))}>
                          <Pause className="h-3 w-3" />
                        </Button>
                      )}
                      {["paused", "failed", "rework_required"].includes(op.status) && (
                        <Button size="sm" variant="ghost" className="h-7" onClick={() => run.mutate(() => resumeOperation(op.id))}>Resume</Button>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 text-muted-foreground tabular-nums">
                      <span>Planned {fmt(op.planned_quantity)}</span>
                      <span>Done {fmt(op.completed_quantity)}</span>
                      <span>Rejected {fmt(op.rejected_quantity)}</span>
                      <span>Rework {fmt(op.rework_quantity)}</span>
                      <span>Scrap {fmt(op.scrap_quantity)}</span>
                      <span>Worked {fmt(op.worked_minutes)} min of {fmt(op.planned_minutes)}</span>
                      {op.planned_start && <span>Planned {fmtDate(op.planned_start)} → {fmtDate(op.planned_end)}</span>}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  Report partial output {row.is_sub_product ? "(goes straight to inventory)" : "(goes to QA)"}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-end gap-2">
                <div className="flex-1">
                  <Label className="text-xs">Quantity (remaining {fmt(row.remaining_quantity)})</Label>
                  <Input type="number" min={0} value={outputQty} onChange={(e) => setOutputQty(e.target.value)} />
                </div>
                <Button disabled={!outputQty} onClick={() => run.mutate(async () => { await reportOutput(id, Number(outputQty)); setOutputQty(""); })}>
                  <CheckCircle2 className="mr-1 h-4 w-4" />Report output
                </Button>
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Materials · {mats.data?.material_status}</CardTitle>
              </CardHeader>
              <CardContent>
                <table className="w-full text-xs">
                  <thead className="text-muted-foreground">
                    <tr><th className="text-left">Material</th><th className="text-right">Required</th><th className="text-right">Issued</th><th className="text-right">Shortage</th></tr>
                  </thead>
                  <tbody>
                    {(mats.data?.rows || []).map((m: any) => (
                      <tr key={m.id} className="border-t border-border">
                        <td className="py-1">{m.item_name}</td>
                        <td className="text-right tabular-nums">{fmt(m.required_quantity)} {m.unit}</td>
                        <td className="text-right tabular-nums">{fmt(m.consumed_quantity)}</td>
                        <td className={`text-right tabular-nums ${m.shortage_quantity > 0 ? "text-red-600" : ""}`}>{fmt(m.shortage_quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(mats.data?.rows || []).length === 0 && <p className="text-xs text-muted-foreground">Materials are issued when output is reported.</p>}
              </CardContent>
            </Card>

            {cost.data && (
              <Card className="mt-4">
                <CardHeader className="pb-2"><CardTitle className="text-sm">Manufacturing cost (excludes selling price)</CardTitle></CardHeader>
                <CardContent>
                  <table className="w-full text-xs tabular-nums">
                    <thead className="text-muted-foreground"><tr><th className="text-left">Component</th><th className="text-right">Planned</th><th className="text-right">Actual</th></tr></thead>
                    <tbody>
                      {[["Raw material", "raw_material_cost"], ["Operation", "operation_cost"], ["Machine", "machine_cost"],
                        ["Labour", "labour_cost"], ["Overhead", "overhead_cost"], ["Total", "total_cost"], ["Unit cost", "unit_cost"]].map(([l, k]) => (
                        <tr key={k} className="border-t border-border">
                          <td className="py-1">{l}</td>
                          <td className="text-right">{fmt(cost.data.planned[k])}</td>
                          <td className="text-right">{fmt(cost.data.actual[k])}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Standard cost of output {fmt(cost.data.standard_cost_of_output)} · Variance {fmt(cost.data.variance)} ({fmt(cost.data.variance_percent)}%)
                    · Overhead method {cost.data.overhead_method} · basis {cost.data.actual.basis}
                  </p>
                </CardContent>
              </Card>
            )}

            <ReportDialog op={reporting} onClose={() => setReporting(null)} onDone={refresh} />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ReportDialog({ op, onClose, onDone }: { op: any | null; onClose: () => void; onDone: () => void }) {
  const [v, setV] = useState<any>({ good: "", rejected: "", scrap: "", rework: "", minutes: "", scrap_reason: "", complete: false });
  const save = useMutation({
    mutationFn: () => reportOperation(op.id, {
      good: Number(v.good || 0), rejected: Number(v.rejected || 0), scrap: Number(v.scrap || 0),
      rework: Number(v.rework || 0), minutes: v.minutes === "" ? undefined : Number(v.minutes),
      scrap_reason: v.scrap_reason, complete: v.complete,
    }),
    onSuccess: () => { toast.success("Operation updated"); onDone(); onClose(); setV({ good: "", rejected: "", scrap: "", rework: "", minutes: "", scrap_reason: "", complete: false }); },
    onError: (e) => toast.error("Not saved", { description: apiError(e) }),
  });
  return (
    <Dialog open={!!op} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Report Op {op?.sequence} · {op?.name}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {[["good", "Good units"], ["rejected", "Rejected"], ["scrap", "Scrap"], ["rework", "Rework"], ["minutes", "Minutes worked"]].map(([k, l]) => (
            <div key={k}>
              <Label className="text-xs">{l}</Label>
              <Input type="number" min={0} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
            </div>
          ))}
          <div>
            <Label className="text-xs">Scrap reason</Label>
            <Input value={v.scrap_reason} onChange={(e) => setV({ ...v, scrap_reason: e.target.value })} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="complete" checked={v.complete} onCheckedChange={(c) => setV({ ...v, complete: !!c })} />
          <Label htmlFor="complete" className="text-sm">Mark this operation complete</Label>
        </div>
        <DialogFooter><Button onClick={() => save.mutate()} disabled={save.isPending}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Resources (TB-07)
// ---------------------------------------------------------------------------
function Resources() {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery({ queryKey: ["resources"], queryFn: async () => (await getResources()).data });
  const { data: lines = [] } = useQuery({ queryKey: ["lines"], queryFn: async () => (await getProductionLines()).data });
  const empty = { name: "", resource_type: "machine", category: "", skill: "", line: "", hours_per_shift: "", shifts_per_day: "", run_rate_per_hour: "", cost_per_hour: "", units: "1" };
  const [form, setForm] = useState<any>(empty);
  const save = useMutation({
    mutationFn: () => createResource({
      ...form, line: form.line || null,
      hours_per_shift: form.hours_per_shift || null, shifts_per_day: form.shifts_per_day || null,
      run_rate_per_hour: form.run_rate_per_hour || 0, cost_per_hour: form.cost_per_hour || 0, units: form.units || 1,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["resources"] }); setForm(empty); toast.success("Resource added"); },
    onError: (e) => toast.error("Not saved", { description: apiError(e) }),
  });
  const remove = useMutation({
    mutationFn: (id: number) => deleteResource(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["resources"] }),
  });
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Add machine or manpower</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <div><Label className="text-xs">Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div>
            <Label className="text-xs">Type</Label>
            <Select value={form.resource_type} onValueChange={(v) => setForm({ ...form, resource_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="machine">Machine</SelectItem><SelectItem value="manpower">Manpower</SelectItem></SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">{form.resource_type === "machine" ? "Machine type" : "Role"}</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <div>
            <Label className="text-xs">Line</Label>
            <Select value={String(form.line || "")} onValueChange={(v) => setForm({ ...form, line: v })}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>{lines.map((l: any) => <SelectItem key={l.id} value={String(l.id)}>{l.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {form.resource_type === "manpower" && (
            <div><Label className="text-xs">Skill</Label><Input value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value })} /></div>
          )}
          <div><Label className="text-xs">Hours / shift</Label><Input type="number" placeholder="default" value={form.hours_per_shift} onChange={(e) => setForm({ ...form, hours_per_shift: e.target.value })} /></div>
          <div><Label className="text-xs">Shifts / day</Label><Input type="number" placeholder="default" value={form.shifts_per_day} onChange={(e) => setForm({ ...form, shifts_per_day: e.target.value })} /></div>
          <div><Label className="text-xs">Units (machines / people)</Label><Input type="number" value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} /></div>
          {form.resource_type === "machine" && (
            <div><Label className="text-xs">Run rate / hour</Label><Input type="number" value={form.run_rate_per_hour} onChange={(e) => setForm({ ...form, run_rate_per_hour: e.target.value })} /></div>
          )}
          <div><Label className="text-xs">Cost / hour</Label><Input type="number" value={form.cost_per_hour} onChange={(e) => setForm({ ...form, cost_per_hour: e.target.value })} /></div>
          <div className="flex items-end"><Button disabled={!form.name || save.isPending} onClick={() => save.mutate()}><Plus className="mr-1 h-4 w-4" />Add</Button></div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs text-muted-foreground">
              <tr><th className="p-2 text-left">Code</th><th className="text-left">Name</th><th className="text-left">Type</th><th className="text-left">Line</th><th className="text-right">Cost/h</th><th className="text-left pl-3">Status</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((r: any) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="p-2 font-mono text-xs">{r.code}</td>
                  <td>{r.name}<span className="ml-1 text-xs text-muted-foreground">{[r.category, r.skill].filter(Boolean).join(" · ")}</span></td>
                  <td>{r.resource_type === "machine" ? <Cog className="inline h-4 w-4" /> : <Users className="inline h-4 w-4" />} {r.resource_type_display}</td>
                  <td>{r.line_name || "—"}</td>
                  <td className="text-right tabular-nums">{fmt(r.cost_per_hour)}</td>
                  <td className="pl-3"><StatusBadge code={r.status} /></td>
                  <td className="text-right pr-2">
                    <Button size="icon" variant="ghost" onClick={() => remove.mutate(r.id)}><Trash2 className="h-4 w-4" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No resources yet.</p>}
        </CardContent>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Capacity (TB-08)
// ---------------------------------------------------------------------------
function Capacity() {
  const qc = useQueryClient();
  const [days, setDays] = useState(7);
  const { data } = useQuery({ queryKey: ["capacity", days], queryFn: async () => (await getCapacityPlan(days)).data });
  const [plan, setPlan] = useState<any | null>(null);
  const reschedule = useMutation({
    mutationFn: (dryRun: boolean) => scheduleAll(dryRun),
    onSuccess: (res: any) => {
      setPlan(res.data);
      if (!res.data.dry_run) {
        qc.invalidateQueries({ queryKey: ["capacity"] });
        qc.invalidateQueries({ queryKey: ["wip"] });
        toast.success("Schedule saved");
      }
    },
    onError: (e) => toast.error("Scheduling failed", { description: apiError(e) }),
  });
  const all = [...(data?.machines || []), ...(data?.manpower || [])];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Label className="text-sm">Window</Label>
        {[1, 7, 14, 30].map((d) => (
          <Button key={d} size="sm" variant={d === days ? "default" : "outline"} onClick={() => setDays(d)}>{d} day{d > 1 ? "s" : ""}</Button>
        ))}
        <span className="flex-1" />
        <Button size="sm" variant="outline" disabled={reschedule.isPending} onClick={() => reschedule.mutate(true)}>Preview schedule</Button>
        <Button size="sm" disabled={reschedule.isPending} onClick={() => reschedule.mutate(false)}>Reschedule all orders</Button>
      </div>
      {plan && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{plan.dry_run ? "Schedule preview (not saved)" : "Saved schedule"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs">
            {plan.orders.map((o: any) => (
              <div key={o.production_order} className="flex flex-wrap gap-x-3 border-t border-border py-1">
                <span className="font-mono font-semibold">{o.order_number}</span>
                {o.error ? <span className="text-red-600">{o.error}</span> : (
                  <>
                    <span>{fmtDate(o.planned_start)} → {fmtDate(o.planned_end)}</span>
                    <span className="text-muted-foreground">
                      {o.operations.map((op: any) => `Op ${op.sequence} ${fmtDate(op.planned_start)}`).join(" · ")}
                    </span>
                  </>
                )}
              </div>
            ))}
            {plan.orders.length === 0 && <p className="text-muted-foreground">No open orders to schedule.</p>}
          </CardContent>
        </Card>
      )}
      {data && (
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Machine load / available h" value={`${fmt(data.summary.machine_load_hours)} / ${fmt(data.summary.machine_available_hours)}`} icon={Cog} />
          <Stat label="Manpower load / available h" value={`${fmt(data.summary.manpower_load_hours)} / ${fmt(data.summary.manpower_available_hours)}`} icon={Users} />
          <Stat label="Overloaded" value={data.summary.overloaded_resources.length} icon={AlertTriangle} tone={data.summary.overloaded_resources.length ? "bad" : undefined} />
          <Stat label="Max expected delay (days)" value={fmt(data.summary.max_expected_delay_days)} icon={Gauge} />
        </div>
      )}
      <Card>
        <CardContent className="space-y-3 p-4">
          {all.map((r: any) => (
            <div key={r.resource_id}>
              <div className="flex justify-between text-sm">
                <span>{r.name} <span className="text-xs text-muted-foreground">{r.resource_type}</span></span>
                <span className={`tabular-nums ${r.overloaded ? "text-red-600" : ""}`}>
                  {fmt(r.load_hours)} / {fmt(r.available_hours)} h · {fmt(r.utilisation_percent)}%
                </span>
              </div>
              <Progress value={Math.min(r.utilisation_percent, 100)} className="h-2" />
              {r.conflicts.length > 0 && <p className="text-xs text-orange-600">{r.conflicts.join("; ")}</p>}
            </div>
          ))}
          {all.length === 0 && <p className="text-center text-sm text-muted-foreground">Add resources to plan capacity.</p>}
          {(data?.summary.manpower_shortages || []).map((s: string) => <p key={s} className="text-xs text-amber-600">{s}</p>)}
        </CardContent>
      </Card>
      {data && <pre className="whitespace-pre-wrap rounded-md bg-muted/40 p-3 text-xs text-muted-foreground">{data.formula}</pre>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Routing (operation templates per product)
// ---------------------------------------------------------------------------
function Routing() {
  const qc = useQueryClient();
  const { data: recipes = [] } = useQuery({ queryKey: ["recipes"], queryFn: async () => (await getRecipes()).data });
  const { data: resources = [] } = useQuery({ queryKey: ["resources"], queryFn: async () => (await getResources()).data });
  const [recipe, setRecipe] = useState<string>("");
  const { data: steps = [] } = useQuery({
    queryKey: ["routing", recipe], queryFn: async () => (await getRoutingSteps(Number(recipe))).data, enabled: !!recipe,
  });
  const empty = { name: "", machine: "", manpower: "", setup_minutes: "", run_minutes_per_unit: "", cost_per_unit: "", location: "" };
  const [form, setForm] = useState<any>(empty);
  const machines = useMemo(() => resources.filter((r: any) => r.resource_type === "machine"), [resources]);
  const people = useMemo(() => resources.filter((r: any) => r.resource_type === "manpower"), [resources]);
  const add = useMutation({
    mutationFn: () => createRoutingStep({
      recipe: Number(recipe), sequence: (steps.at(-1)?.sequence || 0) + 1, name: form.name, location: form.location,
      machine: form.machine || null, manpower: form.manpower || null,
      setup_minutes: form.setup_minutes || 0, run_minutes_per_unit: form.run_minutes_per_unit || 0, cost_per_unit: form.cost_per_unit || 0,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["routing", recipe] }); setForm(empty); },
    onError: (e) => toast.error("Not saved", { description: apiError(e) }),
  });
  const del = useMutation({ mutationFn: (id: number) => deleteRoutingStep(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["routing", recipe] }) });
  return (
    <div className="space-y-4">
      <div className="max-w-sm">
        <Label className="text-xs">Product recipe</Label>
        <Select value={recipe} onValueChange={setRecipe}>
          <SelectTrigger><SelectValue placeholder="Pick a product" /></SelectTrigger>
          <SelectContent>{recipes.map((r: any) => <SelectItem key={r.id} value={String(r.id)}>{r.product_name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {recipe && (
        <Card>
          <CardContent className="space-y-3 p-4">
            {steps.map((s: any) => (
              <div key={s.id} className="flex items-center gap-2 rounded-md border border-border p-2 text-sm">
                <span className="font-semibold">Op {s.sequence}</span><span>{s.name}</span>
                <span className="text-xs text-muted-foreground">{[s.machine_name, s.manpower_name].filter(Boolean).join(" · ")} · setup {s.setup_minutes} min · {s.run_minutes_per_unit} min/unit</span>
                <span className="flex-1" />
                <Button size="icon" variant="ghost" onClick={() => del.mutate(s.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            {steps.length === 0 && <p className="text-xs text-muted-foreground">No routing: orders use one default "Production" operation.</p>}
            <div className="grid gap-2 sm:grid-cols-4">
              <Input placeholder="Operation name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Select value={form.machine} onValueChange={(v) => setForm({ ...form, machine: v })}>
                <SelectTrigger><SelectValue placeholder="Machine" /></SelectTrigger>
                <SelectContent>{machines.map((m: any) => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={form.manpower} onValueChange={(v) => setForm({ ...form, manpower: v })}>
                <SelectTrigger><SelectValue placeholder="Manpower" /></SelectTrigger>
                <SelectContent>{people.map((m: any) => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}</SelectContent>
              </Select>
              <Input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              <Input type="number" placeholder="Setup minutes" value={form.setup_minutes} onChange={(e) => setForm({ ...form, setup_minutes: e.target.value })} />
              <Input type="number" placeholder="Run minutes / unit" value={form.run_minutes_per_unit} onChange={(e) => setForm({ ...form, run_minutes_per_unit: e.target.value })} />
              <Input type="number" placeholder="Operation cost / unit" value={form.cost_per_unit} onChange={(e) => setForm({ ...form, cost_per_unit: e.target.value })} />
              <Button disabled={!form.name} onClick={() => add.mutate()}><Plus className="mr-1 h-4 w-4" />Add operation</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export function ShopFloorContent() {
  const [open, setOpen] = useState<any | null>(null);
  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold"><Wrench className="h-6 w-6 text-primary" /> Shop Floor Execution</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Where every production order sits, operation by operation. Finished output goes to QA; only QA-approved units become sellable stock.
        </p>
      </div>
      <Tabs defaultValue="wip">
        <TabsList>
          <TabsTrigger value="wip">WIP board</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
          <TabsTrigger value="capacity">Capacity</TabsTrigger>
          <TabsTrigger value="routing">Routing</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="wip" className="mt-4"><WipBoard onOpen={setOpen} /></TabsContent>
        <TabsContent value="resources" className="mt-4"><Resources /></TabsContent>
        <TabsContent value="capacity" className="mt-4"><Capacity /></TabsContent>
        <TabsContent value="routing" className="mt-4"><Routing /></TabsContent>
        <TabsContent value="settings" className="mt-4"><ManufacturingSettingsPanel /></TabsContent>
      </Tabs>
      <OrderSheet row={open} onClose={() => setOpen(null)} />
      <p className="flex items-center gap-1 text-xs text-muted-foreground"><FileText className="h-3 w-3" /> Documents open in a new tab, ready to print or save as PDF.</p>
    </div>
  );
}

export default function ShopFloor() {
  return (
    <MainLayout title="Shop Floor" subtitle="WIP, operations, resources and capacity">
      <div className="mx-auto w-full max-w-6xl p-6">
        <ShopFloorContent />
      </div>
    </MainLayout>
  );
}
