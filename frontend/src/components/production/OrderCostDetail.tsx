import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addExtraCost, removeExtraCost } from "@/lib/erpExtras";
import { apiError } from "@/lib/trackB";

const money = (n: any) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const BASIS: Record<string, string> = { per_unit: "per unit", per_hour: "per hour", total: "fixed total" };

/** Cost of one production order: by category, step by step, plus team-added costs. */
export function OrderCostDetail({ orderId, cost, canEdit }: { orderId: number; cost: any; canEdit: boolean }) {
  const qc = useQueryClient();
  const empty = { name: "", basis: "per_unit", amount: "", operation: "" };
  const [form, setForm] = useState(empty);
  const refresh = () => ["cost", "wip"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
  const add = useMutation({
    mutationFn: () => addExtraCost(orderId, { name: form.name, basis: form.basis, amount: Number(form.amount), operation: form.operation ? Number(form.operation) : null }),
    onSuccess: () => { refresh(); setForm(empty); toast.success("Cost added"); },
    onError: (e) => toast.error("Could not add cost", { description: apiError(e) }),
  });
  const remove = useMutation({
    mutationFn: (id: number) => removeExtraCost(orderId, id),
    onSuccess: refresh,
    onError: (e) => toast.error("Could not remove", { description: apiError(e) }),
  });

  const steps: any[] = cost.actual?.operations || [];
  const extras: any[] = cost.actual?.extra_costs || [];
  const running = steps.reduce((s, r) => s + r.step_cost, 0);

  return (
    <div className="mt-3 space-y-4 text-xs tabular-nums">
      <table className="w-full">
        <thead className="text-muted-foreground"><tr><th className="py-1 text-left font-medium">Cost</th><th className="py-1 text-right font-medium">Planned</th><th className="py-1 text-right font-medium">Actual so far</th></tr></thead>
        <tbody>
          {[["Raw material", "raw_material_cost"], ["Operations", "operation_cost"], ["Machine", "machine_cost"], ["Labour", "labour_cost"],
            ["Overhead", "overhead_cost"], ["Added costs", "extra_cost"], ["Total", "total_cost"], ["Unit cost", "unit_cost"]].map(([l, k]) => (
            <tr key={k} className={`border-t border-border ${k === "total_cost" ? "font-semibold" : ""}`}>
              <td className="py-1">{l}</td>
              <td className="py-1 text-right">{money(cost.planned?.[k])}</td>
              <td className="py-1 text-right">{money(cost.actual?.[k])}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {steps.length > 0 && (
        <div>
          <p className="mb-1 font-semibold text-foreground">Cost at each step</p>
          <table className="w-full">
            <thead className="text-muted-foreground"><tr>
              <th className="py-1 text-left font-medium">Step</th><th className="py-1 text-right font-medium">Units</th><th className="py-1 text-right font-medium">Hours</th>
              <th className="py-1 text-right font-medium">Machine + labour</th><th className="py-1 text-right font-medium">Added</th><th className="py-1 text-right font-medium">Step cost</th>
            </tr></thead>
            <tbody>
              {steps.map((r) => (
                <tr key={r.operation_id} className="border-t border-border">
                  <td className="py-1">{r.sequence}. {r.name}</td>
                  <td className="py-1 text-right">{Number(r.units).toLocaleString()}</td>
                  <td className="py-1 text-right">{r.hours}</td>
                  <td className="py-1 text-right">{money(r.operation_cost + r.machine_cost + r.labour_cost)}</td>
                  <td className="py-1 text-right">{money(r.extra_cost)}</td>
                  <td className="py-1 text-right font-medium">{money(r.step_cost)}</td>
                </tr>
              ))}
              <tr className="border-t border-border font-semibold"><td className="py-1" colSpan={5}>Steps total (excl. materials and order-wide costs)</td><td className="py-1 text-right">{money(running)}</td></tr>
            </tbody>
          </table>
        </div>
      )}

      <div>
        <p className="mb-1 font-semibold text-foreground">Costs added by the team</p>
        {extras.length === 0 && <p className="text-muted-foreground">None yet. Add tooling, utilities, outside work or any fixed charge.</p>}
        {extras.map((x) => (
          <div key={x.id} className="flex items-center justify-between border-t border-border py-1">
            <span>{x.name} <span className="text-muted-foreground">· {money(x.rate)} {BASIS[x.basis]}{x.operation_id ? ` · ${steps.find((s) => s.operation_id === x.operation_id)?.name || "step"}` : " · whole order"}</span></span>
            <span className="flex items-center gap-2">{money(x.cost)}
              {canEdit && <button type="button" className="text-muted-foreground hover:text-destructive" aria-label={`Remove ${x.name}`} onClick={() => remove.mutate(x.id)}>×</button>}
            </span>
          </div>
        ))}
        {canEdit && (
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Input className="col-span-2 h-8 text-xs" placeholder="Cost name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <select className="h-8 rounded-md border border-border bg-background px-1 text-xs" value={form.basis} onChange={(e) => setForm({ ...form, basis: e.target.value })} aria-label="Cost basis">
              {Object.entries(BASIS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <Input type="number" min="0" step="any" className="h-8 text-right text-xs" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <select className="h-8 rounded-md border border-border bg-background px-1 text-xs" value={form.operation} onChange={(e) => setForm({ ...form, operation: e.target.value })} aria-label="Apply to">
              <option value="">Whole order</option>
              {steps.map((s) => <option key={s.operation_id} value={s.operation_id}>{s.sequence}. {s.name}</option>)}
            </select>
            <Button size="sm" className="col-span-2 h-8 sm:col-span-5" disabled={!form.name.trim() || form.amount === "" || add.isPending} onClick={() => add.mutate()}>Add cost</Button>
          </div>
        )}
      </div>
    </div>
  );
}
