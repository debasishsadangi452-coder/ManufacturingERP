import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSalesProfitSummary } from "@/lib/api";

const money = (n: any) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Admin: what each sales order earned after the cost of making/stocking its goods. */
export function SalesOrderProfit() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["sales-profit"], queryFn: async () => (await getSalesProfitSummary()).data });
  const [open, setOpen] = useState<number | null>(null);
  const orders: any[] = data?.orders || [];
  const t = data?.totals;

  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Profit by sales order</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? <div className="h-24 animate-pulse rounded bg-muted/40" /> : isError ? <p className="text-sm text-destructive">Could not load profit.</p> : (
          <>
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              {[["Revenue", t?.revenue], ["Cost", t?.cost], ["Profit", t?.profit], ["Margin", `${t?.margin_percent ?? 0}%`]].map(([l, v]: any) => (
                <div key={l} className="rounded-md border border-border p-2"><p className="text-[11px] text-muted-foreground">{l}</p><p className="font-semibold tabular-nums">{typeof v === "string" ? v : money(v)}</p></div>
              ))}
            </div>
            <div className="max-h-80 overflow-auto rounded-md border border-border">
              <table className="w-full text-xs tabular-nums">
                <thead className="sticky top-0 bg-muted/60 text-left text-muted-foreground">
                  <tr><th className="p-2 font-medium">Order</th><th className="p-2 font-medium">Customer</th><th className="p-2 text-right font-medium">Revenue</th><th className="p-2 text-right font-medium">Cost</th><th className="p-2 text-right font-medium">Profit</th><th className="p-2 text-right font-medium">Margin</th></tr>
                </thead>
                <tbody>
                  {orders.length === 0 && <tr><td colSpan={6} className="p-4 text-center text-muted-foreground">No sales orders yet.</td></tr>}
                  {orders.map((o) => (
                    <>
                      <tr key={o.id} className="cursor-pointer border-t border-border hover:bg-muted/30" onClick={() => setOpen(open === o.id ? null : o.id)}>
                        <td className="p-2 font-medium">{o.order}{o.closed_short ? " · closed" : ""}</td>
                        <td className="p-2">{o.customer}</td>
                        <td className="p-2 text-right">{money(o.revenue)}</td>
                        <td className="p-2 text-right">{money(o.cost)}{o.estimated ? "*" : ""}</td>
                        <td className={`p-2 text-right font-semibold ${o.profit < 0 ? "text-red-600" : "text-emerald-700"}`}>{money(o.profit)}</td>
                        <td className="p-2 text-right">{o.margin_percent}%</td>
                      </tr>
                      {open === o.id && o.lines.map((l: any, i: number) => (
                        <tr key={`${o.id}-${i}`} className="bg-muted/20 text-muted-foreground">
                          <td className="p-2 pl-6" colSpan={2}>{l.item} · {Number(l.quantity).toLocaleString()} {l.unit} · cost from {l.cost_source}</td>
                          <td className="p-2 text-right">{money(l.revenue)}</td><td className="p-2 text-right">{money(l.cost)}</td>
                          <td className="p-2 text-right">{money(l.revenue - l.cost)}</td><td />
                        </tr>
                      ))}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-muted-foreground">Revenue is after discount, before tax. Cost = production cost per unit (materials, operations, machine, labour, utilities, added costs) or standard cost for goods sent from stock. * planned cost — not produced yet.</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
