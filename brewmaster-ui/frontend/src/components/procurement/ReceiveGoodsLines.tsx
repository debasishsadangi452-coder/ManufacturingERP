import { Input } from "@/components/ui/input";

const fmt = (n: number) => Number(n).toLocaleString(undefined, { maximumFractionDigits: 4 });

/** Quantity actually being received for a PO line; blank means "everything still outstanding". */
export const receiveQuantity = (line: any, entered: Record<number, string>) =>
  entered[line.id] !== undefined && entered[line.id] !== "" ? Number(entered[line.id]) : Number(line.remaining_quantity ?? line.quantity);

/** Per-line quantities for receiving part of a purchase order. */
export function ReceiveGoodsLines({ order, entered, onChange }: {
  order: any; entered: Record<number, string>; onChange: (next: Record<number, string>) => void;
}) {
  const lines: any[] = (order.items || []).filter((l: any) => Number(l.remaining_quantity ?? l.quantity) > 0);
  const partial = lines.some((l) => receiveQuantity(l, entered) + 1e-9 < Number(l.remaining_quantity ?? l.quantity));

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-md border border-border">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-muted/40 text-[10px] uppercase text-muted-foreground">
              <th className="px-2 py-1.5">Material</th>
              <th className="px-2 py-1.5 text-right">Ordered</th>
              <th className="px-2 py-1.5 text-right">Received</th>
              <th className="w-28 px-2 py-1.5 text-right">Receive now</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {lines.map((l) => {
              const remaining = Number(l.remaining_quantity ?? l.quantity);
              const value = entered[l.id] ?? "";
              const over = Number(value) > remaining + 1e-9;
              return (
                <tr key={l.id}>
                  <td className="px-2 py-1.5 text-foreground">{l.item_name}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{fmt(l.quantity)} {l.unit_of_measure_code || l.item_unit}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{fmt(l.received_quantity || 0)}</td>
                  <td className="px-2 py-1.5">
                    <Input type="number" min="0" max={remaining} step="any" placeholder={fmt(remaining)}
                      className={`h-7 text-right text-xs ${over ? "border-destructive" : ""}`} value={value}
                      aria-label={`Receive ${l.item_name}`}
                      onChange={(e) => onChange({ ...entered, [l.id]: e.target.value })} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-muted-foreground">
        {partial
          ? "Part of this order is being received. It stays in Orders as Partially Received until every line is fully in."
          : "Leave a quantity blank to receive everything still outstanding on that line."}
      </p>
    </div>
  );
}
