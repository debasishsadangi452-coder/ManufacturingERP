import { MainLayout } from "@/components/layout/MainLayout";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertTriangle, Info, LineChart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { getExecutiveDashboard, getKpiDefinitions } from "@/lib/trackB";

const num = (n: any, d = 0) => (n === null || n === undefined ? "—" : Number(n).toLocaleString(undefined, { maximumFractionDigits: d }));
const money = (n: any) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Tile({ label, value, sub, kpi, defs, alert }: { label: string; value: string; sub?: string; kpi?: string; defs: Record<string, any>; alert?: boolean }) {
  const def = kpi ? defs[kpi] : null;
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="flex items-center gap-1 text-xs text-muted-foreground">
        {label}
        {def && (
          <Tooltip>
            <TooltipTrigger asChild><Info className="h-3 w-3 cursor-help" /></TooltipTrigger>
            <TooltipContent className="max-w-xs text-xs">{def.formula}{def.provisional ? " (provisional)" : ""}</TooltipContent>
          </Tooltip>
        )}
      </p>
      <p className="mt-1 flex items-center gap-1 text-xl font-semibold tabular-nums">
        {alert && <AlertTriangle className="h-4 w-4 text-amber-600" aria-label="needs attention" />}
        {value}
      </p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
      <CardContent className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</CardContent>
    </Card>
  );
}

