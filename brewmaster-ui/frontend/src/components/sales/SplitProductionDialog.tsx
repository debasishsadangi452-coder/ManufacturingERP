import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { splitProductionPlan } from "@/lib/erpExtras";
import { apiError } from "@/lib/trackB";

const fmt = (n: number) => Number(n).toLocaleString(undefined, { maximumFractionDigits: 4 });

/** Plan one order line as several production runs, e.g. 5000 as 2500 + 2500 or 3000 + 2000. */
export function SplitProductionDialog({ order, open, onClose }: { order: any; open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const items: any[] = order.items || [];
  const [itemId, setItemId] = useState<string>(items[0] ? String(items[0].item) : "");
  const [parts, setParts] = useState<{ quantity: string; target_date: string }[]>([{ quantity: "", target_date: "" }, { quantity: "", target_date: "" }]);

  const line = items.find((i) => String(i.item) === itemId);
  const planned = (order.production_plans || [])
    .filter((p: any) => String(p.item_id) === itemId && p.status !== "cancelled")
    .reduce((s: number, p: any) => s + Number(p.planned_quantity || 0), 0);
  const ordered = Number(line?.quantity || 0);
  const open_qty = Math.max(ordered - planned, 0);
  const entered = parts.reduce((s, p) => s + (Number(p.quantity) || 0), 0);
  const left = open_qty - entered;

  const splitEvenly = (n: number) => {
    const each = Math.floor((open_qty / n) * 10000) / 10000;
    setParts(Array.from({ length: n }, (_, i) => ({
      quantity: String(i === n - 1 ? +(open_qty - each * (n - 1)).toFixed(4) : each), target_date: "",
    })));
  };

  const submit = useMutation({
    mutationFn: () => splitProductionPlan(order.id, {
      item_id: Number(itemId),
      parts: parts.filter((p) => Number(p.quantity) > 0).map((p) => ({ quantity: Number(p.quantity), target_date: p.target_date || undefined })),
    }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["sales-orders"] });
      qc.invalidateQueries({ queryKey: ["production-plans"] });
      toast.success(`${res.data.plans.length} production plans created`, { description: res.data.plans.map((p: any) => `${p.plan_number}: ${fmt(p.planned_quantity)}`).join(" · ") });
      onClose();
    },
    onError: (e) => toast.error("Could not split production", { description: apiError(e) }),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Split production · SO-{order.id}</DialogTitle>
          <DialogDescription>Break a product's quantity into separate production runs. Each run becomes its own production plan.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Product</Label>
            <Select value={itemId} onValueChange={setItemId}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Choose a product" /></SelectTrigger>
              <SelectContent>
                {items.map((i) => <SelectItem key={i.id} value={String(i.item)}>{i.item_name} · {fmt(i.quantity)} ordered</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{fmt(ordered)} ordered · {fmt(planned)} already planned · <b className="text-foreground">{fmt(open_qty)} to plan</b></span>
            <span className="flex gap-1">
              {[2, 3, 4].map((n) => (
                <button key={n} type="button" className="rounded-full border border-border px-2 py-0.5 hover:bg-muted" onClick={() => splitEvenly(n)}>
                  {n} equal parts
                </button>
              ))}
            </span>
          </div>

          <div className="space-y-2">
            {parts.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-14 text-xs text-muted-foreground">Run {i + 1}</span>
                <Input type="number" min="0" step="any" className="h-9 flex-1 text-right" placeholder="Quantity" value={p.quantity}
                  onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)))} />
                <Input type="date" className="h-9 w-40" value={p.target_date} aria-label={`Run ${i + 1} target date`}
                  onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, target_date: e.target.value } : x)))} />
                <Button type="button" variant="ghost" size="icon" className="h-9 w-9" disabled={parts.length <= 1}
                  onClick={() => setParts(parts.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="h-8 gap-1" onClick={() => setParts([...parts, { quantity: "", target_date: "" }])}>
              <Plus className="h-3.5 w-3.5" /> Add run
            </Button>
          </div>

          <p className={`text-xs ${left < -1e-6 ? "text-destructive" : "text-muted-foreground"}`}>
            {left < -1e-6 ? `${fmt(-left)} over the quantity left to plan.` : `${fmt(left)} still unplanned after these runs.`}
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={entered <= 0 || left < -1e-6 || submit.isPending} onClick={() => submit.mutate()}>
            {submit.isPending ? "Creating…" : "Create plans"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
