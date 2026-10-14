import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { generateInvoice } from "@/lib/api";
import { dispatchStep, apiError, openDocument } from "@/lib/trackB";

const fmt = (n: number) => Number(n).toLocaleString(undefined, { maximumFractionDigits: 4 });

/** Delivery progress, pending quantities, every delivery and its invoice, for one order. */
export function OrderFulfilmentPanel({ order, invoices, onSplitDelivery, onSplitProduction }: {
  order: any; invoices: any[]; onSplitDelivery: () => void; onSplitProduction: () => void;
}) {
  const qc = useQueryClient();
  const lines: any[] = order.fulfillment || [];
  const nameOf = (id: number) => order.items?.find((i: any) => i.id === id)?.item_name || `Line ${id}`;
  const itemOf = (id: number) => order.items?.find((i: any) => i.id === id)?.item;
  const plannedFor = (itemId: number) => (order.production_plans || [])
    .filter((p: any) => p.item_id === itemId && p.status !== "cancelled")
    .reduce((s: number, p: any) => s + Number(p.planned_quantity || 0), 0);

  const pendingTotal = lines.reduce((s, l) => s + Math.max(l.ordered - l.dispatched, 0), 0);
  const unplanned = lines.reduce((s, l) => s + Math.max(l.ordered - l.dispatched - plannedFor(itemOf(l.order_item_id)), 0), 0);
  const unbilled = lines.reduce((s, l) => s + Math.max(l.dispatched - l.invoiced, 0), 0);
  const live = (order.dispatches || []);
  const open = ["pending", "confirmed", "shipped"].includes(order.status);

  const refresh = () => { for (const k of ["sales-orders", "invoices"]) qc.invalidateQueries({ queryKey: [k] }); };
  const invoiceDelivery = useMutation({
    mutationFn: (dispatchId: number) => dispatchStep(dispatchId, "invoice"),
    onSuccess: (res: any) => { refresh(); toast.success(`INV-${res.data.id} raised for this delivery`); },
    onError: (e) => toast.error("Could not invoice delivery", { description: apiError(e) }),
  });
  const finalInvoice = useMutation({
    mutationFn: () => generateInvoice(order.id),
    onSuccess: (res: any) => { refresh(); toast.success(`INV-${res.data.id} raised`, { description: "Covers everything delivered and not yet invoiced." }); },
    onError: (e) => toast.error("Could not generate invoice", { description: apiError(e) }),
  });
  const [busy, setBusy] = useState<number | null>(null);

  const invoiceFor = (id: number) => invoices.find((i) => i.id === id);

  return (
    <div className="mt-4 space-y-4 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase text-muted-foreground">Delivery &amp; billing progress</p>
        <div className="flex flex-wrap gap-1.5">
          {open && pendingTotal > 0 && <Button size="sm" variant="outline" className="h-8 text-xs" onClick={onSplitDelivery}>Deliver part now</Button>}
          {open && unplanned > 0 && <Button size="sm" variant="outline" className="h-8 text-xs" onClick={onSplitProduction}>Start production for pending</Button>}
          {unbilled > 0 && (
            <Button size="sm" className="h-8 text-xs" disabled={finalInvoice.isPending} onClick={() => finalInvoice.mutate()}
              title="One invoice for everything delivered and not yet invoiced">
              {pendingTotal > 0 ? "Invoice delivered so far" : "Final invoice"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {lines.map((l) => {
          const pending = Math.max(l.ordered - l.dispatched, 0);
          const planned = plannedFor(itemOf(l.order_item_id));
          const percent = l.ordered > 0 ? Math.min(Math.round((l.dispatched / l.ordered) * 100), 100) : 0;
          return (
            <div key={l.order_item_id} className="rounded-lg border border-border bg-background p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-xs font-medium text-foreground">{nameOf(l.order_item_id)}</span>
                <span className="whitespace-nowrap text-[11px] text-muted-foreground">{fmt(l.dispatched)} / {fmt(l.ordered)} {l.unit}</span>
              </div>
              <Progress value={percent} className="mt-1.5 h-1.5" />
              <div className="mt-2 grid grid-cols-4 gap-1 text-[10px] text-muted-foreground">
                <span>Pending<b className="block text-xs text-foreground">{fmt(pending)}</b></span>
                <span>In stock<b className="block text-xs text-foreground">{fmt(l.deliverable)}</b></span>
                <span>In production plans<b className="block text-xs text-foreground">{fmt(planned)}</b></span>
                <span>Invoiced<b className="block text-xs text-foreground">{fmt(l.invoiced)}</b></span>
              </div>
              {pending > 0 && l.deliverable < pending && (
                <p className="mt-1.5 text-[10px] text-amber-600">{fmt(pending - l.deliverable)} {l.unit} not in stock{planned < l.ordered - l.dispatched ? " and not fully planned for production" : ""}.</p>
              )}
            </div>
          );
        })}
      </div>

      <div>
        <p className="mb-1.5 text-[10px] font-semibold uppercase text-muted-foreground">Deliveries ({live.length})</p>
        {live.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nothing dispatched yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-muted/40 text-[10px] uppercase text-muted-foreground">
                  <th className="px-3 py-2">Dispatch</th><th className="px-3 py-2">Items</th><th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Invoice</th><th className="px-3 py-2 text-right">Documents</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {live.map((d: any) => {
                  const inv = d.invoice ? invoiceFor(d.invoice) : null;
                  const sent = ["dispatched", "delivered"].includes(d.status);
                  return (
                    <tr key={d.id}>
                      <td className="px-3 py-2 font-medium text-foreground">{d.dispatch_number}</td>
                      <td className="px-3 py-2 text-muted-foreground">{(d.lines || []).map((l: any) => `${fmt(l.quantity)} ${l.unit} ${l.item}`).join(", ")}</td>
                      <td className="px-3 py-2 capitalize">{d.status}</td>
                      <td className="px-3 py-2">
                        {d.invoice ? <span className="font-medium text-primary">INV-{d.invoice}{inv ? ` · ${inv.status}` : ""}</span>
                          : sent ? (
                            <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={busy === d.id && invoiceDelivery.isPending}
                              onClick={() => { setBusy(d.id); invoiceDelivery.mutate(d.id); }}>Invoice this delivery</Button>
                          ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button type="button" className="text-primary hover:underline" onClick={() => openDocument("dispatch_note", d.id).catch(() => toast.error("Could not open document"))}>Dispatch note</button>
                        {sent && <> · <button type="button" className="text-primary hover:underline" onClick={() => openDocument("delivery_note", d.id).catch(() => toast.error("Could not open document"))}>Delivery note</button></>}
                        {d.invoice && <> · <button type="button" className="text-primary hover:underline" onClick={() => openDocument("invoice", d.invoice).catch(() => toast.error("Could not open document"))}>Invoice</button></>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
