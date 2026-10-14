import { useState } from "react";
import { cn } from "@/lib/utils";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import type { DocumentType } from "@/lib/trackB";

type Entry = { type: DocumentType; id: number; label: string };

/** Every document issued for one customer order, viewable in place as tables. */
export function OrderDocumentsPanel({ order, invoices }: { order: any; invoices: any[] }) {
  const entries: Entry[] = [];
  if (["draft", "pending", "pending_approval"].includes(order.status)) {
    entries.push({ type: "sales_quotation", id: order.id, label: "Quotation" });
  }
  entries.push({ type: "customer_order_confirmation", id: order.id, label: "Order confirmation" });
  if (order.status !== "draft" && order.status !== "cancelled") {
    entries.push({ type: "pro_forma_invoice", id: order.id, label: "Pro forma invoice" });
  }
  for (const d of order.dispatches || []) {
    entries.push({ type: "dispatch_note", id: d.id, label: `Dispatch note ${d.dispatch_number}` });
    if (["dispatched", "delivered"].includes(d.status)) {
      entries.push({ type: "delivery_note", id: d.id, label: `Delivery note ${d.dispatch_number}` });
    }
    if (["packed", "staged", "prepared", "verified", "dispatched", "delivered"].includes(d.status)) {
      entries.push({ type: "packing_note", id: d.id, label: `Packing note ${d.dispatch_number}` });
    }
  }
  for (const inv of invoices.filter((i) => i.sales_order === order.id && i.status !== "cancelled")) {
    entries.push({ type: "invoice", id: inv.id, label: `Invoice INV-${inv.id}` });
  }

  const [selected, setSelected] = useState<Entry | null>(null);

  return (
    <div className="mt-4 border-t border-border pt-4">
      <p className="mb-2 text-[10px] font-semibold uppercase text-muted-foreground">Documents</p>
      <div className="flex flex-wrap gap-1.5">
        {entries.map((e) => {
          const active = selected?.type === e.type && selected.id === e.id;
          return (
            <button key={`${e.type}-${e.id}`} type="button" onClick={() => setSelected(active ? null : e)}
              className={cn("rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted")}>
              {e.label}
            </button>
          );
        })}
      </div>
      {selected && (
        <div className="mt-3 rounded-lg border border-border bg-background p-4">
          <DocumentViewer type={selected.type} id={selected.id} downloadName={selected.label.replace(/\s+/g, "_")} />
        </div>
      )}
    </div>
  );
}
