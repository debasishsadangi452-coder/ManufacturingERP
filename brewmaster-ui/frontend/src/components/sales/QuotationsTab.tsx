import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Loader2, Plus, Printer, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { getCustomers, getPriceList } from "@/lib/api";
import { apiError } from "@/lib/trackB";
import {
  convertQuotation, deleteQuotation, getQuotations, printQuotation, saveQuotation, setQuotationStatus,
  type QuotationStatus,
} from "@/lib/quotations";

const money = (n: any) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const STATUS_LABEL: Record<string, string> = { draft: "Draft", sent: "Sent", accepted: "Accepted", rejected: "Rejected", converted: "Converted to order" };
const STATUS_CLS: Record<string, string> = {
  draft: "border-slate-300 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  sent: "border-blue-300 bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
  accepted: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  rejected: "border-red-300 bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300",
  converted: "border-violet-300 bg-violet-50 text-violet-800 dark:bg-violet-950/40 dark:text-violet-300",
};
const EDITABLE = ["draft", "sent"];

type Line = { item: string; quantity: string; unit_price: string };
const emptyForm = () => ({
  id: undefined as number | undefined,
  customer: "", valid_until: "", notes: "", terms: "", discount_percent: "", tax_amount: "", tax_label: "",
  items: [{ item: "", quantity: "", unit_price: "" }] as Line[],
});

