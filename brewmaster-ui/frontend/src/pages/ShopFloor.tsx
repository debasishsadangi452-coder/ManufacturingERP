import { useAuth } from "@/contexts/AuthContext";
import { OrderCostDetail } from "@/components/production/OrderCostDetail";
import { LiveCostTracker } from "@/components/production/LiveCostTracker";
import { MainLayout } from "@/components/layout/MainLayout";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Activity, AlertTriangle, CheckCircle2, ChevronRight, Cog, Factory, FileText, Gauge, Loader2, MoreHorizontal,
  Pause, Play, Plus, Printer, RefreshCw, Search, Trash2, Users, Wrench,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { completeProductionOrder, getProductionLines, getRecipes } from "@/lib/api";
import {
  apiError, closeProductionOrder, createResource, createRoutingStep, deleteResource, deleteRoutingStep,
  getCapacityPlan, getOrderCosting, getOrderOutputs, getOrderMaterials, getOrderOperations, getResources, getRoutingSteps,
  getWipBoard, openDocument, pauseOperation, reportOperation, reportOutput, resumeOperation,
  scheduleAll, scheduleOrder, scheduleUnscheduled, raiseRequisition, startSubProduct, startOperation, startProductionOrder, completeOperation,
  type DocumentType,
} from "@/lib/trackB";
import ManufacturingSettingsPanel from "@/components/shopfloor/ManufacturingSettingsPanel";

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
// Production queue (Shop Floor Execution)
// ---------------------------------------------------------------------------
const DONE_STATUSES = ["completed", "closed", "cancelled"];
const STARTABLE = ["scheduled", "material_pending", "approved", "delayed"];
const RUNNING = ["running", "partially_completed"];
const isOpen = (r: any) => !DONE_STATUSES.includes(r.status);
const isUnscheduled = (r: any) => isOpen(r) && r.is_scheduled === false;
const isShort = (r: any) => isOpen(r) && ["partial", "blocked"].includes(r.material_readiness);
const isToday = (d: any) => !!d && new Date(d).toDateString() === new Date().toDateString();
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const isOverdue = (r: any) => isOpen(r) && (r.delayed || (!!r.due_date && new Date(r.due_date) < startOfToday()));
const pct = (done: any, planned: any) => {
  const p = Number(planned), d = Number(done);
  if (!Number.isFinite(p) || !Number.isFinite(d) || p <= 0) return 0;
  return Math.min(100, Math.max(0, (d / p) * 100));
};
const fmtDay = (d: any) => (d ? new Date(d).toLocaleDateString(undefined, { day: "2-digit", month: "short" }) : "—");
const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
const PRIORITY_CLS: Record<string, string> = {
  urgent: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
  high: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
  normal: "border-border bg-transparent text-muted-foreground",
  low: "border-border bg-transparent text-muted-foreground",
};
const READINESS: Record<string, { label: string; cls: string }> = {
  ready: { label: "Materials ready", cls: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300" },
  partial: { label: "Partially ready", cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300" },
  blocked: { label: "Materials blocked", cls: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300" },
};

// Issues needing attention, each listed once (details live in the expanded view).
function exceptionsOf(r: any): { key: string; text: string; tone: "red" | "amber" | "blue" }[] {
  const out: { key: string; text: string; tone: "red" | "amber" | "blue" }[] = [];
  const short = (r.material_lines || []).filter((l: any) => l.shortage > 0).length;
  if (isShort(r)) out.push({ key: "mat", text: `${short} material${short === 1 ? "" : "s"} short`, tone: r.material_readiness === "blocked" ? "red" : "amber" });
  if (!r.is_sub_product && r.qa_status === "failed") out.push({ key: "qaf", text: "QA failed", tone: "red" });
  else if (!r.is_sub_product && r.qa_pending_quantity > 0) out.push({ key: "qa", text: `${fmt(r.qa_pending_quantity)} ${r.unit} awaiting QA`, tone: "amber" });
  if (isOverdue(r)) out.push({ key: "late", text: "Overdue", tone: "red" });
  if (isOpen(r) && r.bottleneck && r.bottleneck.queue == null) out.push({ key: "hold", text: `${r.bottleneck.operation}: ${r.bottleneck.reason}`, tone: "amber" });
  if (isOpen(r) && !isShort(r) && r.pending_output > 0) out.push({ key: "out", text: "Steps done — output not booked", tone: "blue" });
  return out;
}

// The single next permitted action for an order, from its real state.
function primaryActionOf(r: any): { kind: string; label: string; disabled?: string } | null {
  if (!isOpen(r)) return !r.is_sub_product && r.qa_pending_quantity > 0 ? { kind: "quality", label: "Open Quality" } : null;
  const op = r.current_operation;
  const notStarted = (r.operations_completed || 0) === 0 && (!op || (op.completed_quantity || 0) === 0);
  if (isShort(r) && notStarted) return { kind: "expand", label: "View shortages" };
  if (r.pending_output > 0) return { kind: "finish", label: "Book output", disabled: isShort(r) ? "Materials are short" : undefined };
  if (STARTABLE.includes(r.status)) return { kind: "start", label: "Start production" };
  if (op && ["paused", "failed", "rework_required"].includes(op.status)) return { kind: "resume", label: `Resume step ${op.sequence}` };
  if (op) return { kind: "step", label: `Complete step ${op.sequence}` };
  return { kind: "finish", label: "Complete work order" };
}

function useShopFloorActions(onChanged?: () => void) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const refreshAll = () => {
    ["wip", "ops", "mats", "cost", "outputs", "production-orders", "production-plans", "items"].forEach((k) =>
      qc.invalidateQueries({ queryKey: [k] }));
    onChanged?.();
  };
  const m = useMutation({
    mutationFn: async ({ kind, row }: { kind: string; row: any }) => {
      if (kind === "start") return startProductionOrder(row.id);
      if (kind === "resume") return resumeOperation(row.current_operation.id);
      if (kind === "step") return completeOperation(row.current_operation.id);
      if (kind === "finish") return completeProductionOrder(row.id);
      throw new Error("Unsupported action");
    },
    onSuccess: (res: any, { kind, row }) => {
      refreshAll();
      const note = res?.data?.output_note;
      if (note) return toast.warning("Step completed", { description: note });
      if (kind === "finish") return toast.success("Work order completed", { description: res?.data?.status });
      if (kind === "start") return toast.success(`${row.order_number} started`);
      if (res?.data?.order_status === "completed") {
        return toast.success("Work order finished", { description: row.is_sub_product ? "Sub-product added to inventory." : "Output sent to QA." });
      }
      toast.success("Saved");
    },
    onError: (e) => toast.error("Action not completed", { description: apiError(e) }),
  });
  const requisition = useMutation({
    mutationFn: (row: any) => raiseRequisition(row.id),
    onSuccess: (res: any) => {
      qc.invalidateQueries({ queryKey: ["requisitions"] });
      const d = res?.data || {};
      if (d.created) toast.success(d.message, { description: "Procurement can now approve it and order the materials." });
      else toast.info(d.message || "Nothing to request");
    },
    onError: (e) => toast.error("Could not raise requisition", { description: apiError(e) }),
  });
  const subProduct = useMutation({
    mutationFn: ({ row, itemId }: { row: any; itemId: number }) => startSubProduct(row.id, itemId),
    onSuccess: (res: any) => { refreshAll(); toast.success(res?.data?.message || "Sub-product started"); },
    onError: (e) => toast.error("Could not start sub-product", { description: apiError(e) }),
  });
  const run = (kind: string, row: any) => {
    if (kind === "quality") return navigate("/quality");
    if (kind === "finish") {
      const where = row.is_sub_product ? "added to inventory" : "sent to QA";
      if (!window.confirm(`Complete ${row.order_number}? All remaining steps will be finished and the output ${where}.`)) return;
    }
    m.mutate({ kind, row });
  };
  const busyFor = (id: number) => m.isPending && m.variables?.row?.id === id;
  return { run, busyFor, refreshAll, navigate, requisition, subProduct };
}

type View = "open" | "ready" | "progress" | "blocked" | "unscheduled" | "today" | "all";

function WipBoard({ onOpen }: { onOpen: (row: any) => void }) {
  const { data: rows = [], isLoading, isError, refetch, isFetching, dataUpdatedAt } = useQuery({
    queryKey: ["wip", "all"],
    queryFn: async () => (await getWipBoard({ include_completed: "1" })).data,
    refetchInterval: 15000,
  });
  const actions = useShopFloorActions();
  const [view, setView] = useState<View>("open");
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [readiness, setReadiness] = useState("all");
  const [priority, setPriority] = useState("all");
  const [line, setLine] = useState("all");
  const [product, setProduct] = useState("all");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sort, setSort] = useState("due");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const qc = useQueryClient();
  const autoSchedule = useMutation({
    mutationFn: () => scheduleUnscheduled(),
    onSuccess: (res: any) => {
      qc.invalidateQueries({ queryKey: ["wip"] });
      qc.invalidateQueries({ queryKey: ["production-orders"] });
      const { scheduled = [], failed = [] } = res?.data || {};
      if (failed.length) toast.warning(`${scheduled.length} scheduled, ${failed.length} could not be placed`, { description: failed.join(", ") });
      else toast.success(`${scheduled.length} work order${scheduled.length === 1 ? "" : "s"} scheduled`);
    },
    onError: (e) => toast.error("Could not schedule", { description: apiError(e) }),
  });

  const kpi = useMemo(() => ({
    ready: rows.filter((r: any) => isOpen(r) && STARTABLE.includes(r.status) && r.material_readiness === "ready").length,
    progress: rows.filter((r: any) => RUNNING.includes(r.status)).length,
    blocked: rows.filter(isShort).length,
    unscheduled: rows.filter(isUnscheduled).length,
    today: rows.filter((r: any) => r.status === "completed" && isToday(r.actual_completion)).length,
    open: rows.filter(isOpen).length,
  }), [rows]);

  const inView = (r: any) => ({
    open: isOpen(r),
    ready: isOpen(r) && STARTABLE.includes(r.status) && r.material_readiness === "ready",
    progress: RUNNING.includes(r.status),
    blocked: isShort(r),
    unscheduled: isUnscheduled(r),
    today: r.status === "completed" && isToday(r.actual_completion),
    all: true,
  } as Record<View, boolean>)[view];

  const products = useMemo(() => Array.from(new Set(rows.map((r: any) => r.product))).sort() as string[], [rows]);
  const lines = useMemo(() => Array.from(new Set(rows.map((r: any) => r.line).filter(Boolean))).sort() as string[], [rows]);
  const needle = q.trim().toLowerCase();
  const passes = (r: any) =>
    inView(r)
    && (!needle || [r.order_number, r.product, r.customer_order, r.customer, r.production_plan_ref]
      .some((v) => v && String(v).toLowerCase().includes(needle)))
    && (type === "all" || (type === "sub") === !!r.is_sub_product)
    && (readiness === "all" || r.material_readiness === readiness)
    && (priority === "all" || r.priority === priority)
    && (line === "all" || r.line === line)
    && (product === "all" || r.product === product)
    && (!overdueOnly || isOverdue(r));
  const sorter = (a: any, b: any) => {
    if (sort === "priority") return (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
    if (sort === "progress") return pct(b.completed_quantity, b.planned_quantity) - pct(a.completed_quantity, a.planned_quantity);
    if (sort === "number") return String(a.order_number).localeCompare(String(b.order_number));
    if (sort === "newest") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sort === "oldest") return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    const da = a.due_date || a.planned_end, db = b.due_date || b.planned_end;
    return (da ? new Date(da).getTime() : Infinity) - (db ? new Date(db).getTime() : Infinity);
  };

  const filtered = rows.filter(passes).sort(sorter);
  // Each final product with the sub-products of the same customer order.
  const finals = filtered.filter((r: any) => !r.is_sub_product);
  const subs = filtered.filter((r: any) => r.is_sub_product);
  const used = new Set<number>();
  const groups = finals.map((f: any) => {
    const kids = f.customer_order_id ? subs.filter((s: any) => s.customer_order_id === f.customer_order_id) : [];
    kids.forEach((k: any) => used.add(k.id));
    return { f, kids };
  });
  const loose = subs.filter((s: any) => !used.has(s.id));
  const filtersOn = q || type !== "all" || readiness !== "all" || priority !== "all" || line !== "all" || product !== "all" || overdueOnly || view !== "open";
  const reset = () => { setQ(""); setType("all"); setReadiness("all"); setPriority("all"); setLine("all"); setProduct("all"); setOverdueOnly(false); setView("open"); };
  const toggle = (id: number) => setExpanded((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const rowProps = { onOpen, actions, expanded, toggle };

  return (
    <div className="space-y-4">
      {/* KPIs — click to filter the queue */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
        <KpiTile label="Ready to start" value={kpi.ready} active={view === "ready"} onClick={() => setView(view === "ready" ? "open" : "ready")} icon={Play} />
        <KpiTile label="In progress" value={kpi.progress} active={view === "progress"} onClick={() => setView(view === "progress" ? "open" : "progress")} icon={Activity} tone="blue" />
        <KpiTile label="Blocked (materials)" value={kpi.blocked} active={view === "blocked"} onClick={() => setView(view === "blocked" ? "open" : "blocked")} icon={AlertTriangle} tone={kpi.blocked ? "amber" : undefined} />
        <KpiTile label="Not scheduled" value={kpi.unscheduled} active={view === "unscheduled"} onClick={() => setView(view === "unscheduled" ? "open" : "unscheduled")} icon={Gauge} tone={kpi.unscheduled ? "amber" : undefined} />
        <KpiTile label="Completed today" value={kpi.today} active={view === "today"} onClick={() => setView(view === "today" ? "open" : "today")} icon={CheckCircle2} tone="green" />
        <KpiTile label="Active work orders" value={kpi.open} active={view === "open"} onClick={() => setView("open")} icon={Factory} />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, product, customer order…" className="h-9 pl-8" aria-label="Search production orders" />
        </div>
        <FilterSelect value={view} onChange={(v) => setView(v as View)} label="View" options={[["open", "Open orders"], ["ready", "Ready to start"], ["progress", "In progress"], ["blocked", "Blocked"], ["unscheduled", "Not scheduled"], ["today", "Completed today"], ["all", "All, incl. completed"]]} />
        <FilterSelect value={type} onChange={setType} label="Type" options={[["all", "All types"], ["final", "Final products"], ["sub", "Sub-products"]]} />
        <FilterSelect value={readiness} onChange={setReadiness} label="Materials" options={[["all", "All materials"], ["ready", "Ready"], ["partial", "Partially ready"], ["blocked", "Blocked"]]} />
        <FilterSelect value={priority} onChange={setPriority} label="Priority" options={[["all", "All priorities"], ["urgent", "Urgent"], ["high", "High"], ["normal", "Normal"], ["low", "Low"]]} />
        {products.length > 1 && <FilterSelect value={product} onChange={setProduct} label="Product" options={[["all", "All products"], ...products.map((p) => [p, p] as [string, string])]} />}
        {lines.length > 0 && <FilterSelect value={line} onChange={setLine} label="Work center" options={[["all", "All work centers"], ...lines.map((l) => [l, l] as [string, string])]} />}
        <label className="flex h-9 items-center gap-2 rounded-md border border-border px-2 text-sm">
          <Checkbox checked={overdueOnly} onCheckedChange={(v) => setOverdueOnly(!!v)} aria-label="Overdue only" /> Overdue
        </label>
        <FilterSelect value={sort} onChange={setSort} label="Sort" options={[["due", "Sort: due date"], ["priority", "Sort: priority"], ["progress", "Sort: progress"], ["number", "Sort: order no."], ["newest", "Sort: newest created"], ["oldest", "Sort: oldest created"]]} />
        {filtersOn && <Button variant="ghost" size="sm" className="h-9" onClick={reset}>Reset</Button>}
        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <span>{dataUpdatedAt ? `Updated ${new Date(dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</span>
          <Button variant="outline" size="sm" className="h-9" onClick={() => refetch()} disabled={isFetching} aria-label="Refresh">
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {kpi.unscheduled > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <span><b>{kpi.unscheduled}</b> work order{kpi.unscheduled === 1 ? " is" : "s are"} not scheduled yet — no start time has been given.</span>
          <Button size="sm" variant="outline" className="h-7 text-xs" disabled={autoSchedule.isPending} onClick={() => autoSchedule.mutate()}>
            {autoSchedule.isPending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Gauge className="mr-1 h-3.5 w-3.5" />}
            Schedule all in next free slots
          </Button>
          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setView("unscheduled"); setSort("newest"); }}>Show them</Button>
        </div>
      )}

      {/* Queue */}
      {isLoading ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-lg border border-border bg-muted/40" />)}</div>
      ) : isError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
          Couldn't load the production queue. <Button variant="link" className="h-auto p-0" onClick={() => refetch()}>Try again</Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-10 text-center">
          <p className="text-sm font-medium">{rows.length === 0 ? "No work orders yet" : "No work orders match these filters"}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {rows.length === 0 ? "Create one from Production → Production Plan Orders." : "Change or reset the filters to see more."}
          </p>
          {filtersOn && rows.length > 0 && <Button variant="outline" size="sm" className="mt-3" onClick={reset}>Reset filters</Button>}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">{filtered.length} work order{filtered.length === 1 ? "" : "s"} · sub-products are listed under the final product they feed</p>
          {groups.map(({ f, kids }: any) => (
            <div key={f.id} className="overflow-hidden rounded-lg border border-border bg-card">
              <QueueRow row={f} {...rowProps} />
              {kids.map((k: any) => (
                <div key={k.id} className="border-t border-border bg-muted/20 pl-4 sm:pl-8">
                  <QueueRow row={k} nested {...rowProps} />
                </div>
              ))}
            </div>
          ))}
          {loose.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="border-b border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground">Sub-products without a final-product order in this view</div>
              {loose.map((k: any, i: number) => (
                <div key={k.id} className={i ? "border-t border-border" : ""}><QueueRow row={k} {...rowProps} /></div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function KpiTile({ label, value, active, onClick, icon: Icon, tone }: {
  label: string; value: number; active: boolean; onClick: () => void; icon: any; tone?: "blue" | "amber" | "green";
}) {
  const ic = tone === "blue" ? "text-blue-600" : tone === "amber" ? "text-amber-600" : tone === "green" ? "text-emerald-600" : "text-muted-foreground";
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 text-left transition hover:bg-muted/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? "border-primary ring-1 ring-primary" : "border-border"}`}>
      <Icon className={`h-4 w-4 shrink-0 ${ic}`} aria-hidden />
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold tabular-nums leading-tight">{value}</p>
      </div>
    </button>
  );
}

function FilterSelect({ value, onChange, label, options }: { value: string; onChange: (v: string) => void; label: string; options: [string, string][] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-auto min-w-[130px] text-sm" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent className="z-[200]">
        {options.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function QueueRow({ row: r, nested, onOpen, actions, expanded, toggle }: {
  row: any; nested?: boolean; onOpen: (row: any) => void; actions: ReturnType<typeof useShopFloorActions>;
  expanded: Set<number>; toggle: (id: number) => void;
}) {
  const open = expanded.has(r.id);
  const issues = exceptionsOf(r);
  const primary = primaryActionOf(r);
  const busy = actions.busyFor(r.id);
  const progress = pct(r.completed_quantity, r.planned_quantity);
  const short = isShort(r);
  const shortLines = (r.material_lines || []).filter((l: any) => l.shortage > 0);
  const toneCls = { red: "text-red-700 dark:text-red-300", amber: "text-amber-700 dark:text-amber-300", blue: "text-blue-700 dark:text-blue-300" };

  return (
    <div className="px-3 py-2.5">
      {/* A. identification */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <button type="button" onClick={() => toggle(r.id)} aria-expanded={open} aria-label={open ? "Collapse" : "Expand"}
          className="rounded p-0.5 text-muted-foreground hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronRight className={`h-4 w-4 transition-transform ${open ? "rotate-90" : ""}`} />
        </button>
        <span className="font-mono text-sm font-semibold">{r.order_number}</span>
        <span className="text-sm font-medium">{r.product}</span>
        <span className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">{r.is_sub_product ? "Sub-product" : "Final product"}</span>
        {!nested && r.customer_order && <span className="text-xs text-muted-foreground">{r.customer_order} · {r.customer}</span>}
        {r.priority && r.priority !== "normal" && (
          <span className={`rounded border px-1.5 py-0.5 text-[11px] font-medium capitalize ${PRIORITY_CLS[r.priority] || PRIORITY_CLS.normal}`}>{r.priority} priority</span>
        )}
        <span className="flex-1" />
        <span className={`text-xs ${isOverdue(r) ? "font-medium text-red-700 dark:text-red-300" : "text-muted-foreground"}`}>
          {r.due_date ? `Due ${fmtDay(r.due_date)}` : r.planned_end ? `Plan end ${fmtDay(r.planned_end)}` : ""}
        </span>
        {isUnscheduled(r) ? (
          <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">Not scheduled</span>
        ) : r.planned_start && !r.start_time ? (
          <span className="text-xs text-muted-foreground">Starts {fmtDate(r.planned_start)}</span>
        ) : null}
        {r.created_at && <span className="text-[11px] text-muted-foreground" title="Created">Created {fmtDay(r.created_at)}</span>}
        <StatusBadge code={r.status} label={r.status_display} />
      </div>

      {/* B/C. summary + progress */}
      <div className="mt-2 grid gap-2 pl-7 text-xs sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)_auto] sm:items-center">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
          <span>Planned <b className="font-medium text-foreground tabular-nums">{fmt(r.planned_quantity)}</b></span>
          <span>Completed <b className="font-medium text-foreground tabular-nums">{fmt(r.completed_quantity)}</b></span>
          <span>Remaining <b className="font-medium text-foreground tabular-nums">{fmt(r.remaining_quantity)}</b> {r.unit}</span>
          <span>
            {isOpen(r)
              ? (r.current_operation ? `Step ${r.current_operation.sequence}/${r.operations_total} · ${r.current_operation.name}` : "All steps done")
              : (r.is_sub_product ? "Done · in inventory" : "Done · sent to QA")}
            {isOpen(r) && r.line ? ` · ${r.line}` : ""}
          </span>
        </div>
        <div className="flex items-center gap-2" title={`${fmt(r.completed_quantity)} of ${fmt(r.planned_quantity)} ${r.unit} completed`}>
          <Progress value={progress} className="h-1.5" aria-label="Completed quantity" />
          <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">{Math.round(progress)}%</span>
        </div>
        {isOpen(r) && r.material_readiness && (
          <span className={`inline-flex w-fit items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${READINESS[r.material_readiness].cls}`}>
            {READINESS[r.material_readiness].label}
          </span>
        )}
      </div>

      {/* D/E. exceptions + actions */}
      <div className="mt-2 flex flex-wrap items-center gap-2 pl-7">
        <div className="min-w-0 flex-1 text-xs">
          {issues.length > 0 ? (
            <span className="inline-flex flex-wrap items-center gap-x-2">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden />
              <span className="font-medium">{issues.length} issue{issues.length === 1 ? "" : "s"}:</span>
              {issues.map((i, n) => <span key={i.key} className={toneCls[i.tone]}>{i.text}{n < issues.length - 1 ? " ·" : ""}</span>)}
            </span>
          ) : isOpen(r) ? <span className="text-muted-foreground">No issues</span> : null}
        </div>
        {primary && (
          <Button size="sm" className="h-8"
            disabled={busy || !!primary.disabled}
            title={primary.disabled}
            onClick={() => (primary.kind === "expand" ? toggle(r.id) : actions.run(primary.kind, r))}>
            {busy ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : null}{primary.label}
          </Button>
        )}
        {isOpen(r) && primary?.kind !== "finish" && (
          <Button size="sm" variant="outline" className="h-8" disabled={busy || short}
            title={short ? "Materials are short — see the shortage list" : "Finish every remaining step and book the output"}
            onClick={() => actions.run("finish", r)}>
            Complete work order
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost" className="h-8 w-8 p-0" aria-label="More actions"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="z-[200]">
            <DropdownMenuItem onClick={() => onOpen(r)}>Open details</DropdownMenuItem>
            <DropdownMenuItem onClick={() => printDoc("traveler", r.id)}>Print work ticket</DropdownMenuItem>
            <DropdownMenuItem onClick={() => printDoc("pick_list", r.id)}>Print pick list</DropdownMenuItem>
            {short && <DropdownMenuItem onClick={() => actions.requisition.mutate(r)}>Raise purchase requisition</DropdownMenuItem>}
            {short && <DropdownMenuItem onClick={() => actions.navigate("/procurement")}>Go to Procurement</DropdownMenuItem>}
            {short && shortLines.some((l: any) => l.held_at_qc > 0) && <DropdownMenuItem onClick={() => actions.navigate("/quality")}>Approve incoming QC</DropdownMenuItem>}
            {!r.is_sub_product && <DropdownMenuItem onClick={() => actions.navigate("/quality")}>Go to Quality</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Expanded: details of each issue */}
      {open && (
        <div className="mt-3 space-y-3 pl-7">
          {shortLines.length > 0 ? (
            <>
              <ShortageTable lines={shortLines} row={r} actions={actions} />
              <Button size="sm" variant="outline" className="h-8" disabled={actions.requisition.isPending} onClick={() => actions.requisition.mutate(r)}
                title="Ask Procurement to buy the pending materials">
                {actions.requisition.isPending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : null}Raise purchase requisition
              </Button>
            </>
          ) : isOpen(r) ? (
            <p className="text-xs text-muted-foreground">All {r.component_count} components are available for the remaining quantity.</p>
          ) : null}
          {!r.is_sub_product && (r.qa_pending_quantity > 0 || r.qa_accepted_quantity > 0) && (
            <p className="text-xs text-muted-foreground">
              Quality: {fmt(r.qa_accepted_quantity)} accepted · {fmt(r.qa_pending_quantity)} awaiting inspection · status {r.qa_status}
            </p>
          )}
          {r.bottleneck && <p className="text-xs text-muted-foreground">Bottleneck: {r.bottleneck.operation} — {r.bottleneck.reason}</p>}
          <Button size="sm" variant="link" className="h-auto p-0 text-xs" onClick={() => onOpen(r)}>Open full details →</Button>
        </div>
      )}
    </div>
  );
}

function ShortageTable({ lines, row, actions }: { lines: any[]; row: any; actions: ReturnType<typeof useShopFloorActions> }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full min-w-[640px] text-xs">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            <th className="px-2 py-1.5 text-left font-medium">Code</th>
            <th className="px-2 py-1.5 text-left font-medium">Material</th>
            <th className="px-2 py-1.5 text-right font-medium">Still needed</th>
            <th className="px-2 py-1.5 text-right font-medium" title="Free physical stock. Stock already reserved for other orders is not included.">On hand</th>
            <th className="px-2 py-1.5 text-right font-medium" title="Already issued to this order">Issued here</th>
            <th className="px-2 py-1.5 text-right font-medium">Short</th>
            <th className="px-2 py-1.5 text-left font-medium">Where it is / next step</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.item_id} className="border-t border-border">
              <td className="px-2 py-1.5 font-mono text-muted-foreground">{l.sku || "—"}</td>
              <td className="px-2 py-1.5">{l.name}</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{fmt(l.needed)} {l.unit}</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{fmt(l.on_hand)}</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{fmt(l.issued)}</td>
              <td className="px-2 py-1.5 text-right font-medium tabular-nums text-red-700 dark:text-red-300">{fmt(l.shortage)}</td>
              <td className="px-2 py-1.5 text-muted-foreground">
                {l.is_sub_product ? (
                  l.sub_work_order ? <span>Sub-product work order {l.sub_work_order.order_number} · {l.sub_work_order.status}</span>
                  : (
                    <span className="flex flex-wrap items-center gap-2">
                      Sub-product — not started
                      <Button size="sm" variant="outline" className="h-7 text-xs" disabled={actions.subProduct.isPending}
                        onClick={() => actions.subProduct.mutate({ row, itemId: l.item_id })}>
                        {actions.subProduct.isPending ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : null}Start sub-product production
                      </Button>
                    </span>
                  )
                )
                  : l.held_at_qc > 0 ? `${fmt(l.held_at_qc)} ${l.unit} received, awaiting incoming QC`
                  : l.on_order > 0 ? `${fmt(l.on_order)} ${l.unit} on order${l.expected_receipt ? `, expected ${fmtDay(l.expected_receipt)}` : ""}`
                  : "Not on order — raise a purchase requisition"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
function Section({ title, children, right }: { title: string; children: any; right?: any }) {
  return (
    <section className="border-t border-border px-5 py-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: any }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="truncate text-sm">{value ?? "—"}</p>
    </div>
  );
}

function OrderSheet({ row: initial, onClose }: { row: any | null; onClose: () => void }) {
  const { user } = useAuth();
  const id = initial?.id;
  // Keep the panel in sync with the queue (it refreshes every 15 s and after actions).
  const { data: board = [] } = useQuery({
    queryKey: ["wip", "all"],
    queryFn: async () => (await getWipBoard({ include_completed: "1" })).data,
    enabled: !!id,
  });
  const row = (id && board.find((r: any) => r.id === id)) || initial;
  const ops = useQuery({ queryKey: ["ops", id], queryFn: async () => (await getOrderOperations(id)).data, enabled: !!id });
  const outputs = useQuery({ queryKey: ["outputs", id], queryFn: async () => (await getOrderOutputs(id)).data, enabled: !!id });
  const cost = useQuery({
    queryKey: ["cost", id], queryFn: async () => (await getOrderCosting(id)).data, enabled: !!id,
    refetchInterval: initial && RUNNING.includes(initial.status) ? 10000 : false,
  });
  const actions = useShopFloorActions();
  const qc = useQueryClient();
  const [reporting, setReporting] = useState<any | null>(null);
  const [moreFor, setMoreFor] = useState<number | null>(null);
  const [outputQty, setOutputQty] = useState("");
  const refresh = () => ["wip", "ops", "outputs", "cost"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
  const simple = useMutation({
    mutationFn: (fn: () => Promise<any>) => fn(),
    onSuccess: () => { refresh(); toast.success("Saved"); },
    onError: (e) => toast.error("Not saved", { description: apiError(e) }),
  });
  const stepDone = useMutation({
    mutationFn: (opId: number) => completeOperation(opId),
    onSuccess: (res: any) => {
      refresh();
      const note = res?.data?.output_note;
      if (note) toast.warning("Step completed", { description: note });
      else if (res?.data?.order_status === "completed") toast.success("Work order finished", { description: row?.is_sub_product ? "Sub-product added to inventory." : "Output sent to QA." });
      else toast.success("Step completed");
    },
    onError: (e) => toast.error("Could not complete step", { description: apiError(e) }),
  });

  if (!row) return <Sheet open={false} onOpenChange={() => onClose()}><SheetContent /></Sheet>;
  const steps: any[] = ops.data || [];
  const current = steps.find((s) => s.status !== "completed");
  const primary = primaryActionOf(row);
  const busy = actions.busyFor(row.id);
  const short = isShort(row);
  const lines: any[] = row.material_lines || [];
  const firstStepBlocked = short && (row.operations_completed || 0) === 0;
  const issues = exceptionsOf(row);
  const progress = pct(row.completed_quantity, row.planned_quantity);

  return (
    <Sheet open={!!initial} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-2xl">
        {/* Sticky identity + primary action */}
        <div className="sticky top-0 z-10 border-b border-border bg-background/95 px-5 py-3 backdrop-blur">
          <SheetHeader className="space-y-1 text-left">
            <SheetTitle className="flex flex-wrap items-center gap-2 pr-8 text-base">
              <span className="font-mono">{row.order_number}</span>
              <span className="font-medium">{row.product}</span>
              <StatusBadge code={row.status} label={row.status_display} />
            </SheetTitle>
            <SheetDescription className="text-xs">
              {row.is_sub_product ? "Sub-product — output goes straight into inventory (no QA)." : "Final product — output goes to QA before it becomes stock."}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-2 flex flex-wrap gap-2">
            {primary && primary.kind !== "expand" && (
              <Button size="sm" disabled={busy || !!primary.disabled} title={primary.disabled} onClick={() => actions.run(primary.kind, row)}>
                {busy ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : null}{primary.label}
              </Button>
            )}
            {short && (
              <Button size="sm" variant="outline" disabled={actions.requisition.isPending} onClick={() => actions.requisition.mutate(row)}
                title="Ask Procurement to buy the pending materials">Raise purchase requisition</Button>
            )}
            {isOpen(row) && primary?.kind !== "finish" && (
              <Button size="sm" variant="outline" disabled={busy || short}
                title={short ? "Materials are short — see Materials below" : "Finish every remaining step and book the output"}
                onClick={() => actions.run("finish", row)}>
                Complete work order
              </Button>
            )}
          </div>
        </div>

        {/* 1. Overview */}
        <Section title="Overview">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Type" value={row.is_sub_product ? "Sub-product" : "Final product"} />
            <Field label="Customer order" value={row.customer_order ? `${row.customer_order} · ${row.customer}` : "Make to stock"} />
            <Field label="Plan" value={row.production_plan_ref || "—"} />
            <Field label="Priority" value={<span className="capitalize">{row.priority || "normal"}</span>} />
            <Field label="Due date" value={row.due_date ? fmtDay(row.due_date) : "—"} />
            <Field label="Expected completion" value={row.expected_completion ? fmtDate(row.expected_completion) : "—"} />
            <Field label="Work center" value={row.line || "—"} />
            <Field label="Started" value={row.start_time ? fmtDate(row.start_time) : "Not started"} />
            <Field label="Completed" value={row.actual_completion ? fmtDate(row.actual_completion) : "—"} />
          </div>
          {issues.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs">
              {issues.map((i) => (
                <li key={i.key} className="flex items-center gap-1.5">
                  <AlertTriangle className={`h-3.5 w-3.5 ${i.tone === "red" ? "text-red-600" : i.tone === "amber" ? "text-amber-600" : "text-blue-600"}`} aria-hidden />
                  {i.text}
                </li>
              ))}
            </ul>
          )}
        </Section>

        {/* 2–3. Quantities and progress */}
        <Section title="Quantities & progress">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Planned" value={`${fmt(row.planned_quantity)} ${row.unit}`} />
            <Field label="Completed (booked)" value={`${fmt(row.completed_quantity)} ${row.unit}`} />
            <Field label="Remaining" value={`${fmt(row.remaining_quantity)} ${row.unit}`} />
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <Progress value={progress} className="h-1.5" aria-label="Completed quantity" />
            <span className="w-24 shrink-0 text-right tabular-nums text-muted-foreground">{Math.round(progress)}% · {row.operations_completed}/{row.operations_total} steps</span>
          </div>
          {(row.rejected_quantity > 0 || row.rework_quantity > 0 || row.scrap_quantity > 0) && (
            <p className="mt-2 text-xs text-muted-foreground">Rejected {fmt(row.rejected_quantity)} · Rework {fmt(row.rework_quantity)} · Scrap {fmt(row.scrap_quantity)}</p>
          )}
        </Section>

        {/* 4. Materials */}
        <Section title="Materials" right={isOpen(row) && row.material_readiness ? (
          <span className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${READINESS[row.material_readiness].cls}`}>{READINESS[row.material_readiness].label}</span>
        ) : null}>
          {!isOpen(row) ? (
            <p className="text-xs text-muted-foreground">Order is closed; materials were issued when output was booked.</p>
          ) : lines.length === 0 ? (
            <p className="text-xs text-muted-foreground">No components to issue for the remaining quantity.</p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-md border border-border">
                <table className="w-full min-w-[560px] text-xs">
                  <thead className="bg-muted/50 text-muted-foreground">
                    <tr>
                      <th className="px-2 py-1.5 text-left font-medium">Code</th>
                      <th className="px-2 py-1.5 text-left font-medium">Material</th>
                      <th className="px-2 py-1.5 text-right font-medium">Required</th>
                      <th className="px-2 py-1.5 text-right font-medium">Issued</th>
                      <th className="px-2 py-1.5 text-right font-medium" title="Free physical stock; stock reserved for other orders is not included">On hand</th>
                      <th className="px-2 py-1.5 text-right font-medium">Short</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...lines].sort((a, b) => b.shortage - a.shortage).map((l) => (
                      <tr key={l.item_id} className="border-t border-border">
                        <td className="px-2 py-1.5 font-mono text-muted-foreground">{l.sku || "—"}</td>
                        <td className="px-2 py-1.5">{l.name}{l.is_sub_product ? <span className="ml-1 text-[10px] text-muted-foreground">(sub-product)</span> : null}</td>
                        <td className="px-2 py-1.5 text-right tabular-nums">{fmt(l.required)} {l.unit}</td>
                        <td className="px-2 py-1.5 text-right tabular-nums">{fmt(l.issued)}</td>
                        <td className="px-2 py-1.5 text-right tabular-nums">{fmt(l.on_hand)}</td>
                        <td className={`px-2 py-1.5 text-right tabular-nums ${l.shortage > 0 ? "font-medium text-red-700 dark:text-red-300" : "text-muted-foreground"}`}>{l.shortage > 0 ? fmt(l.shortage) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {short && (
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {lines.filter((l) => l.shortage > 0).map((l) => (
                    <p key={l.item_id}>
                      <b className="font-medium text-foreground">{l.name}:</b>{" "}
                      {l.is_sub_product ? "make the sub-product first (its work order is listed under this order)."
                        : l.held_at_qc > 0 ? `${fmt(l.held_at_qc)} ${l.unit} received and waiting for incoming QC — approve it in Quality.`
                        : l.on_order > 0 ? `${fmt(l.on_order)} ${l.unit} on order${l.expected_receipt ? `, expected ${fmtDay(l.expected_receipt)}` : ""} — receive it in Procurement.`
                        : "not on order — raise a purchase requisition."}
                    </p>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => actions.navigate("/quality")}>Quality</Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => actions.navigate("/procurement")}>Procurement</Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => actions.navigate("/inventory")}>Inventory</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </Section>

        {/* 5–6. Operations */}
        <Section title="Operations">
          {ops.isLoading ? <p className="text-xs text-muted-foreground">Loading steps…</p> : (
            <ol className="space-y-2">
              {steps.map((op) => {
                const isDone = op.status === "completed";
                const isCurrent = !!current && op.id === current.id && isOpen(row);
                const blocked = isCurrent && firstStepBlocked && op.sequence === steps[0]?.sequence;
                return (
                  <li key={op.id} className={`rounded-md border px-3 py-2 text-sm ${isCurrent ? "border-blue-300 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/20" : "border-border"}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${isDone ? "bg-emerald-600 text-white" : isCurrent ? "bg-blue-600 text-white" : "bg-muted text-muted-foreground"}`}>
                        {isDone ? "✓" : op.sequence}
                      </span>
                      <span className="font-medium">{op.name}</span>
                      <span className="text-xs text-muted-foreground">{[op.machine_name, op.manpower_name || op.operator].filter(Boolean).join(" · ")}</span>
                      <span className="flex-1" />
                      <span className="text-xs tabular-nums text-muted-foreground">{fmt(op.completed_quantity)} / {fmt(op.planned_quantity)}</span>
                      <span className="text-xs text-muted-foreground">{isDone ? "Done" : isCurrent ? op.status_display : "Waiting"}</span>
                      {isCurrent && (
                        <>
                          {["paused", "failed", "rework_required"].includes(op.status) ? (
                            <Button size="sm" className="h-7" disabled={simple.isPending} onClick={() => simple.mutate(() => resumeOperation(op.id))}>Resume</Button>
                          ) : (
                            <Button size="sm" className="h-7" disabled={stepDone.isPending || blocked}
                              title={blocked ? "Materials are short — this step can't start yet" : "Finish this step with all units that reached it"}
                              onClick={() => stepDone.mutate(op.id)}>
                              {stepDone.isPending ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : null}Complete step
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" className="h-7 text-xs" aria-expanded={moreFor === op.id}
                            onClick={() => setMoreFor(moreFor === op.id ? null : op.id)}>
                            {moreFor === op.id ? "Less" : "More"}
                          </Button>
                        </>
                      )}
                    </div>
                    {isCurrent && moreFor === op.id && (
                      <div className="mt-2 flex flex-wrap gap-2 border-t border-border pt-2">
                        {["ready", "not_started"].includes(op.status) && (
                          <Button size="sm" variant="outline" className="h-7" disabled={blocked || simple.isPending}
                            onClick={() => simple.mutate(() => startOperation(op.id))}>
                            <Play className="mr-1 h-3 w-3" />Start timer
                          </Button>
                        )}
                        <Button size="sm" variant="outline" className="h-7" disabled={blocked} onClick={() => setReporting(op)}>Record output / rejects</Button>
                        {op.status === "in_progress" && (
                          <Button size="sm" variant="outline" className="h-7" disabled={simple.isPending} onClick={() => simple.mutate(() => pauseOperation(op.id))}>
                            <Pause className="mr-1 h-3 w-3" />Pause
                          </Button>
                        )}
                      </div>
                    )}
                    {(op.rejected_quantity > 0 || op.scrap_quantity > 0 || op.rework_quantity > 0) && (
                      <p className="mt-1 text-xs text-muted-foreground">Rejected {fmt(op.rejected_quantity)} · Scrap {fmt(op.scrap_quantity)} · Rework {fmt(op.rework_quantity)}</p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </Section>

        {/* 7. Output & 9. traceability */}
        <Section title="Output & lots">
          {isOpen(row) && (
            <div className="mb-3 flex items-end gap-2">
              <div className="flex-1">
                <Label className="text-xs" htmlFor="part-output">Book part of the output now (remaining {fmt(row.remaining_quantity)} {row.unit})</Label>
                <Input id="part-output" type="number" min={0} value={outputQty} onChange={(e) => setOutputQty(e.target.value)} className="h-9" />
              </div>
              <Button variant="outline" size="sm" className="h-9" disabled={!outputQty || Number(outputQty) <= 0 || simple.isPending}
                onClick={() => simple.mutate(async () => { await reportOutput(id, Number(outputQty)); setOutputQty(""); })}>
                Book output
              </Button>
            </div>
          )}
          {(outputs.data || []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No output booked yet.</p>
          ) : (
            <table className="w-full text-xs">
              <thead className="text-muted-foreground">
                <tr><th className="py-1 text-left font-medium">Booked</th><th className="py-1 text-left font-medium">Lot</th><th className="py-1 text-right font-medium">Quantity</th><th className="py-1 text-left font-medium pl-3">Lot QA</th></tr>
              </thead>
              <tbody>
                {(outputs.data || []).map((o: any) => (
                  <tr key={o.id} className="border-t border-border">
                    <td className="py-1">{fmtDate(o.created_at)}</td>
                    <td className="py-1 font-mono">{o.lot_code || "—"}</td>
                    <td className="py-1 text-right tabular-nums">{fmt(o.quantity)} {row.unit}</td>
                    <td className="py-1 pl-3 capitalize">{(o.lot_qa_status || "—").replace(/_/g, " ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        {/* 8. Quality */}
        {!row.is_sub_product && (
          <Section title="Quality" right={<Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => actions.navigate("/quality")}>Open Quality</Button>}>
            <div className="grid grid-cols-3 gap-3">
              <Field label="QA status" value={<span className="capitalize">{(row.qa_status || "—").replace(/_/g, " ")}</span>} />
              <Field label="Awaiting inspection" value={`${fmt(row.qa_pending_quantity)} ${row.unit}`} />
              <Field label="Accepted" value={`${fmt(row.qa_accepted_quantity)} ${row.unit}`} />
            </div>
          </Section>
        )}

        {/* Running cost of the order */}
        <Section title="Production cost" right={RUNNING.includes(row.status) ? <span className="flex items-center gap-1 text-[11px] text-emerald-600"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />Live</span> : undefined}>
          {cost.data ? <LiveCostTracker cost={cost.data} running={RUNNING.includes(row.status)} />
            : <p className="text-xs text-muted-foreground">{cost.isError ? "Cost could not be loaded." : "Loading cost…"}</p>}
        </Section>

        {/* Documents, cost, history */}
        <Section title="Documents & cost">
          <div className="flex flex-wrap gap-2">
            {(["production_order", "traveler", "pick_list", "material_requisition"] as DocumentType[]).map((d) => (
              <Button key={d} size="sm" variant="outline" className="h-7 text-xs capitalize" onClick={() => printDoc(d, id)}>
                <Printer className="mr-1 h-3.5 w-3.5" />{d.replace(/_/g, " ")}
              </Button>
            ))}
            {isOpen(row) && (
              <Button size="sm" variant="outline" className="h-7 text-xs" disabled={simple.isPending} onClick={() => simple.mutate(() => scheduleOrder(id))}>
                <Gauge className="mr-1 h-3.5 w-3.5" />Schedule
              </Button>
            )}
            {RUNNING.includes(row.status) && (
              <Button size="sm" variant="outline" className="h-7 text-xs" disabled={simple.isPending} onClick={() => {
                if (window.confirm("Close this work order short? The remaining planned quantity will not be produced.")) simple.mutate(() => closeProductionOrder(id));
              }}>Close short</Button>
            )}
          </div>
          {cost.data && <OrderCostDetail orderId={id} cost={cost.data} canEdit={["admin", "production"].includes(user?.role || "")} />}
          <p className="mt-3 text-xs text-muted-foreground">
            Full change history is recorded in{" "}
            <Button variant="link" className="h-auto p-0 text-xs" onClick={() => actions.navigate("/audit-logs")}>Audit Logs</Button>.
          </p>
        </Section>

        <ReportDialog op={reporting} onClose={() => setReporting(null)} onDone={refresh} />
      </SheetContent>
    </Sheet>
  );
}

function ReportDialog({ op, onClose, onDone }: { op: any | null; onClose: () => void; onDone: () => void }) {
  const empty = { good: "", rejected: "", scrap: "", rework: "", minutes: "", scrap_reason: "", notes: "", complete: false };
  // Entered values are kept if saving fails, so nothing has to be retyped.
  const [v, setV] = useState<any>(empty);
  const save = useMutation({
    mutationFn: () => reportOperation(op.id, {
      good: Number(v.good || 0), rejected: Number(v.rejected || 0), scrap: Number(v.scrap || 0),
      rework: Number(v.rework || 0), minutes: v.minutes === "" ? undefined : Number(v.minutes),
      scrap_reason: v.scrap_reason, notes: v.notes, complete: v.complete,
    }),
    onSuccess: (res: any) => { if (res?.data?.output_note) toast.warning("Saved", { description: res.data.output_note }); else if (res?.data?.order_status === "completed") toast.success("Work order finished"); else toast.success("Operation updated"); onDone(); onClose(); setV(empty); },
    onError: (e) => toast.error("Not saved", { description: apiError(e) }),
  });
  return (
    <Dialog open={!!op} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Record output · Step {op?.sequence} {op?.name}</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground">Enter what was processed at this step. Only the fields that apply are needed.</p>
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
          <div className="col-span-2">
            <Label className="text-xs">Operator notes</Label>
            <Input value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="complete" checked={v.complete} onCheckedChange={(c) => setV({ ...v, complete: !!c })} />
          <Label htmlFor="complete" className="text-sm">Mark this operation complete</Label>
        </div>
        <DialogFooter><Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button></DialogFooter>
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
    <div className="w-full min-w-0 space-y-6">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold"><Wrench className="h-5 w-5 text-primary" aria-hidden /> Shop Floor Execution</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Run work orders step by step, see what is ready, in progress or blocked, and book output. Sub-products go to inventory; final products go to QA.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">{new Date().toLocaleDateString(undefined, { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}</p>
        </div>
      </div>
      <Tabs defaultValue="wip">
        <div className="max-w-full overflow-x-auto">
        <TabsList>
          <TabsTrigger value="wip">Production queue</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
          <TabsTrigger value="capacity">Capacity</TabsTrigger>
          <TabsTrigger value="routing">Routing</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        </div>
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
