import { MainLayout } from "@/components/layout/MainLayout";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Boxes, PackageCheck, Printer, Truck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getSalesOrders } from "@/lib/api";
import { RoutePlanner } from "@/components/solinst/RoutePlanner";
import {
  allocateOrder, apiError, createDispatch, dispatchStep, getFgInventory, getOrderFulfilment, openDocument,
  releaseAllocation, type DocumentType,
} from "@/lib/trackB";

const fmt = (n: any) => (n === null || n === undefined ? "—" : Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 }));

// Next workflow step for each dispatch status (TB-11).
const NEXT: Record<string, { step: string; label: string }> = {
  picking: { step: "pick", label: "Confirm pick" },
  picked: { step: "pack", label: "Pack" },
  packed: { step: "stage", label: "Stage" },
  staged: { step: "prepare", label: "Prepare shipment" },
  prepared: { step: "verify", label: "Verify dispatch" },
  verified: { step: "confirm", label: "Confirm dispatch" },
  dispatched: { step: "deliver", label: "Mark delivered" },
};
const FLOW = ["picking", "picked", "packed", "staged", "prepared", "verified", "dispatched", "delivered"];
const MODES = [["road", "Road"], ["sea", "Sea"], ["air", "Air"], ["rail", "Rail"], ["courier", "Courier"], ["customer_pickup", "Customer pickup"]];

async function printDoc(type: DocumentType, id: number) {
  try { await openDocument(type, id); } catch (e) { toast.error("Could not open document", { description: apiError(e) }); }
}

