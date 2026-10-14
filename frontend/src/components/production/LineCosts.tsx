import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getLineCostSummary, updateLineCostRates, type LineCostRow, type LineCostSummary } from "@/lib/erpExtras";
import { apiError } from "@/lib/trackB";

const money = (n: number) => `$${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function useLineCosts(enabled = true) {
  return useQuery<LineCostSummary>({
    queryKey: ["line-costs"],
    queryFn: async () => (await getLineCostSummary()).data,
    enabled,
    refetchInterval: 30000,
  });
}

/** Running production cost across all lines: raw material, machinery, labour and overhead. */
export function CostSummaryCards({ summary }: { summary?: LineCostSummary }) {
  const t = summary?.totals;
  const cards = [
    ["Raw material", t?.raw_material_cost],
    ["Machinery", t?.machinery_cost],
    ["Labour", t?.labour_cost],
    ["Overhead", t?.overhead_cost],
    ["Running production cost", t?.total_cost],
  ] as const;
  return (
    <div className="col-span-full grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map(([label, value], i) => (
        <div key={label} className={`rounded-xl border p-4 ${i === cards.length - 1 ? "border-primary/40 bg-primary/5" : "border-border bg-background"}`}>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{money(value ?? 0)}</p>
          {i === cards.length - 1 && t && (
            <p className="text-[11px] text-muted-foreground">{t.units.toLocaleString()} units · {money(t.unit_cost)} each</p>
          )}
        </div>
      ))}
    </div>
  );
}

/** Per-line running cost with editable per-unit machinery, labour and overhead rates. */
export function LineCostPanel({ lineId, cost, canEdit }: { lineId: number; cost?: LineCostRow; canEdit: boolean }) {
  const qc = useQueryClient();
  const rates = cost?.rates;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ machinery_cost_per_unit: "", labour_cost_per_unit: "", overhead_cost_per_unit: "" });

  const save = useMutation({
    mutationFn: () => updateLineCostRates(lineId, {
      machinery_cost_per_unit: Number(form.machinery_cost_per_unit) || 0,
      labour_cost_per_unit: Number(form.labour_cost_per_unit) || 0,
      overhead_cost_per_unit: Number(form.overhead_cost_per_unit) || 0,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["line-costs"] }); qc.invalidateQueries({ queryKey: ["production-lines"] });
      setEditing(false);
      toast.success("Line cost rates saved", { description: "Applies to output produced from now on, and to the running cost shown here." });
    },
    onError: (e) => toast.error("Could not save rates", { description: apiError(e) }),
  });

  const open = () => {
    setForm({
      machinery_cost_per_unit: String(rates?.machinery_cost_per_unit ?? 0),
      labour_cost_per_unit: String(rates?.labour_cost_per_unit ?? 0),
      overhead_cost_per_unit: String(rates?.overhead_cost_per_unit ?? 0),
    });
    setEditing(true);
  };

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Production cost</p>
        {canEdit && !editing && <button type="button" className="text-[11px] font-medium text-primary hover:underline" onClick={open}>Set per-unit rates</button>}
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        {([
          ["Raw material", cost?.raw_material_cost],
          ["Machinery", cost?.machinery_cost],
          ["Labour", cost?.labour_cost],
          ["Overhead", cost?.overhead_cost],
        ] as const).map(([label, value]) => (
          <div key={label} className="flex justify-between"><span className="text-muted-foreground">{label}</span><span className="tabular-nums">{money(value ?? 0)}</span></div>
        ))}
        <div className="col-span-2 flex justify-between border-t border-border pt-1 font-semibold">
          <span>Total · {(cost?.units ?? 0).toLocaleString()} units</span>
          <span className="tabular-nums">{money(cost?.total_cost ?? 0)}</span>
        </div>
        {!!cost?.units && <p className="col-span-2 text-[11px] text-muted-foreground">{money(cost.unit_cost)} per unit across {cost.orders} production order(s)</p>}
      </div>

      {editing && (
        <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
          {([
            ["machinery_cost_per_unit", "Machinery cost per unit"],
            ["labour_cost_per_unit", "Labour cost per unit"],
            ["overhead_cost_per_unit", "Overhead per unit"],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 text-xs">
              <span className="text-muted-foreground">{label}</span>
              <Input type="number" min="0" step="0.0001" className="h-8 w-28 text-right" value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </label>
          ))}
          <div className="flex justify-end gap-2 pt-1">
            <Button size="sm" variant="ghost" className="h-7" onClick={() => setEditing(false)}>Cancel</Button>
            <Button size="sm" className="h-7" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
