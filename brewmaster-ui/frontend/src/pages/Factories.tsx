import { useState } from "react";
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

const get = async (path: string) => (await api.get(`/api/solinst/${path}`)).data;
const money = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 0 });

const NEXT: Record<string, { action: string; label: string }[]> = {
  requested: [{ action: "send", label: "Send" }, { action: "cancel", label: "Cancel" }],
  in_transit: [{ action: "receive", label: "Receive" }],
};

const SITE_FIELDS: [string, string][] = [
  ["code", "Code"], ["name", "Factory name"], ["entity", "Company / entity"],
  ["city", "City"], ["country", "Country"], ["focus", "What it makes"],
];
const BLANK: Record<string, string> = Object.fromEntries(SITE_FIELDS.map(([k]) => [k, ""]));

export default function Factories() {
  const { user } = useAuth();
  const canOperate = ["admin", "store", "production"].includes(user?.role ?? "");
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<number | null>(null);
  const isAdmin = user?.role === "admin";
  // null = no factory form; {id: null} = adding a new one.
  const [editing, setEditing] = useState<{ id: number | null; values: Record<string, string> } | null>(null);
  const [form, setForm] = useState({ item: "", quantity: "", from_site: "", to_site: "", note: "" });

  const overview = useQuery({ queryKey: ["sl-overview"], queryFn: () => get("overview/") });
  const detail = useQuery({ queryKey: ["sl-site", selected], queryFn: () => get(`sites/${selected}/`), enabled: selected != null });
  const transfers = useQuery({ queryKey: ["sl-transfers"], queryFn: () => get("transfers/") });
  const sites: any[] = overview.data?.sites ?? [];
  const totals = overview.data?.totals;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["sl-transfers"] });
    queryClient.invalidateQueries({ queryKey: ["sl-overview"] });
    queryClient.invalidateQueries({ queryKey: ["sl-site"] });
    queryClient.invalidateQueries({ queryKey: ["factory-selector"] });
  };
  const create = useMutation({
    mutationFn: () => api.post("/api/solinst/transfers/", form),
    onSuccess: () => { toast.success("Transfer requested."); setForm({ ...form, quantity: "", note: "" }); refresh(); },
    onError: (e) => toast.error(apiError(e)),
  });
  const advance = useMutation({
    mutationFn: ({ id, action }: { id: number; action: string }) => api.post(`/api/solinst/transfers/${id}/${action}/`, {}),
    onSuccess: () => { toast.success("Transfer updated."); refresh(); },
    onError: (e) => toast.error(apiError(e)),
  });

  const saveSite = useMutation({
    mutationFn: () => (editing!.id == null
      ? api.post("/api/solinst/sites/", editing!.values)
      : api.patch(`/api/solinst/sites/${editing!.id}/`, editing!.values)),
    onSuccess: () => { toast.success("Factory saved."); setEditing(null); refresh(); },
    onError: (e) => toast.error(apiError(e)),
  });
  const setOpen = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) => api.post(`/api/solinst/sites/${id}/status/`, { active }),
    onSuccess: (_, v) => { toast.success(v.active ? "Factory reopened." : "Factory closed."); if (!v.active) setSelected(null); refresh(); },
    onError: (e) => toast.error(apiError(e)),
  });
  const closed: any[] = overview.data?.closed ?? [];

  return (
    <MainLayout title="Factories" subtitle="Every plant, one administrator">
      <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">All factories</TabsTrigger>
            <TabsTrigger value="transfers">Transfers between sites</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {totals && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Factories</p><p className="text-2xl font-semibold">{totals.sites}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Inventory value</p><p className="text-2xl font-semibold">{money(totals.inventory_value)}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Items below reorder point</p><p className="text-2xl font-semibold">{totals.low_stock}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Transfers in transit</p><p className="text-2xl font-semibold">{totals.transfers_in_flight}</p></CardContent></Card>
              </div>
            )}
            {isAdmin && !editing && (
              <Button onClick={() => setEditing({ id: null, values: { ...BLANK } })}>Add factory</Button>
            )}
            {editing && (
              <Card>
                <CardHeader><CardTitle className="text-base">{editing.id == null ? "Add a factory" : "Edit factory"}</CardTitle></CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {SITE_FIELDS.map(([key, title]) => (
                    <label key={key} className="text-xs text-muted-foreground">{title}
                      <Input className="mt-1 text-foreground" value={editing.values[key]}
                        onChange={(e) => setEditing({ ...editing, values: { ...editing.values, [key]: e.target.value } })} />
                    </label>
                  ))}
                  <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                    <Button disabled={saveSite.isPending} onClick={() => saveSite.mutate()}>Save</Button>
                    <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                  </div>
                </CardContent>
              </Card>
            )}
            {overview.isError && <p className="text-sm text-destructive">Could not load factories.</p>}
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {sites.map((s) => (
                <Card key={s.id} className={`cursor-pointer ${selected === s.id ? "ring-2 ring-primary" : ""}`} onClick={() => setSelected(s.id)}>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center justify-between text-base">
                      <span>{s.name}</span><Badge variant="outline">{s.code}</Badge>
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">{s.entity} · {s.city}, {s.country}</p>
                    {isAdmin && (
                      <div className="flex gap-2 pt-2" onClick={(e) => e.stopPropagation()}>
                        <Button size="sm" variant="outline" onClick={() => {
                          setEditing({ id: s.id, values: Object.fromEntries(SITE_FIELDS.map(([k]) => [k, s[k] ?? ""])) });
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}>Edit</Button>
                        <Button size="sm" variant="ghost" disabled={setOpen.isPending}
                          onClick={() => window.confirm(`Close ${s.name}? Its history is kept and you can reopen it.`)
                            && setOpen.mutate({ id: s.id, active: false })}>Close</Button>
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-1 text-sm">
                    <p className="text-xs text-muted-foreground">{s.focus}</p>
                    <p>{s.skus} SKUs · value {money(s.inventory_value)}</p>
                    <p>{s.open_work_orders} open work orders · {s.instruments_built} instruments built</p>
                    {s.low_stock > 0 && <Badge variant="destructive">{s.low_stock} low stock</Badge>}
                  </CardContent>
                </Card>
              ))}
            </div>
            {closed.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Closed factories</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {closed.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-2">
                      <span>{s.code} · {s.name}, {s.city}</span>
                      <Button size="sm" variant="outline" onClick={() => setOpen.mutate({ id: s.id, active: true })}>Reopen</Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
            {selected != null && detail.data && (
              <Card>
                <CardHeader><CardTitle className="text-base">{detail.data.name}: stock by item</CardTitle>
                  <p className="text-xs text-muted-foreground">Warehouses: {detail.data.warehouses.join(", ")} · Lines: {detail.data.lines.join(", ")}</p>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <Table>
                    <TableHeader><TableRow><TableHead>SKU</TableHead><TableHead>Item</TableHead><TableHead className="text-right">On hand</TableHead><TableHead className="text-right">Reorder point</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {detail.data.stock.map((r: any) => (
                        <TableRow key={r.item_id}>
                          <TableCell className="font-mono text-xs">{r.sku}</TableCell><TableCell>{r.name}</TableCell>
                          <TableCell className="text-right">{r.quantity}{r.low && <Badge variant="destructive" className="ml-2">low</Badge>}</TableCell>
                          <TableCell className="text-right">{r.reorder_point || "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="transfers" className="space-y-4">
            {canOperate && (
              <Card>
                <CardHeader><CardTitle className="text-base">Request a transfer</CardTitle></CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-5">
                  <select className="rounded-md border bg-background p-2 text-sm" value={form.from_site} onChange={(e) => setForm({ ...form, from_site: e.target.value })}>
                    <option value="">From factory</option>{sites.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}
                  </select>
                  <select className="rounded-md border bg-background p-2 text-sm" value={form.to_site} onChange={(e) => setForm({ ...form, to_site: e.target.value })}>
                    <option value="">To factory</option>{sites.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}
                  </select>
                  <select className="rounded-md border bg-background p-2 text-sm" value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })}>
                    <option value="">Item (from source stock)</option>
                    {(detail.data?.stock ?? []).map((r: any) => <option key={r.item_id} value={r.item_id}>{r.sku} ({r.quantity})</option>)}
                  </select>
                  <Input type="number" placeholder="Quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                  <Button disabled={create.isPending || !form.item || !form.quantity || !form.from_site || !form.to_site} onClick={() => create.mutate()}>Request</Button>
                  <p className="text-xs text-muted-foreground sm:col-span-5">Tip: open a factory on the first tab to list its items here; stock leaves the source when you press Send and arrives when the destination presses Receive.</p>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardContent className="overflow-x-auto pt-6">
                <Table>
                  <TableHeader><TableRow><TableHead>No.</TableHead><TableHead>Item</TableHead><TableHead>Qty</TableHead><TableHead>Route</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
                  <TableBody>
                    {(transfers.data ?? []).map((t: any) => (
                      <TableRow key={t.id}>
                        <TableCell className="font-mono text-xs">{t.number}</TableCell><TableCell>{t.item}</TableCell><TableCell>{t.quantity}</TableCell>
                        <TableCell>{t.from} → {t.to}</TableCell><TableCell><Badge variant="outline">{t.status.replace("_", " ")}</Badge></TableCell>
                        <TableCell className="space-x-2 text-right">
                          {canOperate && (NEXT[t.status] ?? []).map((n) => (
                            <Button key={n.action} size="sm" variant={n.action === "cancel" ? "outline" : "default"} onClick={() => advance.mutate({ id: t.id, action: n.action })}>{n.label}</Button>
                          ))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
