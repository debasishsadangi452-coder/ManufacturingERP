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

const get = async (path: string, params?: Record<string, string>) =>
  (await api.get(`/api/hardware/${path}/`, { params })).data;

// The next step(s) offered for a return in each status.
const NEXT: Record<string, { action: string; label: string }[]> = {
  requested: [{ action: "approve", label: "Approve" }, { action: "reject", label: "Reject" }],
  approved: [{ action: "receive", label: "Receive unit" }, { action: "reject", label: "Reject" }],
  received: [{ action: "inspect", label: "Mark inspected" }],
  inspected: [{ action: "replace", label: "Ship replacement" }, { action: "reject", label: "Reject" }],
};

const LANGS = ["en", "fr", "es"];

async function openInvoice(id: number, lang: string) {
  // Open the tab first so the browser does not block it as a pop-up.
  const win = window.open("", "_blank");
  try {
    const res = await api.get(`/api/hardware/invoices/${id}/document/`, { params: { lang }, responseType: "text" });
    const url = URL.createObjectURL(new Blob([res.data], { type: "text/html" }));
    if (win) win.location.href = url;
    else window.location.href = url;
  } catch (e) {
    win?.close();
    toast.error(apiError(e, "Could not open the invoice."));
  }
}

export default function SerialsReturns() {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const canReturn = ["admin", "sales", "quality"].includes(role);
  const canInvoice = ["admin", "sales", "finance"].includes(role);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ serial: "", fault: "delamination", average_daily_steps: "", description: "" });

  const serials = useQuery({ queryKey: ["hw-serials", search], queryFn: () => get("serials", { search }) });
  const returns = useQuery({ queryKey: ["hw-returns"], queryFn: () => get("returns") });
  const prices = useQuery({ queryKey: ["hw-prices"], queryFn: () => get("prices") });
  const invoices = useQuery({ queryKey: ["hw-invoices"], queryFn: () => get("invoices"), enabled: canInvoice });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["hw-returns"] });
    queryClient.invalidateQueries({ queryKey: ["hw-serials"] });
  };
  const create = useMutation({
    mutationFn: () => api.post("/api/hardware/returns/", form),
    onSuccess: () => {
      toast.success("Return opened.");
      setForm({ ...form, serial: "", average_daily_steps: "", description: "" });
      refresh();
    },
    onError: (e) => toast.error(apiError(e)),
  });
  const advance = useMutation({
    mutationFn: ({ id, action }: { id: number; action: string }) =>
      api.post(`/api/hardware/returns/${id}/${action}/`, {}),
    onSuccess: () => { toast.success("Return updated."); refresh(); },
    onError: (e) => toast.error(apiError(e)),
  });

  return (
    <MainLayout title="Serials & Returns" subtitle="Serial numbers, warranty returns, price lists and invoices">
      <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
        <div>
          <p className="mt-1 text-sm text-muted-foreground">
            Unit serial numbers, warranty returns, multi-currency price lists and localized invoices.
          </p>
        </div>

        <Tabs defaultValue="serials">
          <TabsList className="flex-wrap">
            <TabsTrigger value="serials">Serial numbers</TabsTrigger>
            <TabsTrigger value="returns">Returns (RMA)</TabsTrigger>
            <TabsTrigger value="prices">Price lists</TabsTrigger>
            {canInvoice && <TabsTrigger value="invoices">Invoices</TabsTrigger>}
          </TabsList>

          <TabsContent value="serials" className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {serials.data?.summary?.map((s: any) => (
                <Card key={s.item__name}>
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">{s.item__name}</p>
                    <p className="text-2xl font-semibold">{s.total}</p>
                    <p className="text-xs text-muted-foreground">{s.in_stock} in stock · {s.shipped} shipped</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <Input placeholder="Search by serial number or customer" value={search}
              onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {serials.data ? `${serials.data.count} unit(s)` : serials.isError ? "Could not load serials" : "Loading…"}
                  {serials.data?.count > 200 && " (first 200 shown)"}
                </CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Serial</TableHead><TableHead>Product</TableHead><TableHead>Status</TableHead>
                      <TableHead>Work order</TableHead><TableHead>Customer</TableHead><TableHead>Warranty until</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {serials.data?.results?.map((s: any) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-xs">{s.serial}</TableCell>
                        <TableCell>{s.item}</TableCell>
                        <TableCell><Badge variant="outline">{s.status.replace("_", " ")}</Badge></TableCell>
                        <TableCell>{s.work_order ?? "Opening stock"}</TableCell>
                        <TableCell>{s.customer ?? "—"}</TableCell>
                        <TableCell>{s.warranty_expires ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="returns" className="space-y-4">
            {canReturn && (
              <Card>
                <CardHeader><CardTitle className="text-base">Open a return</CardTitle></CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <Input placeholder="Serial number" value={form.serial}
                    onChange={(e) => setForm({ ...form, serial: e.target.value })} />
                  <select aria-label="Fault" className="h-10 rounded-md border bg-background px-3 text-sm"
                    value={form.fault} onChange={(e) => setForm({ ...form, fault: e.target.value })}>
                    {returns.data?.faults?.map((f: any) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                  <Input type="number" min="0" placeholder="Daily steps" value={form.average_daily_steps}
                    onChange={(e) => setForm({ ...form, average_daily_steps: e.target.value })} />
                  <Input placeholder="What happened?" value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  <Button disabled={!form.serial.trim() || create.isPending} onClick={() => create.mutate()}>
                    Open return
                  </Button>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardContent className="overflow-x-auto pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>RMA</TableHead><TableHead>Unit</TableHead><TableHead>Customer</TableHead>
                      <TableHead>Fault</TableHead><TableHead>Status</TableHead><TableHead>Next step</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {returns.data?.results?.map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell>{r.rma_number}</TableCell>
                        <TableCell>
                          <span className="font-mono text-xs">{r.serial}</span>
                          {r.replacement_serial && (
                            <div className="text-xs text-muted-foreground">Replaced by {r.replacement_serial}</div>
                          )}
                        </TableCell>
                        <TableCell>{r.customer}</TableCell>
                        <TableCell>
                          {r.fault}
                          <div className="text-xs text-muted-foreground">
                            {r.average_daily_steps ? `${r.average_daily_steps.toLocaleString()} steps/day · ` : ""}
                            {r.under_warranty ? "In warranty" : "Out of warranty"}
                          </div>
                        </TableCell>
                        <TableCell><Badge variant="outline">{r.status}</Badge></TableCell>
                        <TableCell className="space-x-2 whitespace-nowrap">
                          {canReturn && (NEXT[r.status] ?? []).map((n) => (
                            <Button key={n.action} size="sm" variant={n.action === "reject" ? "outline" : "default"}
                              disabled={advance.isPending}
                              onClick={() => advance.mutate({ id: r.id, action: n.action })}>
                              {n.label}
                            </Button>
                          ))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="prices">
            <Card>
              <CardContent className="overflow-x-auto pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU</TableHead><TableHead>Product</TableHead><TableHead>Segment</TableHead>
                      <TableHead>Currency</TableHead><TableHead className="text-right">Unit price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {prices.data?.results?.map((p: any) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                        <TableCell>{p.item}</TableCell>
                        <TableCell>{p.segment.toUpperCase()}</TableCell>
                        <TableCell>{p.currency}</TableCell>
                        <TableCell className="text-right">{p.unit_price}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {canInvoice && (
            <TabsContent value="invoices">
              <Card>
                <CardContent className="overflow-x-auto pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice</TableHead><TableHead>Customer</TableHead><TableHead>Date</TableHead>
                        <TableHead className="text-right">Total</TableHead><TableHead>Open in</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoices.data?.results?.map((i: any) => (
                        <TableRow key={i.id}>
                          <TableCell>INV-{i.id}</TableCell>
                          <TableCell>{i.customer}</TableCell>
                          <TableCell>{i.date}</TableCell>
                          <TableCell className="text-right whitespace-nowrap">{i.currency} {i.total}</TableCell>
                          <TableCell className="space-x-2 whitespace-nowrap">
                            {LANGS.map((lang) => (
                              <Button key={lang} size="sm" variant={lang === i.language ? "default" : "outline"}
                                onClick={() => openInvoice(i.id, lang)}>
                                {lang.toUpperCase()}
                              </Button>
                            ))}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </MainLayout>
  );
}