export default function Executive() {
  const today = new Date().toISOString().slice(0, 10);
  const [range, setRange] = useState({ start: today.slice(0, 8) + "01", end: today });
  const { data } = useQuery({
    queryKey: ["executive", range],
    queryFn: async () => (await getExecutiveDashboard(range)).data,
    refetchInterval: 60000,
  });
  const { data: kpiList = [] } = useQuery({ queryKey: ["kpi-defs"], queryFn: async () => (await getKpiDefinitions()).data });
  const defs = Object.fromEntries(kpiList.map((k: any) => [k.key, k]));
  if (!data) return <MainLayout title="Management Dashboard" subtitle="Executive KPIs and order pipeline"><p className="p-6 text-sm text-muted-foreground">Loading…</p></MainLayout>;
  const { orders: o, production: p, inventory: inv, fulfilment: f, finance: fin, capacity: cap } = data;
  const maxStage = Math.max(...data.pipeline.map((s: any) => s.quantity), 1);

  return (
    <MainLayout title="Management Dashboard" subtitle="Executive KPIs and order pipeline">
    <TooltipProvider>
      <div className="mx-auto w-full max-w-6xl space-y-4 p-6">
        <div className="flex flex-wrap items-end gap-3">
          <p className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
            <LineChart className="h-4 w-4 text-primary" />
            Orders, production, dispatch and invoices count within the period; stock, WIP and AR are as of now. Hover ⓘ for each KPI's formula.
          </p>
          <div><Label className="text-xs">From</Label><Input type="date" value={range.start} onChange={(e) => e.target.value && setRange({ ...range, start: e.target.value })} /></div>
          <div><Label className="text-xs">To</Label><Input type="date" value={range.end} onChange={(e) => e.target.value && setRange({ ...range, end: e.target.value })} /></div>
        </div>
        {!data.business_rules?.confirmed && (
          <Card className="border-amber-500/50">
            <CardContent className="py-3 text-sm text-amber-700 dark:text-amber-300">
              Manufacturing policies are awaiting client sign-off. Current configured rules: incoming QC {data.business_rules?.incoming_qc_required ? "required" : "not required"}, overhead {data.business_rules?.overhead_method} at {money(data.business_rules?.overhead_rate)}, open POs {data.business_rules?.include_open_purchase_orders_in_mrp ? "included" : "excluded"} in MRP, safety stock {data.business_rules?.protect_safety_stock_in_mrp ? "protected" : "not protected"}, partial fulfillment {data.business_rules?.allow_partial_production_and_dispatch ? "allowed" : "disabled"}.
              {data.business_rules?.notes ? ` Notes: ${data.business_rules.notes}` : ""}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Order pipeline (units)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {data.pipeline.map((s: any) => (
              <div key={s.stage} className="grid grid-cols-[160px_1fr_80px] items-center gap-3 text-sm" title={`${s.stage}: ${num(s.quantity, 2)}`}>
                <span className="text-muted-foreground">{s.stage}</span>
                <div className="h-3 rounded-r bg-muted/40">
                  <div className="h-3 rounded-r bg-primary" style={{ width: `${(s.quantity / maxStage) * 100}%` }} />
                </div>
                <span className="text-right tabular-nums">{num(s.quantity, 2)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Section title="Sales / orders">
          <Tile defs={defs} label="Total orders" value={num(o.total)} sub={`${num(o.pending)} pending · ${num(o.cancelled)} cancelled`} />
          <Tile defs={defs} label="Active (confirmed + partly shipped)" value={num(o.active)} sub={`Order book ${money(o.order_book_value)}`} />
          <Tile defs={defs} label="Completed" value={num(o.completed)} sub={`${num(o.partially_fulfilled)} partially fulfilled`} />
          <Tile defs={defs} kpi="order_fulfilment_percent" label="Order fulfilment" value={`${num(o.order_fulfilment_percent, 1)}%`} sub={`${num(o.delayed)} delayed`} alert={o.delayed > 0} />
        </Section>

        <Section title="Production">
          <Tile defs={defs} label="Active production orders" value={num(p.active)} sub={`${num(p.in_production)} in production · ${num(p.material_pending)} material pending`} />
          <Tile defs={defs} kpi="production_completion_percent" label="Production completion" value={`${num(p.production_completion_percent, 1)}%`} sub={`${num(p.partially_completed)} partial · ${num(p.completed)} done`} />
          <Tile defs={defs} kpi="qa_pass_rate_percent" label="QA pass rate" value={`${num(p.qa_pass_rate_percent, 1)}%`} sub={`${num(p.qa_pending)} QA checks pending · ${num(p.rework_orders)} rework`} />
          <Tile defs={defs} kpi="delayed_order" label="Delayed production" value={num(p.delayed)} sub={`WIP ${num(p.wip_units, 2)} units`} alert={p.delayed > 0} />
        </Section>

        <Section title="Inventory">
          <Tile defs={defs} kpi="material_availability_percent" label="Material availability" value={`${num(inv.material_availability_percent, 1)}%`} sub={`${num(inv.rm_shortage_count)} shortages`} alert={inv.rm_shortage_count > 0} />
          <Tile defs={defs} kpi="wip_value" label="WIP value" value={money(inv.wip_value)} />
          <Tile defs={defs} kpi="fg_available" label="FG available" value={num(inv.fg_available, 2)} sub={`${num(inv.fg_allocated, 2)} allocated · ${num(inv.fg_qa_pending, 2)} QA pending`} />
          <Tile defs={defs} label="Inventory value" value={money(inv.inventory_value)} sub={`${num(inv.fg_quarantine, 2)} FG in quarantine`} />
        </Section>

        <Section title="Fulfilment">
          <Tile defs={defs} label="Ready for dispatch" value={num(f.ready_for_dispatch)} sub={`${num(f.in_picking)} in picking / packing`} />
          <Tile defs={defs} label="Dispatched" value={num(f.dispatched)} sub={`${num(f.allocated_awaiting_pick, 2)} units allocated, not picked`} />
          <Tile defs={defs} label="Pending / partial fulfilment" value={`${num(f.pending_fulfilment)} / ${num(f.partial_fulfilment)}`} />
          <Tile defs={defs} kpi="on_time_delivery_percent" label="On-time dispatch" value={`${num(f.on_time_delivery_percent, 1)}%`} />
        </Section>

        <Section title="Finance">
          <Tile defs={defs} kpi="revenue" label="Invoiced in period" value={money(fin.invoice_value_period)} sub={`All time ${money(fin.invoice_value_total)}`} />
          <Tile defs={defs} kpi="ar_outstanding" label="AR outstanding" value={money(fin.ar_outstanding)} sub={`Overdue ${money(fin.ar_overdue)}`} alert={fin.ar_overdue > 0} />
          <Tile defs={defs} kpi="collections" label="Collections in period" value={money(fin.collections_period)} />
          <Tile defs={defs} kpi="ar_overdue" label="AR overdue" value={money(fin.ar_overdue)} alert={fin.ar_overdue > 0} />
        </Section>

        <Section title="Capacity (next 7 days)">
          <Tile defs={defs} kpi="machine_utilisation_percent" label="Machine utilisation" value={`${num(cap.machine_utilisation_percent, 1)}%`} />
          <Tile defs={defs} kpi="manpower_utilisation_percent" label="Manpower utilisation" value={`${num(cap.manpower_utilisation_percent, 1)}%`} />
          <Tile defs={defs} label="Overloaded resources" value={num(cap.overloaded_resources.length)} sub={cap.overloaded_resources.join(", ")} alert={cap.overloaded_resources.length > 0} />
          <Tile defs={defs} label="Operations without manpower" value={num(cap.manpower_shortages)} alert={cap.manpower_shortages > 0} />
        </Section>

        {inv.rm_shortages.length > 0 && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Material shortages</CardTitle></CardHeader>
            <CardContent className="text-xs">
              {inv.rm_shortages.map((s: any, i: number) => (
                <p key={i}>{s.item}: {s.short !== undefined ? `short ${num(s.short, 2)} for ${s.production_order}` : `on hand ${num(s.on_hand, 2)} ≤ reorder point ${num(s.reorder_point, 2)}`}</p>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Delayed customer orders</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-xs">
              {o.delayed_list.length === 0 && <p className="text-muted-foreground">None.</p>}
              {o.delayed_list.map((d: any) => (
                <Link key={d.production_order} to={`/order-trace?type=sales_order&value=${d.sales_order}`} className="block hover:underline">
                  SO-{d.sales_order} · {d.customer} · {d.order_number} {d.product} · planned end {new Date(d.planned_end).toLocaleDateString()}
                </Link>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Open dispatches</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-xs">
              {f.open_dispatches.length === 0 && <p className="text-muted-foreground">None.</p>}
              {f.open_dispatches.map((d: any) => (
                <Link key={d.dispatch} to="/fulfilment" className="block hover:underline">
                  {d.number} · SO-{d.sales_order} · {d.customer} · {d.status}
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">KPI definitions</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr><th className="p-2 text-left">KPI</th><th className="text-left">Formula</th><th className="text-left">Used on</th><th className="pr-2 text-left">Status</th></tr>
              </thead>
              <tbody>
                {kpiList.map((k: any) => (
                  <tr key={k.key} className="border-t border-border align-top">
                    <td className="p-2 font-medium">{k.name}</td>
                    <td className="py-2">{k.formula}<div className="text-muted-foreground">{k.scope}</div></td>
                    <td className="py-2">{(k.dashboards || []).map((d: string) => d.replace(/_/g, " ")).join(", ")}</td>
                    <td className="py-2 pr-2">{k.provisional ? "Awaiting sign-off" : "Agreed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
    </MainLayout>
  );
}
