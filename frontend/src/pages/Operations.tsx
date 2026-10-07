import { Printer } from "lucide-react";
import { openDocument } from "@/lib/trackB";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Calculator, ArrowRightLeft, ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  getRecipes, planBatches, getWarehouses, getItems,
  getTransfers, createTransfer,
  getCycleCounts, createCycleCount, addCycleCountLine, postCycleCount,
} from "@/lib/api";

/** The batch planner, transfer and cycle-count tools.
 *
 * Exported on its own so Inventory can host it inline — these three tools all
 * act on stock, so they live with the stock they move rather than behind a
 * separate nav item. `embedded` drops the outer page chrome (heading + max
 * width) for that case.
 */
export function OperationsPanel({ embedded = false }: { embedded?: boolean }) {
  return (
    <div className={embedded ? "space-y-6" : "mx-auto w-full max-w-4xl space-y-6 p-6"}>
      {!embedded && (
        <div>
          <h1 className="text-2xl font-semibold">Operations</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Production planning, stock transfers, and inventory reconciliation —
            the manual spreadsheet work, automated.
          </p>
        </div>
      )}

      <Tabs defaultValue="batches">
        <TabsList>
          <TabsTrigger value="batches" className="gap-1.5"><Calculator className="h-4 w-4" /> Batch Planner</TabsTrigger>
          <TabsTrigger value="transfers" className="gap-1.5"><ArrowRightLeft className="h-4 w-4" /> Transfers</TabsTrigger>
          <TabsTrigger value="counts" className="gap-1.5"><ClipboardCheck className="h-4 w-4" /> Cycle Count</TabsTrigger>
        </TabsList>
        <TabsContent value="batches"><BatchPlanner /></TabsContent>
        <TabsContent value="transfers"><Transfers /></TabsContent>
        <TabsContent value="counts"><CycleCount /></TabsContent>
      </Tabs>
    </div>
  );
}

export default function Operations() {
  return <OperationsPanel />;
}

