import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { BillingPanel } from "@/components/solinst/BillingPanel";

const get = async (path: string, params?: Record<string, string>) =>
  (await api.get(`/api/suite/${path}`, { params })).data;
const label = (s: string) => s.replace(/_/g, " ");
const SELECT = "w-full rounded-md border bg-background p-2 text-sm";

function Register({ reg, sites, employees }: { reg: any; sites: any[]; employees: any[] }) {
  const client = useQueryClient();
  const [form, setForm] = useState<Record<string, string>>({});
  const rows = useQuery({ queryKey: ["suite", reg.kind], queryFn: () => get(`records/${reg.kind}/`) });
  const refresh = () => client.invalidateQueries({ queryKey: ["suite"] });
  const create = useMutation({
    mutationFn: () => api.post(`/api/suite/records/${reg.kind}/`, form),
    onSuccess: () => { toast.success("Added."); setForm({}); refresh(); },
    onError: (e) => toast.error(apiError(e)),
  });
  const move = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.post(`/api/suite/records/${reg.kind}/${id}/status/`, { status }),
    onSuccess: () => { toast.success("Updated."); refresh(); },
    onError: (e) => toast.error(apiError(e)),
  });

  const columns = reg.fields.filter((f: any) => f.name !== "title" && f.type !== "textarea");
  const longText = reg.fields.filter((f: any) => f.type === "textarea");
  const set = (name: string, value: string) => setForm((cur) => ({ ...cur, [name]: value }));

  const input = (f: any) => {
    const options = f.type === "site" ? sites : f.type === "employee" ? employees
      : f.type === "select" ? f.choices.map((c: string) => ({ id: c, label: c })) : null;
    if (options) {
      return (
        <select className={SELECT} value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}>
          <option value="">{f.label}{f.required ? " *" : ""}</option>
          {options.map((o: any) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      );
    }
    if (f.type === "textarea") {
      return <textarea className={`${SELECT} h-20`} placeholder={f.label} value={form[f.name] ?? ""}
        onChange={(e) => set(f.name, e.target.value)} />;
    }
    return <Input type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
      placeholder={`${f.label}${f.required ? " *" : ""}`} aria-label={f.label} title={f.label}
      value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />;
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{reg.about}</p>
      {reg.can_write && (
        <Card>
          <CardContent className="grid gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {reg.fields.map((f: any) => (
              <div key={f.name} className={f.type === "textarea" ? "sm:col-span-2 lg:col-span-4" : ""}>{input(f)}</div>
            ))}
            <Button disabled={create.isPending} onClick={() => create.mutate()}>Add</Button>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent className="overflow-x-auto pt-6">
          {rows.isError && <p className="text-sm text-destructive">Could not load this list.</p>}
          {rows.data?.length === 0 && <p className="text-sm text-muted-foreground">Nothing here yet.</p>}
          {!!rows.data?.length && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No.</TableHead><TableHead>{reg.fields[0].label}</TableHead>
                  {columns.map((f: any) => <TableHead key={f.name}>{f.label}</TableHead>)}
                  <TableHead>Status</TableHead><TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.data.map((r: any) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.number}</TableCell>
                    <TableCell>
                      {r.title}
                      {longText.map((f: any) => r[f.name] && <p key={f.name} className="max-w-md text-xs text-muted-foreground">{r[f.name]}</p>)}
                    </TableCell>
                    {columns.map((f: any) => <TableCell key={f.name}>{r[f.name] ?? "-"}</TableCell>)}
                    <TableCell><Badge variant="outline">{label(r.status)}</Badge></TableCell>
                    <TableCell className="space-x-2 whitespace-nowrap text-right">
                      {reg.can_move && reg.flow[r.status].map((s: string) => (
                        <Button key={s} size="sm" variant="outline" disabled={move.isPending}
                          onClick={() => move.mutate({ id: r.id, status: s })}>{label(s)}</Button>
                      ))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ title, value }: { title: string; value: React.ReactNode }) {
  return <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{title}</p><p className="text-2xl font-semibold">{value}</p></CardContent></Card>;
}

function Grid({ title, rows, columns, empty }: { title: string; rows?: any[]; columns: [string, string][]; empty: string }) {
  if (!rows) return null;
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="overflow-x-auto">
        {rows.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : (
          <Table>
            <TableHeader><TableRow>{columns.map(([k, h]) => <TableHead key={k}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{rows.map((r, i) => <TableRow key={i}>{columns.map(([k]) => <TableCell key={k}>{r[k]}</TableCell>)}</TableRow>)}</TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function HROverview() {
  const data = useQuery({ queryKey: ["suite", "hr-overview"], queryFn: () => get("hr-overview/") }).data;
  if (!data) return null;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat title="People" value={data.headcount} />
        <Stat title="Open positions" value={data.open_positions} />
        <Stat title="Leave to approve" value={data.leave_pending} />
        <Stat title="Helpdesk cases open" value={data.cases_open} />
        <Stat title="Safety incidents open" value={data.incidents_open} />
      </div>
      <Grid title="Headcount by factory" rows={data.by_factory} columns={[["department__name", "Factory"], ["count", "People"]]} empty="No employees yet." />
      <p className="text-sm text-muted-foreground">
        Employees, shifts, attendance, leave approval, training, safety and payroll are on the <Link className="underline" to="/workforce">Workforce</Link> page.
      </p>
    </div>
  );
}

function Insights() {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const qc = useQueryClient();
  const data = useQuery({ queryKey: ["suite", "insights"], queryFn: () => get("insights/") }).data;
  const raise = useMutation({
    mutationFn: () => api.post("/api/solinst/supplier-risk/requisition/", {}).then((r) => r.data),
    onSuccess: (d) => { toast.success(`Draft requisition ${d.requisition} with ${d.lines} line(s)`); qc.invalidateQueries({ queryKey: ["suite", "insights"] }); },
    onError: (e) => toast.error(apiError(e)),
  });
  const mrpReq = useMutation({
    mutationFn: () => api.post("/api/solinst/mrp/", {}).then((r) => r.data),
    onSuccess: (d) => { toast.success(`Draft requisition ${d.requisition} with ${d.lines} line(s)`); qc.invalidateQueries({ queryKey: ["suite", "insights"] }); },
    onError: (e) => toast.error(apiError(e)),
  });
  if (!data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const cash = data.cash_flow;
  return (
    <div className="space-y-4">
      {cash && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat title={`Owed to us (${cash.receivable.overdue.toLocaleString()} overdue)`} value={cash.receivable.open.toLocaleString()} />
          <Stat title={`We owe (${cash.payable.overdue.toLocaleString()} overdue)`} value={cash.payable.open.toLocaleString()} />
          <Stat title="Net position" value={cash.net.toLocaleString()} />
        </div>
      )}
      <Grid title="Orders that stock cannot cover" rows={data.delivery_risk} empty="Every open order is covered."
        columns={[["order", "Order"], ["customer", "Customer"], ["product", "Product"], ["needed", "Needed"], ["available", "Available"], ["short", "Short"]]} />
      <Grid title="Supplier and material risk" rows={data.supplier_risk} empty="No material at risk."
        columns={[["material", "Material"], ["on_hand", "On hand"], ["reorder_point", "Reorder point"], ["lead_time_days", "Lead days"], ["advice", "Advice"]]} />
      {data.supplier_risk?.length > 0 && ["admin", "store"].includes(role) && (
        <Button variant="outline" disabled={raise.isPending} onClick={() => raise.mutate()}>Raise a draft purchase requisition for these</Button>
      )}
      <Grid title="MRP: what to buy or make" rows={data.mrp} empty="Stock and open purchase orders cover every order."
        columns={[["action", "Action"], ["item", "Item"], ["gross", "Needed"], ["on_hand", "On hand"], ["on_order", "On order"], ["net", "Net to get"], ["lead_time_days", "Lead days"], ["arrives_by", "Arrives by"]]} />
      {data.mrp?.some((r: any) => r.action === "Buy") && ["admin", "store"].includes(role) && (
        <Button variant="outline" disabled={mrpReq.isPending} onClick={() => mrpReq.mutate()}>Raise a draft requisition for the MRP purchases</Button>
      )}
      <Grid title="Open quality actions (NCR and CAPA)" rows={data.quality_actions} empty="No open quality actions."
        columns={[["number", "Number"], ["title", "Subject"], ["site", "Factory"], ["status", "Status"], ["severity", "Severity"], ["due", "Due"], ["overdue", "Overdue"]]} />
      <Grid title="Fixed assets" rows={data.fixed_assets} empty="No fixed assets."
        columns={[["number", "Number"], ["asset", "Asset"], ["site", "Factory"], ["cost", "Cost"], ["depreciated", "Depreciated"], ["net_book_value", "Net book value"], ["annual_charge", "Charge per year"]]} />
      <Grid title="ABC analysis by stock value" rows={data.abc} empty="No valued stock."
        columns={[["class", "Class"], ["item", "Item"], ["quantity", "Quantity"], ["value", "Value"], ["share_pct", "Share %"]]} />
      <Grid title="Production line load" rows={data.capacity} empty="No queued work."
        columns={[["line", "Line"], ["site", "Factory"], ["queued_units", "Queued units"], ["units_per_day", "Units per day"], ["backlog_days", "Backlog days"], ["late_orders", "Will miss date"], ["advice", "Advice"]]} />
      <Grid title="Margin by legal entity" rows={data.entities} empty="No delivered orders yet."
        columns={[["entity", "Entity"], ["revenue", "Sales"], ["material_cost", "Material cost"], ["margin_pct", "Margin %"], ["intercompany_sales", "Intercompany sales"], ["intercompany_purchases", "Intercompany purchases"]]} />
      <Grid title="Intercompany transfers" rows={data.intercompany} empty="No transfers between entities."
        columns={[["seller", "Seller"], ["buyer", "Buyer"], ["units", "Units"], ["value", "Value at transfer price"]]} />
      <Grid title="Subscriptions by tier" rows={data.subscriptions} empty="No subscriptions."
        columns={[["tier", "Tier"], ["plans", "Plans"], ["devices", "Devices"], ["revenue", "Revenue"], ["renewing_60_days", "Renewing in 60 days"]]} />
      <Grid title="Product transitions" rows={data.transitions} empty="No transition planned."
        columns={[["old_product", "Old product"], ["replacement", "Replacement"], ["launch", "Launch"], ["on_hand", "On hand"], ["demand_to_launch", "Demand to launch"], ["advice", "Advice"]]} />
      <Grid title="Repairs by failure mode" rows={data.failure_modes} empty="No classified repairs."
        columns={[["failure_mode", "Failure mode"], ["count", "Cases"], ["batches", "Component batches"]]} />
      <Grid title="Material margin by product" rows={data.margins} empty="No priced products."
        columns={[["product", "Product"], ["price", "Price"], ["material_cost", "Material cost"], ["margin_pct", "Margin %"]]} />
    </div>
  );
}

function Support() {
  const [question, setQuestion] = useState("Dissolved oxygen reading is unstable");
  const ask = useMutation({
    mutationFn: () => api.post("/api/suite/support/", { question }).then((r) => r.data),
    onError: (e) => toast.error(apiError(e)),
  });
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Find a support answer</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Input className="max-w-xl" value={question} onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && question.trim() && ask.mutate()} />
          <Button disabled={!question.trim() || ask.isPending} onClick={() => ask.mutate()}>Search</Button>
        </div>
        {ask.data?.answers.map((a: any) => (
          <div key={a.source} className="rounded-md border p-3 text-sm">
            <p>{a.answer}</p><p className="mt-1 text-xs text-muted-foreground">Source: {a.source}</p>
          </div>
        ))}
        {ask.data && !ask.data.answers.length && <p className="text-sm">No note matches. Add one under Knowledge base.</p>}
      </CardContent>
    </Card>
  );
}

// Everything the system covers, in the order an Infor-style suite lists it.
const MODULES: [string, string, string][] = [
  ["Financials", "Budgets, expenses, payroll costs", "/finance"],
  ["Accounting", "Ledger, receivables, payables, QuickBooks", "/accounting"],
  ["Sales", "Quotations, orders, invoices", "/sales"],
  ["Procurement", "Vendors, purchase orders, receipts, bills", "/procurement"],
  ["Inventory & warehouse", "Items, stock, lots, warehouses", "/inventory"],
  ["Manufacturing", "BOMs, work orders, planning", "/production"],
  ["Demand planning", "Projections from sales history", "/projection"],
  ["Quality", "Inspections and approvals", "/quality"],
  ["Traceability", "Lot and serial genealogy", "/traceability"],
  ["Asset maintenance", "Equipment health and tasks", "/maintenance"],
  ["Logistics", "Vehicles, routes, shipments", "/logistics"],
  ["Multi-factory", "Sites and transfers", "/factories"],
  ["Instruments", "Serials, calibration, field data", "/instruments"],
  ["Configure & quote", "Forecasting, configurator, RFQ", "/intelligence"],
  ["HR & people", "Recruitment to payroll", "/people"],
  ["AI reports", "Generated reporting", "/ai-reports"],
];

export default function Suite({ group }: { group: "hr" | "business" }) {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const isHR = ["admin", "hr"].includes(user?.role ?? "");
  const meta = useQuery({ queryKey: ["suite-meta", group], queryFn: () => get("registers/", { group }) });
  const registers: any[] = meta.data?.registers ?? [];
  const hr = group === "hr";
  const first = hr ? (isHR ? "overview" : "hr_case") : "insights";
  const canInsights = ["admin", "finance", "production", "store", "sales", "quality"].includes(user?.role ?? "");

  return (
    <MainLayout title={hr ? "HR & People" : "Business Suite"}
      subtitle={hr ? "Hire, develop, pay and support your people" : "The rest of the ERP, in one place"}>
      <div className="mx-auto w-full max-w-6xl space-y-4 p-4 sm:p-6">
        {meta.isError && <p className="text-sm text-destructive">Could not load this page.</p>}
        {meta.data && (
          <Tabs defaultValue={!hr && ["admin", "finance"].includes(user?.role ?? "") && params.get("tab") === "billing"
            ? "billing" : !hr && !canInsights ? "support" : first}>
            <TabsList className="h-auto flex-wrap justify-start">
              {hr && isHR && <TabsTrigger value="overview">Overview</TabsTrigger>}
              {!hr && canInsights && <TabsTrigger value="insights">Insights</TabsTrigger>}
              {!hr && ["admin", "finance"].includes(user?.role ?? "") && <TabsTrigger value="billing">Cloud billing</TabsTrigger>}
              {!hr && <TabsTrigger value="support">Support answers</TabsTrigger>}
              {registers.map((r) => <TabsTrigger key={r.kind} value={r.kind}>{r.label}</TabsTrigger>)}
              {!hr && <TabsTrigger value="modules">All modules</TabsTrigger>}
            </TabsList>
            {!hr && ["admin", "finance"].includes(user?.role ?? "") && <TabsContent value="billing"><BillingPanel /></TabsContent>}
            {hr && isHR && <TabsContent value="overview"><HROverview /></TabsContent>}
            {!hr && canInsights && <TabsContent value="insights"><Insights /></TabsContent>}
            {!hr && <TabsContent value="support"><Support /></TabsContent>}
            {registers.map((r) => (
              <TabsContent key={r.kind} value={r.kind}>
                <Register reg={r} sites={meta.data.sites} employees={meta.data.employees} />
              </TabsContent>
            ))}
            {!hr && (
              <TabsContent value="modules">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {MODULES.map(([name, about, path]) => (
                    <Link key={path} to={path}>
                      <Card className="h-full hover:border-primary"><CardContent className="p-4">
                        <p className="font-medium">{name}</p><p className="text-xs text-muted-foreground">{about}</p>
                      </CardContent></Card>
                    </Link>
                  ))}
                </div>
              </TabsContent>
            )}
          </Tabs>
        )}
      </div>
    </MainLayout>
  );
}
