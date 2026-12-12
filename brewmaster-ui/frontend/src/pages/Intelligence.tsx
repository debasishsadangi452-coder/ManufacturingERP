import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { apiError } from "@/lib/trackB";
import { MainLayout } from "@/components/layout/MainLayout";

const get = async (path: string) => (await api.get(`/api/solinst/${path}`)).data;
const usd = (n: number) => n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function Intelligence() {
  const { user } = useAuth();
  const isExec = ["admin", "finance"].includes(user?.role ?? "");
  const forecast = useQuery({ queryKey: ["sl-forecast"], queryFn: () => get("forecast/") });
  const config = useQuery({ queryKey: ["sl-config"], queryFn: () => get("quote-config/") });
  const exec = useQuery({ queryKey: ["sl-exec"], queryFn: () => get("executive/"), enabled: isExec });

  const [sonde, setSonde] = useState("Manta+ 30");
  const [sensors, setSensors] = useState<string[]>(["pH"]);
  const [cable, setCable] = useState("20");
  const [qty, setQty] = useState("1");
  const quote = useMutation({
    mutationFn: () => api.post("/api/solinst/quote-config/", { sonde, sensors, cable_m: cable, quantity: qty }).then((r) => r.data),
    onError: (e) => toast.error(apiError(e)),
  });
  const [rfqText, setRfqText] = useState("10 x Levelogger 5 M10\n3 x Eureka Manta+ 20 Sonde");
  const rfq = useMutation({
    mutationFn: () => api.post("/api/solinst/rfq/", { text: rfqText }).then((r) => r.data),
    onError: (e) => toast.error(apiError(e)),
  });
  const canOrder = ["admin", "sales"].includes(user?.role ?? "");
  const customers = useQuery({ queryKey: ["sl-customers"], queryFn: async () => (await api.get("/api/sales/customers/")).data, enabled: canOrder });
  const emails = useQuery({ queryKey: ["sl-rfq-emails"], queryFn: () => get("rfq/emails/"), enabled: canOrder });
  const [customer, setCustomer] = useState("");
  const [created, setCreated] = useState<any>(null);
  const makeOrder = useMutation({
    mutationFn: (kind: "quote" | "rfq") =>
      kind === "quote"
        ? api.post("/api/solinst/quote-config/order/", { customer, sonde, sensors, cable_m: cable, quantity: qty }).then((r) => r.data)
        : api.post("/api/solinst/rfq/order/", { customer, text: rfqText }).then((r) => r.data),
    onSuccess: (d) => { setCreated(d); toast.success(`${d.reference} created, waiting for approval`); },
    onError: (e) => toast.error(apiError(e)),
  });
  const customerPicker = canOrder && (
    <div className="flex flex-wrap items-center gap-2">
      <select className="h-9 rounded-md border bg-background px-2 text-sm" value={customer} onChange={(e) => setCustomer(e.target.value)}>
        <option value="">Customer for the order…</option>
        {((customers.data?.results ?? customers.data) ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {created && <span className="text-xs text-muted-foreground">{created.reference} for {created.customer}: {created.next}</span>}
    </div>
  );
  const finished = useQuery({ queryKey: ["sl-finished"], queryFn: async () => (await api.get("/api/inventory/items/")).data });
  const [atpItem, setAtpItem] = useState("");
  const [atpQty, setAtpQty] = useState("10");
  const atp = useMutation({
    mutationFn: () => get(`atp/?item=${atpItem}&quantity=${atpQty}`),
    onError: (e) => toast.error(apiError(e)),
  });
  const toggle = (s: string) => setSensors((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  return (
    <MainLayout title="Intelligence" subtitle="Forecasts, configure-to-order quoting and RFQ drafting">
      <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
        <Tabs defaultValue={isExec ? "exec" : "forecast"}>
          <TabsList className="flex-wrap">
            {isExec && <TabsTrigger value="exec">Executive</TabsTrigger>}
            <TabsTrigger value="forecast">Demand &amp; replenishment</TabsTrigger>
            <TabsTrigger value="configure">Configure &amp; quote</TabsTrigger>
            <TabsTrigger value="rfq">RFQ to quotation</TabsTrigger>
            <TabsTrigger value="atp">Can we promise it?</TabsTrigger>
          </TabsList>

          {isExec && (
            <TabsContent value="exec" className="space-y-3">
              <Card><CardHeader><CardTitle className="text-base">What needs attention</CardTitle></CardHeader>
                <CardContent><ul className="list-disc space-y-1 pl-5 text-sm">{(exec.data?.headlines ?? []).map((h: string) => <li key={h}>{h}</li>)}</ul></CardContent></Card>
            </TabsContent>
          )}

          <TabsContent value="forecast" className="space-y-4">
            <Card><CardHeader><CardTitle className="text-base">Seasonal forecast vs stock (next 3 months)</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto"><Table>
                <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="text-right">Forecast</TableHead><TableHead className="text-right">On hand</TableHead><TableHead className="text-right">Shortfall</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
                <TableBody>{(forecast.data?.replenishment ?? []).map((a: any) => (
                  <TableRow key={a.sku}><TableCell>{a.item}</TableCell><TableCell className="text-right">{a.forecast_units}</TableCell><TableCell className="text-right">{a.on_hand}</TableCell>
                    <TableCell className="text-right">{a.shortfall || "-"}</TableCell><TableCell><Badge variant={a.shortfall ? "destructive" : "outline"}>{a.action}</Badge></TableCell></TableRow>
                ))}</TableBody></Table></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Distributor sell-through</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto"><Table>
                <TableHeader><TableRow><TableHead>Distributor</TableHead><TableHead>Region</TableHead><TableHead className="text-right">Units (3 yrs)</TableHead><TableHead className="text-right">Last 90 days</TableHead></TableRow></TableHeader>
                <TableBody>{(forecast.data?.distributors ?? []).map((r: any) => (
                  <TableRow key={r.distributor}><TableCell>{r.distributor}</TableCell><TableCell>{r.region}</TableCell><TableCell className="text-right">{r.units}</TableCell><TableCell className="text-right">{r.last_90_days}</TableCell></TableRow>
                ))}</TableBody></Table></CardContent></Card>
          </TabsContent>

          <TabsContent value="configure">
            <Card><CardHeader><CardTitle className="text-base">Eureka sonde configurator</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <select className="rounded-md border bg-background p-2 text-sm" value={sonde} onChange={(e) => setSonde(e.target.value)}>
                    {Object.keys(config.data?.sondes ?? {}).map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <Input className="w-28" type="number" value={cable} onChange={(e) => setCable(e.target.value)} placeholder="Cable m" />
                  <Input className="w-24" type="number" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(config.data?.sensors ?? {}).map((s) => (
                    <Button key={s} size="sm" variant={sensors.includes(s) ? "default" : "outline"} onClick={() => toggle(s)}>{s}</Button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => quote.mutate()} disabled={quote.isPending}>Validate &amp; price</Button>
                  {canOrder && <Button variant="outline" disabled={!customer || !quote.data?.valid || makeOrder.isPending} onClick={() => makeOrder.mutate("quote")}>Create order for approval</Button>}
                </div>
                {customerPicker}
                {quote.data && (
                  <div className="space-y-1 text-sm">
                    {quote.data.problems.map((p: string) => <p key={p} className="text-destructive">{p}</p>)}
                    {quote.data.lines.map((l: any) => <p key={l.description}>{l.description}: {usd(l.amount)}</p>)}
                    <p className="font-medium">Unit {usd(quote.data.unit_price)} × {quote.data.quantity} = {usd(quote.data.total)} {quote.data.valid ? <Badge>valid</Badge> : <Badge variant="destructive">not valid</Badge>}</p>
                  </div>
                )}
              </CardContent></Card>
          </TabsContent>

          <TabsContent value="atp">
            <Card><CardHeader><CardTitle className="text-base">Available to promise</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <select className="h-9 rounded-md border bg-background px-2 text-sm" value={atpItem} onChange={(e) => setAtpItem(e.target.value)}>
                    <option value="">Product…</option>
                    {((finished.data?.results ?? finished.data) ?? []).filter((i: any) => i.category === "finished_good").map((i: any) => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                  <Input className="w-28" value={atpQty} onChange={(e) => setAtpQty(e.target.value)} />
                  <Button disabled={!atpItem || atp.isPending} onClick={() => atp.mutate()}>Check</Button>
                </div>
                {atp.data && (
                  <div className="space-y-1 text-sm">
                    <p className="font-medium">{atp.data.verdict}</p>
                    <p>On hand {atp.data.on_hand} · in production {atp.data.in_production}</p>
                    {atp.data.by_site.filter((s: any) => s.available > 0).map((s: any) => <p key={s.site}>{s.site} {s.name}: {s.available}</p>)}
                  </div>
                )}
              </CardContent></Card>
          </TabsContent>

          <TabsContent value="rfq">
            <Card><CardHeader><CardTitle className="text-base">Paste an RFQ</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {canOrder && (emails.data?.length ?? 0) > 0 && (
                  <select className="h-9 rounded-md border bg-background px-2 text-sm" defaultValue="" onChange={(e) => {
                    const m = emails.data.find((x: any) => String(x.id) === e.target.value);
                    if (m) setRfqText(m.body);
                  }}>
                    <option value="">Load from an inbound email…</option>
                    {emails.data.map((m: any) => <option key={m.id} value={m.id}>{m.sender}: {m.subject}</option>)}
                  </select>
                )}
                <textarea className="h-32 w-full rounded-md border bg-background p-2 text-sm" value={rfqText} onChange={(e) => setRfqText(e.target.value)} />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => rfq.mutate()} disabled={rfq.isPending}>Draft quotation</Button>
                  {canOrder && <Button variant="outline" disabled={!customer || !rfq.data || makeOrder.isPending} onClick={() => makeOrder.mutate("rfq")}>Create order for approval</Button>}
                </div>
                {customerPicker}
                {rfq.data && (
                  <div className="space-y-1 text-sm">
                    {rfq.data.lines.map((l: any) => <p key={l.sku}>{l.quantity} × {l.item} ({l.sku}) = {usd(l.amount)}</p>)}
                    {rfq.data.unmatched.map((u: string) => <p key={u} className="text-destructive">Could not match: {u}</p>)}
                    <p className="font-medium">Total {usd(rfq.data.total)}</p>
                    <p className="text-xs text-muted-foreground">{rfq.data.status}</p>
                  </div>
                )}
              </CardContent></Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