function OrderPanel({ orderId }: { orderId: number }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["fulfil", orderId], queryFn: async () => (await getOrderFulfilment(orderId)).data });
  const [pickQty, setPickQty] = useState<Record<number, string>>({});
  const [prep, setPrep] = useState<any | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["fulfil", orderId] }); qc.invalidateQueries({ queryKey: ["fg-inventory"] }); qc.invalidateQueries({ queryKey: ["sales-orders"] }); };
  const run = useMutation({
    mutationFn: (fn: () => Promise<any>) => fn(),
    onSuccess: (res: any) => {
      refresh();
      const msgs = res?.data?.messages;
      if (msgs?.length) toast.info(msgs.join(" ")); else toast.success("Saved");
      if (res?.data?.invoice_error) toast.warning("Dispatched, but not invoiced", { description: res.data.invoice_error });
    },
    onError: (e) => toast.error("Not saved", { description: apiError(e) }),
  });
  if (!data) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;

  const pickLines = data.lines
    .filter((l: any) => pickQty[l.order_item_id])
    .map((l: any) => ({ order_item_id: l.order_item_id, quantity: Number(pickQty[l.order_item_id]) }));

  return (
    <div className="space-y-4">
      <RoutePlanner key={orderId} orderId={orderId} status={data.status} />
      <Card>
        <CardHeader className="flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm">SO-{data.sales_order} · {data.customer} · {data.status}</CardTitle>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => run.mutate(() => allocateOrder(orderId))}>
              <Boxes className="mr-1 h-4 w-4" />Allocate QA-approved FG
            </Button>
            <Button size="sm" onClick={() => run.mutate(() => createDispatch({ sales_order: orderId, lines: pickLines.length ? pickLines : undefined }))}>
              <PackageCheck className="mr-1 h-4 w-4" />Create pick list
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <table className="w-full text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="text-left">Item</th><th className="text-right">Ordered</th><th className="text-right">Price</th>
                <th className="text-right">Allocated</th><th className="text-right">Picked</th><th className="text-right">Dispatched</th>
                <th className="text-right">Invoiced</th><th className="text-right">Remaining</th><th className="text-right">Free FG</th>
                <th className="text-right">Pick qty</th>
              </tr>
            </thead>
            <tbody>
              {data.lines.map((l: any) => (
                <tr key={l.order_item_id} className="border-t border-border">
                  <td className="py-1 text-left">{l.item}</td>
                  <td className="text-right">{fmt(l.ordered)}</td>
                  <td className="text-right">{fmt(l.unit_price)}</td>
                  <td className="text-right">{fmt(l.allocated)}</td>
                  <td className="text-right">{fmt(l.picked)}</td>
                  <td className="text-right">{fmt(l.dispatched)}</td>
                  <td className="text-right">{fmt(l.invoiced)}</td>
                  <td className="text-right">{fmt(l.remaining)}</td>
                  <td className="text-right">{fmt(l.free_fg)}</td>
                  <td className="w-24 text-right">
                    <Input className="h-7 text-right" type="number" min={0} placeholder="all" value={pickQty[l.order_item_id] || ""}
                      onChange={(e) => setPickQty({ ...pickQty, [l.order_item_id]: e.target.value })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.allocations.filter((a: any) => a.status === "active").length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {data.allocations.filter((a: any) => a.status === "active").map((a: any) => (
                <Badge key={a.id} variant="secondary" className="gap-2">
                  ALLOC-{a.id}: {fmt(a.open_quantity)} {a.item_name}
                  <button type="button" className="underline" onClick={() => run.mutate(() => releaseAllocation(a.id))}>release</button>
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {data.dispatches.map((d: any) => {
        const next = NEXT[d.status];
        const at = FLOW.indexOf(d.status);
        return (
          <Card key={d.id}>
            <CardContent className="space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Truck className="h-4 w-4 text-primary" />
                <span className="font-mono text-sm font-semibold">{d.dispatch_number}</span>
                <Badge variant="outline">{d.status_display}</Badge>
                {d.shipment_mode && <Badge variant="secondary">{d.shipment_mode_display}{d.carrier ? ` · ${d.carrier}` : ""}</Badge>}
                {d.invoice_number && <Badge variant="secondary">{d.invoice_number}</Badge>}
                <span className="flex-1" />
                <Button size="sm" variant="ghost" onClick={() => printDoc("delivery_note", d.id)}><Printer className="mr-1 h-4 w-4" />Delivery note</Button>
                <Button size="sm" variant="ghost" onClick={() => printDoc("dispatch_note", d.id)}><Printer className="mr-1 h-4 w-4" />Dispatch note</Button>
                {d.invoice && <Button size="sm" variant="ghost" onClick={() => printDoc("invoice", d.invoice)}><Printer className="mr-1 h-4 w-4" />Invoice</Button>}
                {next && (
                  <Button size="sm" onClick={() => next.step === "prepare"
                    ? setPrep({ id: d.id, shipment_mode: d.shipment_mode || "road", carrier: d.carrier, shipment_reference: d.shipment_reference, vehicle_number: d.vehicle_number, driver_name: d.driver_name, expected_delivery: d.expected_delivery || "" })
                    : run.mutate(() => dispatchStep(d.id, next.step))}>
                    {next.label}<ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                )}
                {at >= 0 && at < 6 && <Button size="sm" variant="outline" onClick={() => run.mutate(() => dispatchStep(d.id, "cancel"))}>Cancel</Button>}
              </div>
              <div className="flex gap-1">
                {FLOW.map((s, i) => <div key={s} title={s} className={`h-1.5 flex-1 rounded ${i <= at ? "bg-primary" : "bg-muted"}`} />)}
              </div>
              <p className="text-xs text-muted-foreground">
                {d.lines.map((l: any) => `${fmt(l.quantity || l.requested_quantity)} ${l.item_name}`).join(", ")}
                {d.invoice_error ? ` · Invoice not created: ${d.invoice_error}` : ""}
              </p>
            </CardContent>
          </Card>
        );
      })}

      <Dialog open={!!prep} onOpenChange={(o) => !o && setPrep(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Shipment details</DialogTitle></DialogHeader>
          {prep && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Mode</Label>
                <Select value={prep.shipment_mode} onValueChange={(v) => setPrep({ ...prep, shipment_mode: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{MODES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {[["carrier", "Carrier"], ["shipment_reference", "AWB / B/L / LR no."], ["vehicle_number", "Vehicle"], ["driver_name", "Driver"]].map(([k, l]) => (
                <div key={k}><Label className="text-xs">{l}</Label><Input value={prep[k] || ""} onChange={(e) => setPrep({ ...prep, [k]: e.target.value })} /></div>
              ))}
              <div><Label className="text-xs">Expected delivery</Label><Input type="date" value={prep.expected_delivery || ""} onChange={(e) => setPrep({ ...prep, expected_delivery: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => { const { id, ...data } = prep; if (!data.expected_delivery) delete data.expected_delivery; run.mutate(() => dispatchStep(id, "prepare", data)); setPrep(null); }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FgInventory() {
  const { data: rows = [] } = useQuery({ queryKey: ["fg-inventory"], queryFn: async () => (await getFgInventory()).data });
  return (
    <Card>
      <CardContent className="p-0">
        <table className="w-full text-sm tabular-nums">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="p-2 text-left">Finished good</th><th className="text-right">Produced</th><th className="text-right">QA pending</th>
              <th className="text-right">QA approved</th><th className="text-right">Rejected</th><th className="text-right">Quarantine</th>
              <th className="text-right">Rework</th><th className="text-right">On hand</th><th className="text-right">Allocated</th>
              <th className="text-right">Available</th><th className="pr-2 text-right">Dispatched</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any) => (
              <tr key={r.item_id} className="border-t border-border">
                <td className="p-2">{r.item}</td><td className="text-right">{fmt(r.produced)}</td>
                <td className="text-right text-amber-600">{fmt(r.qa_pending)}</td><td className="text-right">{fmt(r.qa_approved)}</td>
                <td className="text-right text-red-600">{fmt(r.qa_rejected)}</td><td className="text-right">{fmt(r.qa_quarantine)}</td>
                <td className="text-right">{fmt(r.qa_rework)}</td><td className="text-right">{fmt(r.on_hand)}</td>
                <td className="text-right">{fmt(r.allocated)}</td><td className="text-right font-semibold">{fmt(r.available)}</td>
                <td className="pr-2 text-right">{fmt(r.dispatched)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="p-3 text-xs text-muted-foreground">Available stock excludes active allocations, protected service spares and stock awaiting QA release.</p>
      </CardContent>
    </Card>
  );
}

export default function Fulfilment() {
  const { data: orders = [] } = useQuery({ queryKey: ["sales-orders"], queryFn: async () => (await getSalesOrders()).data });
  const open = orders.filter((o: any) => ["confirmed", "shipped", "delivered"].includes(o.status));
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <MainLayout title="Fulfilment & Dispatch" subtitle="Allocation, picking, dispatch and invoicing">
    <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold"><Truck className="h-6 w-6 text-primary" /> Fulfilment &amp; Dispatch</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Allocate QA-approved finished goods to a customer order, then pick → pack → stage → prepare → verify → dispatch.
          Each dispatch is invoiced at the order's agreed price.
        </p>
      </div>
      <Tabs defaultValue="orders">
        <TabsList><TabsTrigger value="orders">Orders</TabsTrigger><TabsTrigger value="fg">FG inventory</TabsTrigger></TabsList>
        <TabsContent value="orders" className="mt-4 grid gap-4 md:grid-cols-[260px_1fr]">
          <div className="space-y-1">
            {open.map((o: any) => (
              <button key={o.id} type="button" onClick={() => setSelected(o.id)}
                className={`w-full rounded-md border p-2 text-left text-sm ${selected === o.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"}`}>
                <div className="flex justify-between"><span className="font-mono">SO-{o.id}</span><span className="text-xs text-muted-foreground">{o.status}</span></div>
                <p className="truncate text-xs text-muted-foreground">{o.customer_name || o.customer}</p>
              </button>
            ))}
            {open.length === 0 && <p className="text-sm text-muted-foreground">No confirmed orders.</p>}
          </div>
          <div>{selected ? <OrderPanel orderId={selected} /> : <p className="p-6 text-sm text-muted-foreground">Pick an order.</p>}</div>
        </TabsContent>
        <TabsContent value="fg" className="mt-4"><FgInventory /></TabsContent>
      </Tabs>
    </div>
    </MainLayout>
  );
}