export function QuotationsTab({ search }: { search: string }) {
  const qc = useQueryClient();
  const { data: quotes = [], isLoading } = useQuery({ queryKey: ["quotations"], queryFn: async () => (await getQuotations()).data });
  const { data: customers = [] } = useQuery({ queryKey: ["customers"], queryFn: async () => (await getCustomers()).data });
  const { data: products = [] } = useQuery({ queryKey: ["price-list"], queryFn: async () => (await getPriceList()).data });
  const [form, setForm] = useState<ReturnType<typeof emptyForm> | null>(null);
  const [converting, setConverting] = useState<any | null>(null);
  const [changePrices, setChangePrices] = useState(false);
  const [newPrices, setNewPrices] = useState<Record<number, string>>({});

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["quotations"] });
    qc.invalidateQueries({ queryKey: ["sales-orders"] });
  };
  const save = useMutation({
    mutationFn: () => {
      const f = form!;
      return saveQuotation({
        customer: Number(f.customer), valid_until: f.valid_until || null, notes: f.notes, terms: f.terms,
        discount_percent: f.discount_percent || 0, tax_amount: f.tax_amount || 0, tax_label: f.tax_label,
        items: f.items.filter((l) => l.item).map((l) => ({ item: Number(l.item), quantity: Number(l.quantity), unit_price: l.unit_price === "" ? null : l.unit_price })),
      }, f.id);
    },
    onSuccess: (res: any) => { refresh(); setForm(null); toast.success(`${res.data.quote_number} saved`); },
    onError: (e) => toast.error("Quotation not saved", { description: apiError(e) }),
  });
  const status = useMutation({
    mutationFn: ({ id, to }: { id: number; to: QuotationStatus }) => setQuotationStatus(id, to),
    onSuccess: refresh,
    onError: (e) => toast.error("Could not update", { description: apiError(e) }),
  });
  const remove = useMutation({
    mutationFn: (id: number) => deleteQuotation(id),
    onSuccess: () => { refresh(); toast.success("Quotation deleted"); },
    onError: (e) => toast.error("Could not delete", { description: apiError(e) }),
  });
  const convert = useMutation({
    mutationFn: () => convertQuotation(converting.id, changePrices ? newPrices : undefined),
    onSuccess: (res: any) => {
      refresh();
      toast.success(`Order SO-${res.data.sales_order.id} created`, { description: changePrices ? "Prices were changed from the quotation." : "Quoted prices were kept." });
      setConverting(null);
    },
    onError: (e) => toast.error("Could not convert", { description: apiError(e) }),
  });

  const needle = search.trim().toLowerCase();
  const rows = useMemo(() => (quotes as any[]).filter((q) =>
    !needle || [q.quote_number, q.customer_name, ...q.items.map((i: any) => i.item_name)].some((v) => v && String(v).toLowerCase().includes(needle))), [quotes, needle]);

  // Live totals for the form
  const totals = useMemo(() => {
    if (!form) return { subtotal: 0, discount: 0, total: 0 };
    const priceOf = (l: Line) => (l.unit_price !== "" ? Number(l.unit_price) : Number(products.find((p: any) => String(p.id) === l.item)?.selling_price || 0));
    const subtotal = form.items.reduce((s, l) => s + (l.item ? priceOf(l) * (Number(l.quantity) || 0) : 0), 0);
    const discount = subtotal * (Number(form.discount_percent) || 0) / 100;
    return { subtotal, discount, total: subtotal - discount + (Number(form.tax_amount) || 0) };
  }, [form, products]);

  const edit = (q: any) => setForm({
    id: q.id, customer: String(q.customer), valid_until: q.valid_until || "", notes: q.notes, terms: q.terms,
    discount_percent: Number(q.discount_percent) ? String(q.discount_percent) : "", tax_amount: Number(q.tax_amount) ? String(q.tax_amount) : "", tax_label: q.tax_label,
    items: q.items.map((i: any) => ({ item: String(i.item), quantity: String(i.quantity), unit_price: String(i.unit_price) })),
  });
  const setLine = (n: number, patch: Partial<Line>) => setForm((f) => f && ({ ...f, items: f.items.map((l, i) => (i === n ? { ...l, ...patch } : l)) }));
  const openConvert = (q: any) => { setConverting(q); setChangePrices(false); setNewPrices(Object.fromEntries(q.items.map((i: any) => [i.id, String(i.unit_price)]))); };
  const formValid = !!form && !!form.customer && form.items.some((l) => l.item && Number(l.quantity) > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Price quotes for customers. Convert an accepted quote into a sales order — at the quoted price, or with changed prices.</p>
        <Button size="sm" onClick={() => setForm(emptyForm())}><Plus className="mr-1 h-4 w-4" />New quotation</Button>
      </div>

      {isLoading ? <div className="h-24 animate-pulse rounded-lg border border-border bg-muted/40" />
        : rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-10 text-center">
            <FileText className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
            <p className="text-sm font-medium">{(quotes as any[]).length === 0 ? "No quotations yet" : "No quotations match your search"}</p>
            {(quotes as any[]).length === 0 && <p className="mt-1 text-xs text-muted-foreground">Create one to send a price quote to a customer.</p>}
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((q: any) => (
              <div key={q.id} className="rounded-lg border border-border bg-card p-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-mono text-sm font-semibold">{q.quote_number}</span>
                  <span className="text-sm font-medium">{q.customer_name}</span>
                  <span className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${STATUS_CLS[q.status]}`}>{STATUS_LABEL[q.status]}</span>
                  {q.is_expired && <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-800">Expired</span>}
                  {q.converted_order_id && <span className="text-xs text-muted-foreground">→ SO-{q.converted_order_id}</span>}
                  <span className="flex-1" />
                  <span className="text-xs text-muted-foreground">{q.valid_until ? `Valid until ${q.valid_until}` : ""}</span>
                  <span className="text-base font-semibold tabular-nums">{money(q.total_amount)}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {q.items.map((i: any) => `${Number(i.quantity).toLocaleString()} ${i.unit || ""} ${i.item_name} @ ${money(i.unit_price)}`).join(" · ")}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" className="h-8" onClick={() => printQuotation(q.id).catch((e) => toast.error("Could not open document", { description: apiError(e) }))}>
                    <Printer className="mr-1 h-3.5 w-3.5" />Document
                  </Button>
                  {EDITABLE.includes(q.status) && <Button size="sm" variant="outline" className="h-8" onClick={() => edit(q)}>Edit</Button>}
                  {q.status === "draft" && <Button size="sm" variant="outline" className="h-8" onClick={() => status.mutate({ id: q.id, to: "sent" })}><Send className="mr-1 h-3.5 w-3.5" />Mark sent</Button>}
                  {["draft", "sent"].includes(q.status) && <>
                    <Button size="sm" variant="outline" className="h-8" onClick={() => status.mutate({ id: q.id, to: "accepted" })}>Mark accepted</Button>
                    <Button size="sm" variant="ghost" className="h-8" onClick={() => status.mutate({ id: q.id, to: "rejected" })}>Mark rejected</Button>
                  </>}
                  {["rejected", "accepted"].includes(q.status) && <Button size="sm" variant="ghost" className="h-8" onClick={() => status.mutate({ id: q.id, to: "draft" })}>Reopen as draft</Button>}
                  {q.status !== "converted" && q.status !== "rejected" && <Button size="sm" className="h-8" onClick={() => openConvert(q)}>Convert to sales order</Button>}
                  {q.status !== "converted" && (
                    <Button size="sm" variant="ghost" className="h-8 text-destructive" aria-label={`Delete ${q.quote_number}`}
                      onClick={() => { if (window.confirm(`Delete ${q.quote_number}?`)) remove.mutate(q.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

      {/* Create / edit */}
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? "Edit quotation" : "New quotation"}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs">Customer</Label>
                  <select className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })}>
                    <option value="">Select customer…</option>
                    {customers.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Valid until</Label>
                  <Input type="date" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} />
                  {!form.id && <p className="mt-0.5 text-[11px] text-muted-foreground">Leave blank for 30 days.</p>}
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-[1fr_90px_110px_32px] gap-2 text-[11px] font-medium text-muted-foreground"><span>Product</span><span>Qty</span><span>Quoted price</span><span /></div>
                {form.items.map((l, n) => {
                  const list = products.find((p: any) => String(p.id) === l.item)?.selling_price;
                  return (
                    <div key={n} className="grid grid-cols-[1fr_90px_110px_32px] items-center gap-2">
                      <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={l.item}
                        onChange={(e) => setLine(n, { item: e.target.value, unit_price: "" })}>
                        <option value="">Select product…</option>
                        {products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      <Input type="number" min="0" step="any" value={l.quantity} onChange={(e) => setLine(n, { quantity: e.target.value })} aria-label="Quantity" />
                      <Input type="number" min="0" step="any" value={l.unit_price} placeholder={list ? money(list) : "Price"} onChange={(e) => setLine(n, { unit_price: e.target.value })} aria-label="Quoted price" />
                      <Button type="button" variant="ghost" size="sm" className="h-9 w-8 p-0" aria-label="Remove line" disabled={form.items.length === 1}
                        onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== n) })}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  );
                })}
                <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, items: [...form.items, { item: "", quantity: "", unit_price: "" }] })}><Plus className="mr-1 h-3.5 w-3.5" />Add product</Button>
                <p className="text-[11px] text-muted-foreground">Leave the price blank to quote the product's list price.</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div><Label className="text-xs">Discount %</Label><Input type="number" min="0" max="100" step="any" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} /></div>
                <div><Label className="text-xs">Tax label</Label><Input value={form.tax_label} placeholder="e.g. VAT" onChange={(e) => setForm({ ...form, tax_label: e.target.value })} /></div>
                <div><Label className="text-xs">Tax amount</Label><Input type="number" min="0" step="any" value={form.tax_amount} onChange={(e) => setForm({ ...form, tax_amount: e.target.value })} /></div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label className="text-xs">Notes (shown on the document)</Label><textarea className="min-h-[60px] w-full rounded-md border border-border bg-background p-2 text-sm" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
                <div><Label className="text-xs">Terms</Label><textarea className="min-h-[60px] w-full rounded-md border border-border bg-background p-2 text-sm" value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} /></div>
              </div>
              <div className="ml-auto w-full max-w-xs space-y-0.5 text-sm tabular-nums">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(totals.subtotal)}</span></div>
                {totals.discount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{money(totals.discount)}</span></div>}
                {Number(form.tax_amount) > 0 && <div className="flex justify-between"><span className="text-muted-foreground">{form.tax_label || "Tax"}</span><span>{money(form.tax_amount)}</span></div>}
                <div className="flex justify-between border-t border-border pt-1 font-semibold"><span>Total</span><span>{money(totals.total)}</span></div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button>
            <Button disabled={!formValid || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Save quotation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Convert */}
      <Dialog open={!!converting} onOpenChange={(o) => !o && setConverting(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Convert {converting?.quote_number} to a sales order</DialogTitle></DialogHeader>
          {converting && (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">The order is created for {converting.customer_name}. By default it keeps the quoted prices.</p>
              <label className="flex items-center gap-2">
                <Checkbox checked={changePrices} onCheckedChange={(v) => setChangePrices(!!v)} aria-label="Change prices" /> Change prices for this order
              </label>
              <div className="space-y-1.5">
                {converting.items.map((i: any) => (
                  <div key={i.id} className="grid grid-cols-[1fr_auto_110px] items-center gap-2">
                    <span>{i.item_name}</span>
                    <span className="text-xs text-muted-foreground">{Number(i.quantity).toLocaleString()} × quoted {money(i.unit_price)}</span>
                    <Input type="number" min="0" step="any" disabled={!changePrices} className="h-8 text-right"
                      value={changePrices ? newPrices[i.id] ?? "" : String(i.unit_price)}
                      onChange={(e) => setNewPrices({ ...newPrices, [i.id]: e.target.value })} aria-label={`Price for ${i.item_name}`} />
                  </div>
                ))}
              </div>
              {converting.discount_percent > 0 && <p className="text-xs text-muted-foreground">The {Number(converting.discount_percent)}% quotation discount carries over to the order.</p>}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConverting(null)}>Cancel</Button>
            <Button disabled={convert.isPending} onClick={() => convert.mutate()}>{convert.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Create sales order</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
