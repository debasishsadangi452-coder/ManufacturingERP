import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { getIndianReport, getIndianLedgers, createIndianVoucher, indianVoucherAction, getPostingEvents, retryPostingEvent, updateIndianLedger, getIndianTaxCodes, setBillTax, allocateIndianPayment, getIndianAllocations, releaseIndianAllocation, getIndianSettings, updateIndianSettings, createIndianNote, getIndianPeriods, indianPeriodAction, getImportBatch, previewImport, commitImport, downloadIndianImportTemplate, getVoucherDetail, getIndianStock } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, Trash2 } from "lucide-react";

type Tab = "trial-balance" | "day-book" | "profit-loss" | "balance-sheet" | "gst-summary" | "receivables-ageing" | "payables-ageing" | "settle" | "statement" | "notes" | "periods" | "imports" | "stock" | "settings" | "voucher" | "events";

const TABS: [Tab, string][] = [
  ["trial-balance", "Trial Balance"],
  ["day-book", "Day Book"],
  ["profit-loss", "Profit & Loss"],
  ["balance-sheet", "Balance Sheet"],
  ["gst-summary", "GST Summary"],
  ["receivables-ageing", "Receivables"],
  ["payables-ageing", "Payables"],
  ["settle", "Settle Invoices"],
  ["statement", "Party Statement"],
  ["voucher", "New Voucher"],
  ["notes", "Credit / Debit Notes"],
  ["events", "Auto-posting"],
  ["periods", "Periods & Year-end"],
  ["imports", "Data Import"],
  ["stock", "Stock"],
  ["settings", "Settings"],
];

