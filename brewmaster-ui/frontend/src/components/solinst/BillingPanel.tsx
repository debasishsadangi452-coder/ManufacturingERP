import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiError, openDocument } from "@/lib/trackB";
import { fieldClass, money, solinstGet, solinstPost } from "./workflows";

type Amount = number | string;
interface Plan {
  id: number; plan: string; customer: string; customer_id: number; serial: string; sim: string;
  interval: string; charge: Amount; tax: string; active: boolean; renews_on: string; due: boolean; remind_on: string;
}
interface Journal {
  number: string; status: string;
  lines: { account: string; debit: Amount; credit: Amount; description: string }[];
}
interface Billing {
  plans: Plan[];
  customers: { id: number; name: string }[];
  instruments: { id: number; serial: string }[];
  tax_codes: { id: number; name: string; rate: Amount }[];
  hardware_orders: { id: number; customer_id: number; total_amount: Amount }[];
  bills: { id: number; invoice: number; customer: string; start: string; end: string; tax: Amount;
    total: Amount; deferred: Amount; eligible: boolean; ledger: Journal | null; recognition: Journal | null;
    lines: { item: string; amount: Amount; category: string }[] }[];
  transfers: { id: number; number: string; from: string; to: string; value: Amount; ledger: Journal | null }[];
}

function Ledger({ entry }: { entry: Journal | null }) {
  if (!entry) return <p className="text-sm text-muted-foreground">Journal awaiting posting.</p>;
  return <details className="rounded border p-3 text-sm">
    <summary className="cursor-pointer font-medium">Ledger {entry.number} · {entry.status}</summary>
    <div className="mt-2 grid grid-cols-[1fr_auto_auto] gap-2">
      <span>Account</span><span>Debit</span><span>Credit</span>
      {entry.lines.map((row, index) => <div key={index} className="contents">
        <span title={row.description}>{row.account}</span><span>{money(row.debit)}</span><span>{money(row.credit)}</span>
      </div>)}
    </div>
  </details>;
}

const blank = { instrument: "", customer: "", sim_id: "", plan: "Cloud and SIM", interval: "annual",
  charge: "", tax_code: "", starts_on: "", reminder_days: "14" };

