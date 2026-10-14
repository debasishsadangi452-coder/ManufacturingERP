import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createDiscountType, getDiscountTypes, type OrderDiscountInput } from "@/lib/erpExtras";
import { apiError } from "@/lib/trackB";

export type OrderAdjustmentsValue = { discounts: OrderDiscountInput[]; tax_amount: string; tax_label: string };
export const emptyAdjustments: OrderAdjustmentsValue = { discounts: [], tax_amount: "", tax_label: "" };

/** Totals after the optional discount columns (percent of subtotal) and tax. */
export function adjustedTotals(subtotal: number, adj: OrderAdjustmentsValue) {
  const percent = adj.discounts.reduce((s, d) => s + (Number(d.percent) || 0), 0);
  const discount = Math.min(subtotal * percent / 100, subtotal);
  const tax = Math.max(Number(adj.tax_amount) || 0, 0);
  return { percent, discount, tax, total: subtotal - discount + tax };
}

/** Optional discount columns and tax for a new customer order. Collapsed by default. */
export function OrderAdjustments({ value, onChange, subtotal }: {
  value: OrderAdjustmentsValue; onChange: (v: OrderAdjustmentsValue) => void; subtotal: number;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(value.discounts.length > 0 || !!value.tax_amount);
  const [newName, setNewName] = useState("");
  const { data: types = [] } = useQuery({ queryKey: ["discount-types"], queryFn: async () => (await getDiscountTypes()).data });
  const addType = useMutation({
    mutationFn: (name: string) => createDiscountType({ name }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["discount-types"] });
      onChange({ ...value, discounts: [...value.discounts, { discount_type: res.data.id, label: res.data.name, percent: 0 }] });
      setNewName("");
    },
    onError: (e) => toast.error("Could not add discount", { description: apiError(e) }),
  });

  const set = (i: number, patch: Partial<OrderDiscountInput>) =>
    onChange({ ...value, discounts: value.discounts.map((d, j) => (j === i ? { ...d, ...patch } : d)) });
  const totals = adjustedTotals(subtotal, value);
  const unused = types.filter((t) => t.is_active && !value.discounts.some((d) => d.discount_type === t.id));

  if (!open) {
    return (
      <div className="px-8 pb-3">
        <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setOpen(true)}>
          + Add discount or tax (optional)
        </button>
      </div>
    );
  }

  return (
    <div className="mx-8 mb-4 space-y-3 rounded-xl border border-border p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">Discounts &amp; tax <span className="font-normal text-muted-foreground">(optional)</span></p>
        <button type="button" className="text-xs text-muted-foreground hover:text-foreground"
          onClick={() => { onChange(emptyAdjustments); setOpen(false); }}>Remove</button>
      </div>

      {value.discounts.map((d, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input className="h-9 flex-1" placeholder="Discount name" value={d.label} onChange={(e) => set(i, { label: e.target.value })} />
          <div className="relative w-28">
            <Input type="number" min="0" max="100" step="any" className="h-9 pr-7 text-right" value={d.percent || ""}
              onChange={(e) => set(i, { percent: Number(e.target.value) })} aria-label={`${d.label} percent`} />
            <span className="pointer-events-none absolute right-3 top-2 text-sm text-muted-foreground">%</span>
          </div>
          <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-destructive"
            onClick={() => onChange({ ...value, discounts: value.discounts.filter((_, j) => j !== i) })}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2">
        {unused.map((t) => (
          <button key={t.id} type="button"
            className="rounded-full border border-border px-3 py-1 text-xs hover:bg-muted"
            onClick={() => onChange({ ...value, discounts: [...value.discounts, { discount_type: t.id, label: t.name, percent: Number(t.default_percent) || 0 }] })}>
            + {t.name}
          </button>
        ))}
        <Input className="h-8 w-40 text-xs" placeholder="New discount name" value={newName} onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && newName.trim()) { e.preventDefault(); addType.mutate(newName.trim()); } }} />
        <Button type="button" size="sm" variant="outline" className="h-8 gap-1" disabled={!newName.trim() || addType.isPending}
          onClick={() => addType.mutate(newName.trim())}>
          <Plus className="h-3.5 w-3.5" /> Add
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Tax name</Label>
          <Input className="h-9" placeholder="e.g. GST" value={value.tax_label} onChange={(e) => onChange({ ...value, tax_label: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Tax amount</Label>
          <Input type="number" min="0" step="0.01" className="h-9 text-right" placeholder="0.00" value={value.tax_amount}
            onChange={(e) => onChange({ ...value, tax_amount: e.target.value })} />
        </div>
      </div>

      {subtotal > 0 && (
        <div className="space-y-1 border-t border-border pt-2 text-xs">
          <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span className="tabular-nums">${subtotal.toFixed(2)}</span></div>
          {totals.discount > 0 && <div className="flex justify-between text-muted-foreground"><span>Discounts ({totals.percent}%)</span><span className="tabular-nums">-${totals.discount.toFixed(2)}</span></div>}
          {totals.tax > 0 && <div className="flex justify-between text-muted-foreground"><span>{value.tax_label || "Tax"}</span><span className="tabular-nums">${totals.tax.toFixed(2)}</span></div>}
          <div className="flex justify-between text-sm font-semibold text-foreground"><span>Order total</span><span className="tabular-nums">${totals.total.toFixed(2)}</span></div>
        </div>
      )}
    </div>
  );
}