const inr = (v: any) =>
  Number(v ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const today = () => new Date().toISOString().slice(0, 10);
const fyStart = () => {
  const d = new Date();
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-04-01`;
};

function Table({ head, rows, onRow }: { head: string[]; rows: (string | number)[][]; onRow?: (i: number) => void }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>{head.map((h, i) => <th key={h} className={`px-3 py-2 font-medium ${i > 1 ? "text-right" : ""}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={head.length} className="px-3 py-6 text-center text-muted-foreground">No posted data for this period.</td></tr>
          )}
          {rows.map((r, i) => (
            <tr key={i} className={`border-t ${onRow ? "cursor-pointer hover:bg-muted/40" : ""}`} onClick={onRow ? () => onRow(i) : undefined}>
              {r.map((c, j) => <td key={j} className={`px-3 py-2 ${j > 1 ? "text-right tabular-nums" : ""}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VoucherForm({ onDone }: { onDone: () => void }) {
  const [ledgers, setLedgers] = useState<any[]>([]);
  const [type, setType] = useState("journal");
  const [date, setDate] = useState(today());
  const [narration, setNarration] = useState("");
  const [lines, setLines] = useState([{ ledger: "", debit: "", credit: "" }, { ledger: "", debit: "", credit: "" }]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { getIndianLedgers().then((r) => setLedgers(r.data)).catch(() => undefined); }, []);

  const dr = lines.reduce((a, l) => a + Number(l.debit || 0), 0);
  const cr = lines.reduce((a, l) => a + Number(l.credit || 0), 0);
  const balanced = dr > 0 && Math.abs(dr - cr) < 0.005;

  const submit = async (post: boolean) => {
    setBusy(true);
    try {
      await createIndianVoucher({
        voucher_type: type, voucher_date: date, narration, post,
        lines: lines.map((l) => ({ ledger: Number(l.ledger), debit: l.debit || 0, credit: l.credit || 0 })),
      });
      toast.success(post ? "Voucher posted" : "Draft saved");
      onDone();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Could not save voucher");
    } finally { setBusy(false); }
  };

  const set = (i: number, k: string, v: string) =>
    setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v, ...(k === "debit" && v ? { credit: "" } : {}), ...(k === "credit" && v ? { debit: "" } : {}) } : l)));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div><Label>Voucher type</Label>
          <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={type} onChange={(e) => setType(e.target.value)}>
            {["journal", "payment", "receipt", "contra"].map((t) => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}
          </select></div>
        <div><Label>Date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><Label>Narration</Label><Input value={narration} onChange={(e) => setNarration(e.target.value)} /></div>
      </div>
      {lines.map((l, i) => (
        <div key={i} className="grid grid-cols-[1fr_130px_130px_40px] gap-2">
          <select className="h-10 rounded-md border bg-background px-3 text-sm" value={l.ledger} onChange={(e) => set(i, "ledger", e.target.value)}>
            <option value="">Select ledger…</option>
            {ledgers.map((x) => <option key={x.id} value={x.id}>{x.code} · {x.name}</option>)}
          </select>
          <Input type="number" min="0" placeholder="Debit" value={l.debit} onChange={(e) => set(i, "debit", e.target.value)} />
          <Input type="number" min="0" placeholder="Credit" value={l.credit} onChange={(e) => set(i, "credit", e.target.value)} />
          <Button variant="ghost" size="icon" disabled={lines.length <= 2} onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => setLines([...lines, { ledger: "", debit: "", credit: "" }])}><Plus className="mr-1 h-4 w-4" />Add line</Button>
      <div className="flex items-center justify-between rounded-lg border p-3 text-sm">
        <span>Debit ₹{inr(dr)} · Credit ₹{inr(cr)}</span>
        <span className={balanced ? "text-green-600" : "text-destructive"}>{balanced ? "Balanced" : `Difference ₹${inr(dr - cr)}`}</span>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" disabled={busy || !balanced || lines.some((l) => !l.ledger)} onClick={() => submit(false)}>Save draft</Button>
        <Button disabled={busy || !balanced || lines.some((l) => !l.ledger)} onClick={() => submit(true)}>Post voucher</Button>
      </div>
    </div>
  );
}

function SettlePanel() {
  const [kind, setKind] = useState<"sales" | "purchase">("sales");
  const [items, setItems] = useState<any[]>([]);
  const [advances, setAdvances] = useState<any[]>([]);
  const [past, setPast] = useState<any[]>([]);
  const [pay, setPay] = useState("");
  const [inv, setInv] = useState("");
  const [amount, setAmount] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const to = today();
      const [o, a, h] = await Promise.all([
        getIndianReport("open-items", { kind, to }),
        getIndianReport(kind === "sales" ? "receivables-ageing" : "payables-ageing", { to }),
        getIndianAllocations(),
      ]);
      setItems(o.data); setAdvances(a.data.unallocated); setPast(h.data);
    } catch { toast.error("Could not load settlement data"); }
  }, [kind]);
  useEffect(() => { setPay(""); setInv(""); setAmount(""); load(); }, [load]);

  const selPay = advances.find((x) => String(x.voucher_id) === pay);
  const selInv = items.find((x) => String(x.voucher_id) === inv);
  const sameParty = selPay && selInv && selPay.party_id === selInv.party_id;
  const max = sameParty ? Math.min(Number(selPay.unallocated), Number(selInv.outstanding)) : 0;

  const submit = async () => {
    try {
      await allocateIndianPayment({ payment: Number(pay), invoice: Number(inv), amount });
      toast.success("Allocated"); setPay(""); setInv(""); setAmount(""); load();
    } catch (e: any) { toast.error(e.response?.data?.detail || "Could not allocate"); }
  };
  const release = async (id: number) => {
    const reason = window.prompt("Reason for releasing this allocation?");
    if (!reason) return;
    try { await releaseIndianAllocation(id, reason); toast.success("Released"); load(); }
    catch (e: any) { toast.error(e.response?.data?.detail || "Could not release"); }
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {(["sales", "purchase"] as const).map((k) => (
          <Button key={k} size="sm" variant={kind === k ? "default" : "outline"} onClick={() => setKind(k)}>
            {k === "sales" ? "Receipts → Sales invoices" : "Payments → Purchase bills"}
          </Button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_140px_auto] md:items-end">
        <div><Label>{kind === "sales" ? "Receipt (unallocated)" : "Payment (unallocated)"}</Label>
          <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={pay} onChange={(e) => { setPay(e.target.value); setAmount(""); }}>
            <option value="">Select…</option>
            {advances.map((a) => <option key={a.voucher_id} value={a.voucher_id}>{a.number} · {a.party} · ₹{inr(a.unallocated)}</option>)}
          </select></div>
        <div><Label>{kind === "sales" ? "Invoice" : "Bill"} (outstanding)</Label>
          <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={inv} onChange={(e) => { setInv(e.target.value); setAmount(""); }}>
            <option value="">Select…</option>
            {items.map((i) => <option key={i.voucher_id} value={i.voucher_id}>{i.number} · {i.party} · ₹{inr(i.outstanding)}</option>)}
          </select></div>
        <div><Label>Amount</Label><Input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
        <Button disabled={!sameParty || !amount || Number(amount) <= 0 || Number(amount) > max} onClick={submit}>Allocate</Button>
      </div>
      {pay && inv && !sameParty && <p className="text-xs text-destructive">These belong to different parties.</p>}
      {sameParty && <p className="text-xs text-muted-foreground">Up to ₹{inr(max)} can be allocated. Nothing is allocated automatically; leftover receipts stay as advances.</p>}
      <Table head={["Voucher", "Party", "Due", "Total", "Paid", "Outstanding"]}
        rows={items.map((i) => [i.number, i.party, i.due_date, inr(i.total), inr(i.paid), inr(i.outstanding)])}
        onRow={(i) => setOpenId(items[i].voucher_id)} />
      {openId && <VoucherDrawer id={openId} onClose={() => setOpenId(null)} onOpen={setOpenId} />}
      <h3 className="text-sm font-semibold">Allocation history</h3>
      <Table head={["Payment", "Invoice", "Amount", "Date", "Status"]}
        rows={past.map((a) => [a.payment, a.invoice, inr(a.amount), a.date, a.status])} />
      <div className="flex flex-wrap gap-2">
        {past.filter((a) => a.status === "active").slice(0, 10).map((a) => (
          <Button key={a.id} size="sm" variant="outline" onClick={() => release(a.id)}>Release {a.payment} → {a.invoice}</Button>
        ))}
      </div>
    </div>
  );
}

function StatementPanel() {
  const [parties, setParties] = useState<any[]>([]);
  const [ledger, setLedger] = useState("");
  const [from, setFrom] = useState(fyStart());
  const [to, setTo] = useState(today());
  const [data, setData] = useState<any>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => {
    getIndianLedgers().then((r) => setParties(r.data.filter((l: any) => l.control_type === "receivable" || l.control_type === "payable"))).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!ledger) { setData(null); return; }
    getIndianReport("statement", { ledger, from, to }).then((r) => setData(r.data)).catch((e) => toast.error(e.response?.data?.detail || "Could not load statement"));
  }, [ledger, from, to]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div><Label>Customer / supplier</Label>
          <select className="h-10 w-64 rounded-md border bg-background px-3 text-sm" value={ledger} onChange={(e) => setLedger(e.target.value)}>
            <option value="">Select…</option>
            {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select></div>
        <div><Label>From</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><Label>To</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        {data && <Button variant="outline" onClick={() => window.print()}>Print</Button>}
      </div>
      {data && (<>
        <p className="text-sm">Opening ₹{inr(data.opening)} · Closing <b>₹{inr(data.closing)}</b> <span className="text-muted-foreground">(positive = debit)</span></p>
        <Table head={["Date", "Voucher", "Narration", "Debit", "Credit", "Balance"]}
          rows={data.rows.map((r: any) => [r.date, r.number, r.narration, inr(r.debit), inr(r.credit), inr(r.balance)])}
          onRow={(i) => setOpenId(data.rows[i].voucher_id)} />
        {data.open_items && <>
          <h3 className="text-sm font-semibold">Open invoices</h3>
          <Table head={["Voucher", "Date", "Due", "Total", "Outstanding"]}
            rows={data.open_items.map((i: any) => [i.number, i.date, i.due_date, inr(i.total), inr(i.outstanding)])}
            onRow={(i) => setOpenId(data.open_items[i].voucher_id)} />
        </>}
        {data.unallocated && data.unallocated.length > 0 && <>
          <h3 className="text-sm font-semibold">Unallocated receipts / advances</h3>
          <Table head={["Voucher", "Date", "Amount"]} rows={data.unallocated.map((u: any) => [u.number, u.date, inr(u.unallocated)])} />
        </>}
      </>)}
      {openId && <VoucherDrawer id={openId} onClose={() => setOpenId(null)} onOpen={setOpenId} />}
    </div>
  );
}

function NotesPanel() {
  const [kind, setKind] = useState<"sales" | "purchase">("sales");
  const [docs, setDocs] = useState<any[]>([]);
  const [against, setAgainst] = useState("");
  const [taxable, setTaxable] = useState("");
  const [date, setDate] = useState(today());
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAgainst("");
    getIndianReport("day-book", { type: kind, from: "2000-01-01", to: today() })
      .then((r) => setDocs(r.data.filter((d: any) => d.status === "posted")))
      .catch(() => toast.error("Could not load documents"));
  }, [kind]);

  const submit = async () => {
    setBusy(true);
    try {
      const r = await createIndianNote({ against: Number(against), taxable_value: taxable, voucher_date: date, reason });
      toast.success(`${kind === "sales" ? "Credit" : "Debit"} note ${r.data.voucher_number} posted (₹${inr(r.data.total)} incl. GST)`);
      setTaxable(""); setReason("");
    } catch (e: any) { toast.error(e.response?.data?.detail || "Could not post note"); }
    setBusy(false);
  };

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex gap-2">
        {(["sales", "purchase"] as const).map((k) => (
          <Button key={k} size="sm" variant={kind === k ? "default" : "outline"} onClick={() => setKind(k)}>
            {k === "sales" ? "Credit note (sales return / price cut)" : "Debit note (purchase return)"}
          </Button>
        ))}
      </div>
      <div><Label>{kind === "sales" ? "Sales invoice" : "Purchase bill"}</Label>
        <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={against} onChange={(e) => setAgainst(e.target.value)}>
          <option value="">Select…</option>
          {docs.map((d) => <option key={d.id} value={d.id}>{d.number} · {d.party} · ₹{inr(d.amount)}</option>)}
        </select></div>
      <div className="grid gap-3 md:grid-cols-2">
        <div><Label>Value before GST</Label><Input type="number" min="0" value={taxable} onChange={(e) => setTaxable(e.target.value)} /></div>
        <div><Label>Date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      </div>
      <div><Label>Reason</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} /></div>
      <p className="text-xs text-muted-foreground">GST is reversed at the original invoice's rate and place of supply. A note can never exceed the document's remaining value, and reduces its outstanding balance.</p>
      <Button disabled={busy || !against || !taxable || Number(taxable) <= 0 || !reason.trim()} onClick={submit}>Post note</Button>
    </div>
  );
}

function PeriodsPanel() {
  const [years, setYears] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    getIndianPeriods().then((r) => setYears(r.data)).catch(() => toast.error("Could not load periods"));
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (kind: "period" | "year", id: number, action: string, needReason = false) => {
    let reason = "";
    if (needReason) {
      reason = window.prompt("Reason (recorded in the audit log)?") || "";
      if (!reason) return;
    } else if (action === "close" && !window.confirm("Close this financial year? All its periods will be locked.")) return;
    setBusy(true);
    try { await indianPeriodAction(kind, id, action, reason); toast.success("Done"); load(); }
    catch (e: any) {
      const errs: string[] = e.response?.data?.errors;
      toast.error(errs && errs.length > 1 ? errs.join(" ") : e.response?.data?.detail || "Not allowed (admin only)");
    }
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      {years.map((y) => (
        <div key={y.id} className="space-y-3 rounded-lg border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">FY {y.name} <span className="text-sm text-muted-foreground">· {y.start} to {y.end} · {y.status}</span></p>
            {y.status === "open"
              ? <Button size="sm" disabled={busy} onClick={() => act("year", y.id, "close")}>Close year</Button>
              : <Button size="sm" variant="outline" disabled={busy} onClick={() => act("year", y.id, "reopen", true)}>Reopen year</Button>}
          </div>
          {y.blockers.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-xs text-destructive">
              {y.blockers.map((b: string) => <li key={b}>{b}</li>)}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            {y.periods.map((p: any) => (
              <Button key={p.id} size="sm" variant={p.status === "locked" ? "secondary" : "outline"}
                disabled={busy || y.status === "closed"}
                onClick={() => act("period", p.id, p.status === "locked" ? "unlock" : "lock", p.status === "locked")}>
                {new Date(p.start).toLocaleString("en-IN", { month: "short", year: "2-digit" })} · {p.status === "locked" ? "Locked" : "Open"}
              </Button>
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Locked periods reject any posting. Unlocking and reopening need a reason and are audit-logged. Closing is blocked while vouchers are pending, auto-posting events have failed, or the trial balance is out of balance.</p>
    </div>
  );
}

const fmtDate = (d: any) => (d ? String(d).slice(0, 10) : "");

function VoucherDrawer({ id, onClose, onOpen }: { id: number; onClose: () => void; onOpen: (id: number) => void }) {
  const [v, setV] = useState<any>(null);
  useEffect(() => {
    setV(null);
    getVoucherDetail(id).then((r) => setV(r.data)).catch(() => { toast.error("Could not load voucher"); onClose(); });
  }, [id]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div className="h-full w-full max-w-2xl overflow-y-auto bg-background p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        {!v ? <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div> : (
          <div className="space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-lg font-semibold">{v.number || "(draft)"} <span className="text-sm font-normal text-muted-foreground">· {v.type.replace("_", " ")} · {v.status}</span></p>
                <p className="text-sm text-muted-foreground">{fmtDate(v.date)}{v.due_date ? ` · due ${fmtDate(v.due_date)}` : ""} · FY {v.financial_year}{v.party ? ` · ${v.party}` : ""}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
            </div>
            {v.narration && <p className="text-sm">{v.narration}</p>}
            {v.is_opening && <p className="text-xs text-muted-foreground">Opening outstanding document: it has no ledger entries of its own; its value sits in the party's opening balance.</p>}
            {v.source && (
              <div className="rounded-lg border p-3 text-sm">
                <p className="font-medium">Source document</p>
                <p className="text-muted-foreground">{v.source.label}</p>
                {v.source.page && <a className="text-primary underline" href={v.source.page}>Open {v.source.page.replace("/", "")} module</a>}
              </div>
            )}
            {v.lines.length > 0 && <Table head={["Ledger", "Narration", "Debit", "Credit"]} rows={v.lines.map((l: any) => [l.ledger, l.narration, l.debit ? inr(l.debit) : "", l.credit ? inr(l.credit) : ""])} />}
            {v.tax_lines.length > 0 && <>
              <p className="text-sm font-medium">GST applied</p>
              <Table head={["Component", "Rate", "Taxable value", "Tax"]} rows={v.tax_lines.map((t: any) => [t.component, `${t.rate}%`, inr(t.taxable_value), inr(t.tax)])} />
            </>}
            <div className="flex flex-wrap gap-2 text-sm">
              {v.reversal_of && <Button size="sm" variant="outline" onClick={() => onOpen(v.reversal_of.id)}>Reverses {v.reversal_of.number}</Button>}
              {v.reversed_by && <Button size="sm" variant="outline" onClick={() => onOpen(v.reversed_by.id)}>Reversed by {v.reversed_by.number}</Button>}
              {v.against && <Button size="sm" variant="outline" onClick={() => onOpen(v.against.id)}>Against {v.against.number}</Button>}
              {v.notes.map((n: any) => <Button key={n.id} size="sm" variant="outline" onClick={() => onOpen(n.id)}>{n.type.replace("_", " ")} {n.number}</Button>)}
            </div>
            {v.allocations.length > 0 && <>
              <p className="text-sm font-medium">Settlements</p>
              <Table head={["With", "Amount", "Status"]} rows={v.allocations.map((a: any) => [a.with, inr(a.amount), a.status])}
                onRow={(i) => onOpen(v.allocations[i].with_id)} />
            </>}
            <p className="text-sm font-medium">Audit trail</p>
            <Table head={["When", "Who", "Action", "Reason"]} rows={v.audit.map((a: any) => [String(a.timestamp).replace("T", " ").slice(0, 16), a.user || "system", a.action, a.reason])} />
          </div>
        )}
      </div>
    </div>
  );
}

function StockPanel() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { getIndianStock().then((r) => setData(r.data)).catch(() => toast.error("Could not load stock")); }, []);
  if (!data) return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Quantity and value of stock as booked in this ledger. It moves with goods receipts, production and cost of sales, and reconciles to the stock ledgers.</p>
      <Table head={["Item", "Quantity", "Value", "Average cost"]}
        rows={[...data.items.map((r: any) => [r.item, Number(r.qty).toLocaleString("en-IN"), inr(r.value), r.average_cost == null ? "-" : inr(r.average_cost)]),
          ["Total", "", inr(data.total_value), ""]]} />
    </div>
  );
}

function ImportsPanel() {
  const KINDS: [string, string, string][] = [
    ["chart-of-accounts", "Chart of accounts", "Groups and ledgers. List a parent group before its children."],
    ["tax-codes", "GST rates", "Rates with effective dates. An existing rate must be end-dated first."],
    ["opening-balances", "Opening balances", "Ledger balances on go-live. Debits must equal credits. One time, before any voucher is posted."],
    ["open-invoices", "Outstanding invoices & bills", "Open documents per customer/supplier. Must add up to each party's opening balance, so import opening balances first. One time."],
    ["opening-stock", "Opening stock", "Quantity and value per item. Must add up to the stock ledgers' opening balances. One time."],
  ];
  const [kind, setKind] = useState(KINDS[2][0]);
  const [batch, setBatch] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setBatch(null); getImportBatch(kind).then((r) => setBatch(r.data)).catch(() => undefined); }, [kind]);

  const template = async () => {
    const r = await downloadIndianImportTemplate(kind);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(r.data); a.download = `${kind}_template.csv`; a.click();
  };
  const upload = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { const r = await previewImport(kind, f); setBatch(r.data); }
    catch (e: any) { toast.error(e.response?.data?.detail || "Upload failed (admin only)"); }
    setBusy(false);
  };
  const commit = async () => {
    if (!window.confirm("Apply this import? It cannot be undone.")) return;
    setBusy(true);
    try { const r = await commitImport(kind, batch.id); setBatch(r.data); toast.success("Imported"); }
    catch (e: any) { toast.error(e.response?.data?.detail || "Could not import"); }
    setBusy(false);
  };

  const done = batch?.status === "committed";
  const cols = batch?.rows?.length ? Object.keys(batch.rows[0]).filter((k) => k !== "row" && k !== "item_id") : [];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {KINDS.map(([id, label]) => <Button key={id} size="sm" variant={kind === id ? "default" : "outline"} onClick={() => setKind(id)}>{label}</Button>)}
      </div>
      <p className="text-sm text-muted-foreground">{KINDS.find((k) => k[0] === kind)?.[2]} Upload a CSV or Excel (.xlsx) file; nothing is written until you review the preview and confirm.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={template}>Download template</Button>
        {!done && <Input type="file" accept=".csv,.xlsx" className="w-72" disabled={busy} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />}
      </div>
      {batch && (<>
        <p className="text-sm">{batch.file} · {done ? <b className="text-green-600">Imported</b> : "Preview"} · {batch.rows.length} row(s)
          {kind === "opening-balances" && <> · Debit ₹{inr(batch.total_debit)} · Credit ₹{inr(batch.total_credit)}</>}</p>
        {batch.errors.length > 0 && (
          <div className="rounded-lg border border-destructive/40 p-3 text-sm">
            <p className="font-medium text-destructive">{batch.errors.length} problem(s). Fix the file and upload it again.</p>
            <ul className="mt-1 list-disc pl-5 text-xs">{batch.errors.map((e: any, i: number) => <li key={i}>{e.row ? `Row ${e.row}: ` : ""}{e.message}</li>)}</ul>
          </div>
        )}
        {batch.warnings?.length > 0 && (
          <div className="rounded-lg border p-3 text-sm">
            <p className="font-medium">Heads up</p>
            <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">{batch.warnings.map((e: any, i: number) => <li key={i}>{e.message}</li>)}</ul>
          </div>
        )}
        {cols.length > 0 && <Table head={cols.map((c) => c.replace("_", " "))} rows={batch.rows.map((r: any) => cols.map((c) => String(r[c] ?? "")))} />}
        {batch.status === "preview" && batch.errors.length === 0 && batch.rows.length > 0 && <Button disabled={busy} onClick={commit}>Apply import</Button>}
      </>)}
    </div>
  );
}

function SettingsPanel() {
  const [s, setS] = useState<any>(null);
  useEffect(() => { getIndianSettings().then((r) => setS(r.data)).catch(() => toast.error("Could not load settings")); }, []);
  if (!s) return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  const save = async (patch: any) => {
    try { await updateIndianSettings(patch); setS({ ...s, ...patch }); toast.success("Saved"); }
    catch (e: any) { toast.error(e.response?.data?.detail || "Could not save (admin only)"); }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-lg border p-4 text-sm">
        <p className="font-medium">Company registration</p>
        <p className="text-muted-foreground">GST state code {s.state_code} · GSTIN {s.gstin || "not set"}</p>
      </div>
      <div className="space-y-2 rounded-lg border p-4">
        <Label>Cost of goods sold is recognised on</Label>
        <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={s.cogs_on} onChange={(e) => save({ cogs_on: e.target.value })}>
          <option value="invoice">Sales invoice</option>
          <option value="dispatch">Dispatch</option>
        </select>
        <p className="text-xs text-muted-foreground">
          {s.cogs_locked ? "Cost of goods sold has already been posted, so this policy can no longer be changed." : "Can be changed until the first cost-of-goods-sold entry is posted."}
        </p>
      </div>
      <div className="space-y-2 rounded-lg border p-4">
        <Label>Inventory costing method</Label>
        <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={s.costing_method} onChange={(e) => save({ costing_method: e.target.value })}>
          <option value="standard">Standard (the ERP's recipe/production cost)</option>
          <option value="weighted_average">Weighted average (actual purchase cost)</option>
        </select>
        <p className="text-xs text-muted-foreground">
          {s.costing_locked ? "Stock has already been issued or produced, so the method can no longer be changed." : "Can be changed until stock is first issued or produced."}
        </p>
      </div>
      <label className="flex items-start gap-3 rounded-lg border p-4 text-sm">
        <input type="checkbox" className="mt-1" checked={s.require_bill_gst} onChange={(e) => save({ require_bill_gst: e.target.checked })} />
        <span><span className="font-medium">Hold vendor bills until GST details are entered</span><br />
          <span className="text-xs text-muted-foreground">Needed to claim input tax credit. Held bills appear under Auto-posting.</span></span>
      </label>
    </div>
  );
}

function EventsPanel() {
  const [events, setEvents] = useState<any[]>([]);
  const [parties, setParties] = useState<any[]>([]);
  const [codes, setCodes] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<number | "all" | null>(null);
  const [taxCodes, setTaxCodes] = useState<any[]>([]);
  const [gstForm, setGstForm] = useState<Record<number, { taxable: string; code: string; state: string; itc: boolean }>>({});

  const load = useCallback(async () => {
    try {
      const [e, l, t] = await Promise.all([getPostingEvents(), getIndianLedgers(), getIndianTaxCodes()]);
      setTaxCodes(t.data);
      setEvents(e.data);
      setParties(l.data.filter((x: any) => x.control_type === "receivable" && !x.state_code));
    } catch {
      toast.error("Could not load auto-posting events");
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const failed = events.filter((e) => e.status === "failed");

  const retry = async (id: number) => {
    setBusy(id);
    try {
      const r = await retryPostingEvent(id);
      r.data.status === "posted" ? toast.success("Posted") : toast.error(r.data.message || "Still failing");
    } catch (e: any) { toast.error(e.response?.data?.detail || "Retry failed"); }
    setBusy(null); load();
  };

  const retryAll = async () => {
    setBusy("all");
    for (const e of failed) { try { await retryPostingEvent(e.id); } catch { /* reported in list */ } }
    setBusy(null); load();
  };

  const needsGst = (e: any) => e.event === "vendor_bill" && e.status === "failed" && /GST details|does not match/.test(e.message);

  const saveGst = async (e: any) => {
    const f = gstForm[e.id];
    if (!f || !f.taxable || !f.code || !/^\d{2}$/.test(f.state)) { toast.error("Enter taxable value, GST rate and a 2-digit supplier state"); return; }
    try {
      await setBillTax({ bill: Number(e.source_id), tax_code: Number(f.code), taxable_value: f.taxable, supplier_state: f.state, itc_eligible: f.itc });
      await retry(e.id);
    } catch (err: any) { toast.error(err.response?.data?.detail || "Could not save GST details"); }
  };

  const saveState = async (id: number) => {
    const code = (codes[id] || "").trim();
    if (!/^\d{2}$/.test(code)) { toast.error("Enter a 2-digit GST state code, e.g. 27"); return; }
    try { await updateIndianLedger(id, { state_code: code }); toast.success("State saved"); load(); }
    catch (e: any) { toast.error(e.response?.data?.detail || "Could not save"); }
  };

  return (
    <div className="space-y-6">
      {parties.length > 0 && (
        <div className="space-y-2 rounded-lg border p-4">
          <p className="text-sm font-medium">Customers missing a GST state code</p>
          <p className="text-xs text-muted-foreground">Invoices cannot be posted until the place of supply is known. Save the state, then retry failed events.</p>
          {parties.map((p) => (
            <div key={p.id} className="flex items-center gap-2">
              <span className="w-64 truncate text-sm">{p.name}</span>
              <Input className="w-24" maxLength={2} placeholder="27" value={codes[p.id] || ""}
                onChange={(e) => setCodes({ ...codes, [p.id]: e.target.value })} />
              <Button size="sm" variant="outline" onClick={() => saveState(p.id)}>Save</Button>
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{failed.length} failed · {events.length} recent events</p>
        <Button size="sm" disabled={!failed.length || busy !== null} onClick={retryAll}>
          {busy === "all" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Retry all failed
        </Button>
      </div>
      <Table head={["Event", "Source", "Status", "Message"]}
        rows={events.map((e) => [e.event, `#${e.source_id}`, e.status, e.message])} />
      {events.filter(needsGst).map((e) => {
        const f = gstForm[e.id] || { taxable: "", code: "", state: "", itc: true };
        const set = (patch: Partial<typeof f>) => setGstForm({ ...gstForm, [e.id]: { ...f, ...patch } });
        return (
          <div key={e.id} className="space-y-2 rounded-lg border p-4">
            <p className="text-sm font-medium">Vendor bill #{e.source_id} needs GST details</p>
            <p className="text-xs text-muted-foreground">{e.message}</p>
            <div className="flex flex-wrap items-end gap-2">
              <div><Label>Taxable value</Label><Input className="w-32" type="number" min="0" value={f.taxable} onChange={(x) => set({ taxable: x.target.value })} /></div>
              <div><Label>GST rate</Label>
                <select className="h-10 rounded-md border bg-background px-3 text-sm" value={f.code} onChange={(x) => set({ code: x.target.value })}>
                  <option value="">Select…</option>
                  {taxCodes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select></div>
              <div><Label>Supplier state</Label><Input className="w-24" maxLength={2} placeholder="27" value={f.state} onChange={(x) => set({ state: x.target.value })} /></div>
              <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={f.itc} onChange={(x) => set({ itc: x.target.checked })} />Input credit eligible</label>
              <Button size="sm" disabled={busy !== null} onClick={() => saveGst(e)}>Save & retry</Button>
            </div>
          </div>
        );
      })}
      {failed.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {failed.slice(0, 12).map((e) => (
            <Button key={e.id} size="sm" variant="outline" disabled={busy !== null} onClick={() => retry(e.id)}>
              Retry {e.event} #{e.source_id}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function IndianAccounting() {
  const [tab, setTab] = useState<Tab>("trial-balance");
  const [from, setFrom] = useState(fyStart());
  const [to, setTo] = useState(today());
  const [data, setData] = useState<any>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (tab === "voucher" || tab === "events" || tab === "settle" || tab === "statement" || tab === "notes" || tab === "periods" || tab === "imports" || tab === "stock" || tab === "settings") return;
    setLoading(true); setError(null);
    try {
      const r = await getIndianReport(tab, { from, to });
      setData(r.data);
    } catch (e: any) {
      setData(null);
      setError(e.response?.data?.detail || "Could not load report");
    } finally { setLoading(false); }
  }, [tab, from, to]);

  useEffect(() => { load(); }, [load]);

  const reverse = async (id: number) => {
    const reason = window.prompt("Reason for reversal?");
    if (!reason) return;
    try { await indianVoucherAction(id, "reverse", { reason }); toast.success("Voucher reversed"); load(); }
    catch (e: any) { toast.error(e.response?.data?.detail || "Could not reverse"); }
  };

  const render = () => {
    if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
    if (error) return <p className="py-10 text-center text-sm text-destructive">{error}</p>;
    if (!data) return null;
    if (tab === "trial-balance") {
      const t = data.totals;
      return (<div className="space-y-3">
        <p className={`text-sm ${data.is_balanced ? "text-green-600" : "text-destructive"}`}>
          {data.is_balanced ? "Ledger is balanced" : `Out of balance by ₹${inr(data.difference)}`}</p>
        <Table head={["Code", "Ledger", "Opening Dr", "Opening Cr", "Period Dr", "Period Cr", "Closing Dr", "Closing Cr"]}
          rows={[...data.rows.map((r: any) => [r.code, r.name, inr(r.opening_debit), inr(r.opening_credit), inr(r.period_debit), inr(r.period_credit), inr(r.closing_debit), inr(r.closing_credit)]),
            ["", "Total", inr(t.od), inr(t.oc), inr(t.pd), inr(t.pc), inr(t.cd), inr(t.cc)]]} /></div>);
    }
    if (tab === "day-book") {
      return (<Table head={["Date", "Voucher", "Type", "Party / Narration", "Amount", "Status"]}
        rows={data.map((r: any) => [r.date, r.number, r.type, r.party || r.narration, inr(r.amount), r.status])}
        onRow={(i) => setOpenId(data[i].id)} />);
    }
    if (tab === "profit-loss") {
      return (<div className="space-y-3">
        <Table head={["Group", "Nature", "Amount"]} rows={Object.entries(data.groups).map(([k, g]: any) => [k, g.nature, inr(g.total)])} />
        <div className="rounded-lg border p-3 text-sm">Gross profit ₹{inr(data.gross_profit)} · <b>Net {Number(data.net_profit) >= 0 ? "profit" : "loss"} ₹{inr(Math.abs(data.net_profit))}</b></div></div>);
    }
    if (tab === "balance-sheet") {
      return (<div className="space-y-3">
        <Table head={["Group", "Nature", "Amount"]} rows={[...Object.entries(data.groups).map(([k, g]: any) => [k, g.nature, inr(g.total)]), ["Profit to date", "equity", inr(data.profit_to_date)]]} />
        <div className="rounded-lg border p-3 text-sm">Assets ₹{inr(data.assets)} · Liabilities + Equity ₹{inr(data.total_liabilities_and_equity)} ·{" "}
          <span className={data.is_balanced ? "text-green-600" : "text-destructive"}>{data.is_balanced ? "Balanced" : "Not balanced"}</span></div></div>);
    }
    if (tab === "gst-summary") {
      const rows: any[] = [];
      Object.entries(data.by_type).forEach(([t, list]: any) => list.forEach((r: any) => rows.push([t, r.component, `${r.rate}%`, inr(r.taxable_value), inr(r.tax)])));
      return (<div className="space-y-2"><p className="text-xs text-muted-foreground">{data.label}</p>
        <Table head={["Type", "Component", "Rate", "Taxable value", "Tax"]} rows={rows} /></div>);
    }
    const bk = ["current", "1-30", "31-60", "61-90", "90+"];
    return (<div className="space-y-3">
      <p className="text-xs text-muted-foreground">Ageing by days past due as of {to}. Advances are unallocated receipts/payments and are not netted off.</p>
      <Table head={["Party", "Total", ...bk.map((b) => (b === "current" ? "Not due" : b)), "Advance"]}
        rows={[...data.parties.map((p: any) => [p.party, inr(p.total), ...bk.map((b) => inr(p.buckets[b])), inr(p.advance)]),
          ["Total", inr(data.grand_total), ...bk.map((b) => inr(data.totals[b])), ""]]} /></div>);
  };

  return (
    <div className="space-y-5 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Accounting <span className="text-sm font-normal text-muted-foreground">· Indian system (INR, GST)</span></h1>
      </div>
      <div className="flex flex-wrap gap-1 border-b">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-3 py-2 text-sm ${tab === id ? "border-b-2 border-primary font-semibold" : "text-muted-foreground"}`}>{label}</button>
        ))}
      </div>
      {tab !== "voucher" && tab !== "events" && tab !== "settle" && tab !== "statement" && tab !== "notes" && tab !== "periods" && tab !== "imports" && tab !== "stock" && tab !== "settings" && (
        <div className="flex flex-wrap items-end gap-3">
          <div><Label>From</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><Label>To</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          {tab === "day-book" && <p className="text-xs text-muted-foreground">To reverse a posted voucher use the API / Reverse action below.</p>}
        </div>
      )}
      {openId && <VoucherDrawer id={openId} onClose={() => setOpenId(null)} onOpen={setOpenId} />}
      {tab === "voucher" ? <VoucherForm onDone={() => setTab("day-book")} /> : tab === "events" ? <EventsPanel /> : tab === "settle" ? <SettlePanel /> : tab === "statement" ? <StatementPanel /> : tab === "notes" ? <NotesPanel /> : tab === "periods" ? <PeriodsPanel /> : tab === "imports" ? <ImportsPanel /> : tab === "stock" ? <StockPanel /> : tab === "settings" ? <SettingsPanel /> : render()}
      {tab === "day-book" && Array.isArray(data) && data.filter((r: any) => r.status === "posted").length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data.filter((r: any) => r.status === "posted").slice(0, 10).map((r: any) => (
            <Button key={r.id} variant="outline" size="sm" onClick={() => reverse(r.id)}>Reverse {r.number}</Button>
          ))}
        </div>
      )}
    </div>
  );
}
