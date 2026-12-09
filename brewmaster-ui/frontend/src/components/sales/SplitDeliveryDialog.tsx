import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { splitDelivery } from "@/lib/erpExtras";
import { apiError } from "@/lib/trackB";

const fmt = (n: number) => Number(n).toLocaleString(undefined, { maximumFractionDigits: 4 });

/** Deliver part of an order from existing stock. Each delivery gets its own
 *  dispatch note; the user picks whether it is invoiced now or left for one total invoice. */
export function SplitDeliveryDialog({ order, open, onClose }: { order: any; open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [qty, setQty] = useState<Record<number, string>>({});
  const [invoice, setInvoice] = useState<"split" | "later">("later");
  const [carrier, setCarrier] = useState("");
  const [issued, setIssued] = useState<{ id: number; number: string } | null>(null);

  const lines: any[] = order.fulfillment || [];
  const chosen = lines.filter((l) => Number(qty[l.order_item_id]) > 0);
  const nameOf = (id: number) => order.items?.find((i: any) => i.id === id)?.item_name || `Line ${id}`;

  const submit = useMutation({
    mutationFn: () => splitDelivery(order.id, {
      lines: chosen.map((l) => ({ order_item_id: l.order_item_id, quantity: Number(qty[l.order_item_id]) })),
      invoice,
      carrier: carrier || undefined,
    }),
    onSuccess: (res) => {
      for (const key of ["sales-orders", "invoices", "available-inventory", "fg-inventory"]) qc.invalidateQueries({ queryKey: [key] });
      setIssued({ id: res.data.id, number: res.data.dispatch_number });
      toast.success(`${res.data.dispatch_number} dispatched`, {
        description: res.data.invoice ? `Invoice INV-${res.data.invoice} raised for this delivery.` : "No invoice raised yet.",
      });
    },
    onError: (e) => toast.error("Could not deliver", { description: apiError(e) }),
  });

  const close = () => { setQty({}); setIssued(null); setCarrier(""); onClose(); };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Split delivery · SO-{order.id}</DialogTitle>
          <DialogDescription>
            Send part of this order now from finished goods in stock. Remaining quantities stay on the order.
          </DialogDescription>
        </DialogHeader>

        {issued ? (
          <div className="space-y-3">
            <p className="text-sm text-foreground">Dispatch note {issued.number} issued.</p>
            <DocumentViewer type="dispatch_note" id={issued.id} downloadName={issued.number} />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-muted/40 text-[11px] uppercase text-muted-foreground">
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Ordered</th>
                    <th className="px-3 py-2 text-right">Delivered</th>
                    <th className="px-3 py-2 text-right">In stock</th>
                    <th className="w-32 px-3 py-2 text-right">Deliver now</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {lines.map((l) => (
                    <tr key={l.order_item_id}>
                      <td className="px-3 py-2 font-medium text-foreground">{nameOf(l.order_item_id)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmt(l.ordered)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmt(l.dispatched)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmt(l.deliverable)}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1">
                          <Input type="number" min="0" max={l.deliverable} step="any" className="h-8 text-right"
                            disabled={l.deliverable <= 0} value={qty[l.order_item_id] ?? ""}
                            onChange={(e) => setQty({ ...qty, [l.order_item_id]: e.target.value })} aria-label={`Deliver ${nameOf(l.order_item_id)}`} />
                          <button type="button" className="text-[11px] text-primary hover:underline disabled:opacity-40" disabled={l.deliverable <= 0}
                            onClick={() => setQty({ ...qty, [l.order_item_id]: String(l.deliverable) })}>Max</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {lines.every((l) => l.deliverable <= 0) && (
              <p className="text-xs text-amber-600">Nothing is available to deliver yet. Stock arrives once production passes quality.</p>
            )}

            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">Invoice for this delivery</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {([
                  ["later", "Decide later", "Issue one total invoice after all deliveries."],
                  ["split", "Invoice this delivery now", "A separate invoice for just what is sent."],
                ] as const).map(([value, title, hint]) => (
                  <button key={value} type="button" onClick={() => setInvoice(value)}
                    className={`rounded-lg border p-3 text-left text-sm transition-colors ${invoice === value ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                    <p className="font-medium text-foreground">{title}</p>
                    <p className="text-xs text-muted-foreground">{hint}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground">Carrier (optional)</Label>
              <Input className="h-9" placeholder="Own transport" value={carrier} onChange={(e) => setCarrier(e.target.value)} />
            </div>
          </div>
        )}

        <DialogFooter>
          {issued ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={close}>Cancel</Button>
              <Button disabled={chosen.length === 0 || submit.isPending} onClick={() => submit.mutate()}>
                {submit.isPending ? "Dispatching…" : `Dispatch ${chosen.length || ""} line${chosen.length === 1 ? "" : "s"}`}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