// ── Cases → batches ──────────────────────────────────────────────────────────
function BatchPlanner() {
  const [recipeId, setRecipeId] = useState("");
  const [units, setUnits] = useState("");
  const [plan, setPlan] = useState<any>(null);

  const { data: recipes = [] } = useQuery({
    queryKey: ["recipes"],
    queryFn: async () => (await getRecipes()).data,
  });

  const planMutation = useMutation({
    mutationFn: () => planBatches(Number(recipeId), Number(units)),
    onSuccess: (res) => setPlan(res.data),
    onError: () => toast.error("Could not plan batches"),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cases → batches</CardTitle>
        <p className="text-sm text-muted-foreground">
          Enter a finished product and the number of units ordered; the planner
          computes how many batches to make.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label className="text-sm">Product</Label>
            <Select value={recipeId} onValueChange={setRecipeId}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Select recipe" /></SelectTrigger>
              <SelectContent>
                {recipes.map((r: any) => (
                  <SelectItem key={r.id} value={r.id.toString()}>
                    {r.product_name} (batch size {r.batch_size})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Units ordered</Label>
            <Input type="number" value={units} onChange={(e) => setUnits(e.target.value)} className="h-9" placeholder="200" />
          </div>
        </div>
        <Button
          disabled={!recipeId || !units || planMutation.isPending}
          onClick={() => planMutation.mutate()}
        >
          {planMutation.isPending ? "Calculating…" : "Plan batches"}
        </Button>

        {plan && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-2">
            {[
              { label: "Batches to make", value: plan.batches, hl: true },
              { label: "Batch size", value: plan.batch_size },
              { label: "Units produced", value: plan.units_produced },
              { label: "Overrun", value: plan.overrun },
            ].map((s) => (
              <div key={s.label} className={`rounded-lg border p-3 ${s.hl ? "border-primary bg-primary/5" : "border-border"}`}>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-2xl font-semibold tabular-nums">{s.value}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Inter-warehouse transfers ────────────────────────────────────────────────
function Transfers() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ item: "", source_warehouse: "", dest_warehouse: "", quantity: "" });

  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: async () => (await getWarehouses()).data });
  const { data: items = [] } = useQuery({ queryKey: ["items"], queryFn: async () => (await getItems()).data });
  const { data: transfers = [] } = useQuery({ queryKey: ["transfers"], queryFn: async () => (await getTransfers()).data });

  const transferMutation = useMutation({
    mutationFn: () => createTransfer({
      item: Number(form.item), source_warehouse: Number(form.source_warehouse),
      dest_warehouse: Number(form.dest_warehouse), quantity: Number(form.quantity),
    }),
    onSuccess: () => {
      toast.success("Stock transferred");
      setForm({ item: "", source_warehouse: "", dest_warehouse: "", quantity: "" });
      queryClient.invalidateQueries({ queryKey: ["transfers"] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || e?.response?.data?.detail || "Transfer failed"),
  });

  const sameWarehouse = form.source_warehouse && form.source_warehouse === form.dest_warehouse;
  const canSubmit = form.item && form.source_warehouse && form.dest_warehouse && form.quantity && !sameWarehouse;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">New transfer</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label className="text-sm">Item</Label>
              <Select value={form.item} onValueChange={(v) => setForm({ ...form, item: v })}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Select item" /></SelectTrigger>
                <SelectContent>{items.map((i: any) => <SelectItem key={i.id} value={i.id.toString()}>{i.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm">Quantity</Label>
              <Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="h-9" />
            </div>
            <div>
              <Label className="text-sm">From</Label>
              <Select value={form.source_warehouse} onValueChange={(v) => setForm({ ...form, source_warehouse: v })}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Source" /></SelectTrigger>
                <SelectContent>{warehouses.map((w: any) => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm">To</Label>
              <Select value={form.dest_warehouse} onValueChange={(v) => setForm({ ...form, dest_warehouse: v })}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Destination" /></SelectTrigger>
                <SelectContent>{warehouses.map((w: any) => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          {sameWarehouse && <p className="text-xs text-red-600">Source and destination must differ.</p>}
          <Button disabled={!canSubmit || transferMutation.isPending} onClick={() => transferMutation.mutate()}>
            {transferMutation.isPending ? "Transferring…" : "Transfer stock"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent transfers</CardTitle></CardHeader>
        <CardContent>
          {transfers.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No transfers yet.</p>
          ) : (
            <div className="space-y-2">
              {transfers.map((t: any) => (
                <div key={t.id} className="flex items-center gap-3 border border-border rounded-lg p-3 text-sm">
                  <span className="tabular-nums font-medium">{t.quantity}×</span>
                  <span className="flex-1 truncate">{t.item_name}</span>
                  <span className="text-xs text-muted-foreground">{t.source_name} → {t.dest_name}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Print stock transfer voucher"
                    onClick={() => openDocument("stock_transfer", t.id).catch(() => toast.error("Could not open voucher"))}
                  >
                    <Printer className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ── Cycle count ──────────────────────────────────────────────────────────────
function CycleCount() {
  const queryClient = useQueryClient();
  const [warehouse, setWarehouse] = useState("");
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [lineForm, setLineForm] = useState({ item: "", counted_quantity: "" });

  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: async () => (await getWarehouses()).data });
  const { data: items = [] } = useQuery({ queryKey: ["items"], queryFn: async () => (await getItems()).data });
  const { data: counts = [] } = useQuery({ queryKey: ["cycle-counts"], queryFn: async () => (await getCycleCounts()).data });

  const active = counts.find((c: any) => c.id === activeCount);

  const createMutation = useMutation({
    mutationFn: () => createCycleCount({ warehouse: Number(warehouse) }),
    onSuccess: (res) => {
      setActiveCount(res.data.id);
      queryClient.invalidateQueries({ queryKey: ["cycle-counts"] });
    },
  });

  const addLineMutation = useMutation({
    mutationFn: () => addCycleCountLine(activeCount!, { item: Number(lineForm.item), counted_quantity: Number(lineForm.counted_quantity) }),
    onSuccess: () => {
      setLineForm({ item: "", counted_quantity: "" });
      queryClient.invalidateQueries({ queryKey: ["cycle-counts"] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || "Could not add line"),
  });

  const postMutation = useMutation({
    mutationFn: () => postCycleCount(activeCount!),
    onSuccess: (res) => {
      toast.success(`Count posted — ${res.data.adjustments} adjustment(s) applied.`);
      setActiveCount(null);
      queryClient.invalidateQueries({ queryKey: ["cycle-counts"] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Could not post count"),
  });

  return (
    <div className="space-y-4">
      {!active ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Start a count</CardTitle>
            <p className="text-sm text-muted-foreground">
              Pick a warehouse, record physical counts, and post to reconcile the
              system to reality — no more Friday-morning spreadsheet.
            </p>
          </CardHeader>
          <CardContent className="flex items-end gap-3">
            <div className="flex-1">
              <Label className="text-sm">Warehouse</Label>
              <Select value={warehouse} onValueChange={setWarehouse}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Select warehouse" /></SelectTrigger>
                <SelectContent>{warehouses.map((w: any) => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button disabled={!warehouse || createMutation.isPending} onClick={() => createMutation.mutate()}>Start count</Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">Count #{active.id} · {active.warehouse_name}</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => setActiveCount(null)}>Close</Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label className="text-sm">Item</Label>
                <Select value={lineForm.item} onValueChange={(v) => setLineForm({ ...lineForm, item: v })}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Item" /></SelectTrigger>
                  <SelectContent>{items.map((i: any) => <SelectItem key={i.id} value={i.id.toString()}>{i.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="w-32">
                <Label className="text-sm">Counted</Label>
                <Input type="number" value={lineForm.counted_quantity} onChange={(e) => setLineForm({ ...lineForm, counted_quantity: e.target.value })} className="h-9" />
              </div>
              <Button size="sm" disabled={!lineForm.item || lineForm.counted_quantity === "" || addLineMutation.isPending} onClick={() => addLineMutation.mutate()}>Add</Button>
            </div>

            {active.lines.length > 0 && (
              <div className="space-y-1">
                <div className="grid grid-cols-4 gap-2 text-xs text-muted-foreground px-2">
                  <span className="col-span-2">Item</span><span className="text-right">System</span><span className="text-right">Counted / Δ</span>
                </div>
                {active.lines.map((l: any) => (
                  <div key={l.id} className="grid grid-cols-4 gap-2 border border-border rounded px-2 py-1.5 text-sm">
                    <span className="col-span-2 truncate">{l.item_name}</span>
                    <span className="text-right tabular-nums text-muted-foreground">{l.system_quantity}</span>
                    <span className={`text-right tabular-nums ${l.variance !== 0 ? "text-amber-600 font-medium" : ""}`}>
                      {l.counted_quantity} ({l.variance > 0 ? "+" : ""}{l.variance})
                    </span>
                  </div>
                ))}
              </div>
            )}

            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={active.lines.length === 0 || postMutation.isPending}
              onClick={() => postMutation.mutate()}
            >
              {postMutation.isPending ? "Posting…" : "Post count & adjust stock"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