export function BillingPanel() {
  const client = useQueryClient();
  const [form, setForm] = useState(blank);
  const [billing, setBilling] = useState<number>();
  const [order, setOrder] = useState("");
  const [freight, setFreight] = useState("");
  const query = useQuery({ queryKey: ["sl-billing"], queryFn: () => solinstGet<Billing>("billing/") });
  const data = query.data;
  const selected = data?.plans.find(plan => plan.id === billing);
  const set = (name: keyof typeof form, value: string) => setForm(current => ({ ...current, [name]: value }));
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["sl-billing"] });
    void client.invalidateQueries({ queryKey: ["sl-control-tower"] });
    void client.invalidateQueries({ queryKey: ["invoices"] });
  };
  const act = useMutation({
    mutationFn: ({ path, payload }: { path: string; payload?: object }) => solinstPost(path, payload),
    onSuccess: () => { refresh(); toast.success("Saved"); },
    onError: error => toast.error(apiError(error)),
  });
  const save = useMutation({
    mutationFn: () => solinstPost("billing/", form),
    onSuccess: () => { setForm(blank); refresh(); toast.success("Cloud subscription created"); },
    onError: error => toast.error(apiError(error)),
  });
  const process = useMutation({
    mutationFn: () => solinstPost<{ reminders: number; invoices: number; recognized: number; errors: string[] }>("billing/process/"),
    onSuccess: (result) => {
      refresh();
      toast.info(`${result.reminders} reminders, ${result.invoices} invoices, ${result.recognized} revenue postings`);
    },
    onError: error => toast.error(apiError(error)),
  });
  if (query.isError) return <p role="alert" className="text-sm text-destructive">{apiError(query.error)}</p>;
  if (!data) return <p className="text-sm text-muted-foreground">Loading Cloud and SIM billing…</p>;
  return <div className="space-y-4">
    <Card>
      <CardHeader><CardTitle className="text-base">Cloud and SIM subscriptions</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <Button size="sm" variant="outline" disabled={process.isPending} onClick={() => process.mutate()}>
          Process due invoices and reminders
        </Button>
        {process.data?.errors.map(error => <p className="text-sm text-destructive" key={error}>{error}</p>)}
        {data.plans.length === 0 && <p className="text-sm text-muted-foreground">No Cloud or SIM plans yet.</p>}
        {data.plans.map(plan => <div key={plan.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 text-sm">
          <div>
            <p className="font-medium">{plan.plan} · {plan.serial} · {plan.customer}</p>
            <p className="text-muted-foreground">SIM {plan.sim} · {money(plan.charge)} {plan.interval}
              {plan.tax && ` · ${plan.tax}`} · Renews {plan.renews_on} · Reminder {plan.remind_on}</p>
          </div>
          <div className="flex gap-2">
            <Badge variant={plan.due ? "secondary" : "outline"}>{plan.due ? "Invoice due" : plan.active ? "Active" : "Paused"}</Badge>
            {plan.due && <Button size="sm" variant="outline" onClick={() => {
              setBilling(plan.id); setOrder(""); setFreight("");
            }}>Prepare invoice</Button>}
            <Button size="sm" variant="ghost" disabled={act.isPending} onClick={() =>
              act.mutate({ path: `billing/plans/${plan.id}/status/`, payload: { active: !plan.active } })}>
              {plan.active ? "Pause" : "Resume"}
            </Button>
          </div>
        </div>)}
        {selected && <form className="space-y-2 rounded border p-3" onSubmit={event => {
          event.preventDefault();
          act.mutate({ path: `billing/plans/${selected.id}/invoice/`, payload: {
            period_start: selected.renews_on, ...(order ? { hardware_order: order, freight: freight || "0" } : {}),
          } }, { onSuccess: () => setBilling(undefined) });
        }}>
          <p className="text-sm font-medium">Invoice {selected.customer} for the period starting {selected.renews_on}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-sm">Include delivered hardware order
              <select className={fieldClass} value={order} onChange={event => setOrder(event.target.value)}>
                <option value="">Subscription only</option>
                {data.hardware_orders.filter(item => item.customer_id === selected.customer_id).map(item =>
                  <option key={item.id} value={item.id}>SO-{item.id} · {money(item.total_amount)}</option>)}
              </select>
            </label>
            {order && <label className="text-sm">Shipping charge<Input type="number" min={0} step="0.01" value={freight}
              onChange={event => setFreight(event.target.value)} /></label>}
          </div>
          <Button size="sm" disabled={act.isPending}>Issue invoice and post ledger</Button>
        </form>}
        <details className="rounded border p-3">
          <summary className="cursor-pointer text-sm font-medium">Add Cloud and SIM plan</summary>
          <form className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={event => { event.preventDefault(); save.mutate(); }}>
            <label className="text-sm">Instrument
              <select className={fieldClass} value={form.instrument} onChange={e => set("instrument", e.target.value)} required>
                <option value="">Choose serial</option>{data.instruments.map(row => <option key={row.id} value={row.id}>{row.serial}</option>)}
              </select>
            </label>
            <label className="text-sm">Customer
              <select className={fieldClass} value={form.customer} onChange={e => set("customer", e.target.value)} required>
                <option value="">Choose customer</option>{data.customers.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </label>
            <label className="text-sm">SIM ID<Input required value={form.sim_id} onChange={e => set("sim_id", e.target.value)} /></label>
            <label className="text-sm">Plan<Input required value={form.plan} onChange={e => set("plan", e.target.value)} /></label>
            <label className="text-sm">Billing interval
              <select className={fieldClass} value={form.interval} onChange={e => set("interval", e.target.value)}>
                <option value="annual">Annual</option><option value="monthly">Monthly</option>
              </select>
            </label>
            <label className="text-sm">Charge (USD)<Input type="number" min="0.01" step="0.01" required
              value={form.charge} onChange={e => set("charge", e.target.value)} /></label>
            <label className="text-sm">Sales tax code
              <select className={fieldClass} value={form.tax_code} onChange={e => set("tax_code", e.target.value)} required>
                <option value="">Choose a configured tax code</option>
                {data.tax_codes.map(row => <option key={row.id} value={row.id}>{row.name} · {Number(row.rate)}%</option>)}
              </select>
            </label>
            <label className="text-sm">First billing date<Input required type="date" value={form.starts_on}
              onChange={e => set("starts_on", e.target.value)} /></label>
            <label className="text-sm">Reminder days before billing<Input type="number" min={0} max={90} required
              value={form.reminder_days} onChange={e => set("reminder_days", e.target.value)} /></label>
            <div><Button disabled={save.isPending}>Add subscription</Button></div>
          </form>
        </details>
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle className="text-base">Subscription invoices and ledger</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {data.bills.length === 0 && <p className="text-sm text-muted-foreground">No subscription invoices yet.</p>}
        {data.bills.map(bill => <div className="space-y-2 border-b pb-3 text-sm" key={bill.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">INV-{bill.invoice} · {bill.customer} · {bill.start} to {bill.end}</p>
            <Button size="sm" variant="outline" onClick={() => openDocument("invoice", bill.invoice).catch(e => toast.error(apiError(e)))}>
              Open invoice
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {["hardware", "subscription"].map(category => <div key={category}>
              <p className="font-medium">{category === "hardware" ? "Hardware and shipping" : "Recurring Cloud and SIM"}</p>
              {bill.lines.filter(row => row.category === category).map((row, i) => <p key={i}>{row.item} · {money(row.amount)}</p>)}
            </div>)}
          </div>
          <p>Tax {money(bill.tax)} · Total {money(bill.total)} · Deferred at billing {money(bill.deferred)}</p>
          <Ledger entry={bill.ledger} />
          {bill.recognition && <Ledger entry={bill.recognition} />}
          {bill.eligible && <Button size="sm" variant="outline" disabled={act.isPending}
            onClick={() => act.mutate({ path: `billing/invoices/${bill.id}/recognize/` })}>Recognize completed service</Button>}
        </div>)}
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle className="text-base">Intercompany journals</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {data.transfers.length === 0 && <p className="text-sm text-muted-foreground">No received intercompany transfers.</p>}
        {data.transfers.map(row => <div key={row.id} className="space-y-2 border-b pb-2 text-sm">
          <p>{row.number} · {row.from} → {row.to} · {money(row.value)}</p>
          <Ledger entry={row.ledger} />
          {!row.ledger && <Button size="sm" variant="outline" disabled={act.isPending}
            onClick={() => act.mutate({ path: `billing/transfers/${row.id}/post/` })}>Post intercompany clearing</Button>}
        </div>)}
      </CardContent>
    </Card>
  </div>;
}
