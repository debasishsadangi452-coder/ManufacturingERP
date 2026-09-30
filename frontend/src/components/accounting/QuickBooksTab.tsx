import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle, Cloud, CloudUpload, Download, Link2, RefreshCw, Unplug, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  autoMapQuickBooksAccounts,
  connectQuickBooks,
  disconnectQuickBooks,
  getQuickBooksAccountMappings,
  getQuickBooksAccounts,
  getQuickBooksOverview,
  pushAllToQuickBooks,
  retryQuickBooksErrors,
  setQuickBooksAccountMapping,
  syncQuickBooks,
} from "@/lib/api";

const IMPORT_OPTIONS: [string, string][] = [
  ["all", "Everything"],
  ["customers", "Customers"],
  ["vendors", "Vendors"],
  ["items", "Items"],
  ["estimates", "Estimates (sales orders)"],
  ["invoices", "Invoices"],
  ["payments", "Customer payments"],
  ["purchase_orders", "Purchase orders"],
  ["bills", "Bills"],
  ["company", "Company details"],
];

// How each kind of ERP ledger activity reaches QuickBooks (mirrors quickbooks/push.py).
const ROUTING: [string, string][] = [
  ["Invoices, vendor bills, customer payments, bill payments", "Sent as the QuickBooks document; QuickBooks books them itself"],
  ["Manual journals, expenses, cash & bank, tax adjustments", "Sent as QuickBooks journal entries (uses the account mapping below)"],
  ["Goods receipts, cost of goods sold, production, inventory valuation", "Not sent — QuickBooks values stock from its inventory items and the quantities the ERP mirrors"],
  ["Year-end closing", "Not sent — QuickBooks closes the year itself"],
];

const errText = (e: any) => e?.response?.data?.detail || e?.response?.data?.error || e?.message || "Request failed";

export function QuickBooksTab() {
  const [overview, setOverview] = useState<any>(null);
  const [mappings, setMappings] = useState<any[]>([]);
  const [qbAccounts, setQbAccounts] = useState<any[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [importType, setImportType] = useState("all");
  const [showAllAccounts, setShowAllAccounts] = useState(false);

  const connected = !!overview?.connected;

  const load = async () => {
    try {
      const [ov, maps] = await Promise.all([getQuickBooksOverview(), getQuickBooksAccountMappings()]);
      setOverview(ov.data);
      setMappings(maps.data || []);
      if (ov.data?.connected) {
        getQuickBooksAccounts().then((r) => setQbAccounts(r.data || [])).catch(() => setQbAccounts([]));
      }
    } catch (e: any) {
      toast.error("Could not load QuickBooks status", { description: errText(e) });
    }
  };

  useEffect(() => { load(); }, []);

  // "Send everything" and "Import" run in the background on the server; while
  // one is running, refresh every few seconds and report when it finishes.
  const runningJob = (overview?.recent_sync_runs || []).find((r: any) => r.status === "running");
  const [watchedRunId, setWatchedRunId] = useState<number | null>(null);
  useEffect(() => {
    if (!runningJob) return;
    const timer = setTimeout(load, 4000);
    return () => clearTimeout(timer);
  }, [overview]);
  useEffect(() => {
    if (!watchedRunId || !overview) return;
    const run = (overview.recent_sync_runs || []).find((r: any) => r.id === watchedRunId);
    if (!run || run.status === "running") return;
    setWatchedRunId(null);
    const label = run.sync_type === "push_all" ? "Send to QuickBooks" : "Import from QuickBooks";
    if (run.status === "success") {
      toast.success(`${label} finished: ${run.records_created} created, ${run.records_updated} updated`);
    } else {
      toast.error(`${label} finished with problems`, { description: run.error_message || "See the Not sent list." });
    }
  }, [overview, watchedRunId]);

  const startJob = async (key: string, fn: () => Promise<any>, label: string) => {
    setBusy(key);
    try {
      const res = await fn();
      setWatchedRunId(res.data?.id ?? null);
      toast.info(`${label} started`, { description: "Running in the background — progress shows in Sync history." });
      await load();
    } catch (e: any) {
      toast.error(`Could not start: ${label}`, { description: errText(e) });
    } finally {
      setBusy(null);
    }
  };

  const run = async (key: string, fn: () => Promise<any>, success: (res: any) => string) => {
    setBusy(key);
    try {
      const res = await fn();
      toast.success(success(res));
      await load();
    } catch (e: any) {
      toast.error("QuickBooks action failed", { description: errText(e) });
    } finally {
      setBusy(null);
    }
  };

  const handleConnect = async () => {
    setBusy("connect");
    try {
      const res = await connectQuickBooks("/accounting");
      window.location.href = res.data.authorization_url;
    } catch (e: any) {
      toast.error("Could not start the QuickBooks connection", { description: errText(e) });
      setBusy(null);
    }
  };

  const leafMappings = useMemo(() => mappings.filter((m) => !m.is_header), [mappings]);
  const unmappedCount = leafMappings.filter((m) => !m.quickbooks_account_id).length;
  const visibleMappings = showAllAccounts ? leafMappings : leafMappings.filter((m) => !m.quickbooks_account_id || m.auto_mapped).slice(0, 200);

  const saveMapping = async (row: any, qbId: string) => {
    const qb = qbAccounts.find((a) => a.id === qbId);
    try {
      const res = await setQuickBooksAccountMapping({
        account: row.account,
        quickbooks_account_id: qbId === "__none__" ? "" : qbId,
        quickbooks_account_name: qb?.name || "",
        quickbooks_account_type: qb?.type || "",
      });
      setMappings(res.data || []);
      toast.success(`${row.code} ${row.name} → ${qb ? qb.name : "not mapped"}`);
    } catch (e: any) {
      toast.error("Could not save the mapping", { description: errText(e) });
    }
  };

  if (!overview) {
    return <div className="py-16 text-center text-sm text-muted-foreground">Loading QuickBooks…</div>;
  }

  const pendingTotal = (overview.entities || []).reduce((s: number, r: any) => s + (r.pending || 0), 0);

  return (
    <div className="space-y-6">
      {/* Connection */}
      <Card className="border border-border/60">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Cloud className="h-5 w-5 text-primary" /> QuickBooks — main books
              </CardTitle>
              <CardDescription className="mt-1 max-w-2xl">
                QuickBooks is the company's main set of books; the ERP keeps local books for day-to-day work.
                Every ERP accounting record reaches QuickBooks exactly once.
              </CardDescription>
            </div>
            {connected ? (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 bg-emerald-500/5">
                  <CheckCircle className="h-3 w-3 mr-1" /> Connected
                </Badge>
                <Button size="sm" variant="outline" className="gap-1.5" disabled={busy !== null}
                  onClick={() => window.confirm("Disconnect QuickBooks? ERP records stop being sent until you reconnect.") &&
                    run("disconnect", disconnectQuickBooks, () => "QuickBooks disconnected")}>
                  <Unplug className="h-3.5 w-3.5" /> Disconnect
                </Button>
              </div>
            ) : (
              <Button size="sm" className="gap-1.5" disabled={busy !== null || !overview.configured} onClick={handleConnect}>
                <Link2 className="h-3.5 w-3.5" /> {busy === "connect" ? "Opening QuickBooks…" : "Connect QuickBooks"}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="text-sm">
          {!overview.configured && (
            <p className="text-amber-700">QuickBooks app credentials are not configured on the server.</p>
          )}
          {connected && overview.connection && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                ["Company", overview.connection.company_name || "—"],
                ["Environment", overview.connection.environment || overview.environment],
                ["Connected", overview.connection.connected_at ? new Date(overview.connection.connected_at).toLocaleString() : "—"],
                ["Last import", overview.connection.last_synced_at ? new Date(overview.connection.last_synced_at).toLocaleString() : "Never"],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                  <p className="font-medium text-foreground mt-0.5 break-words">{value}</p>
                </div>
              ))}
            </div>
          )}
          {!connected && overview.configured && (
            <p className="text-muted-foreground">Not connected. Connect to start sending ERP records to QuickBooks.</p>
          )}
        </CardContent>
      </Card>

      {/* Send / status */}
      <Card className="border border-border/60">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2"><CloudUpload className="h-4 w-4 text-primary" /> Sync status</CardTitle>
              <CardDescription className="mt-1">
                New records are sent automatically. Use “Send everything” to catch up on anything not yet in QuickBooks.
              </CardDescription>
            </div>
            <Button className="gap-1.5" disabled={!connected || busy !== null || !!runningJob}
              onClick={() => startJob("push", pushAllToQuickBooks, "Send to QuickBooks")}>
              <CloudUpload className="h-4 w-4" />
              {runningJob?.sync_type === "push_all"
                ? `Sending… ${runningJob.records_seen} processed`
                : `Send everything to QuickBooks${pendingTotal ? ` (${pendingTotal})` : ""}`}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto rounded-md border border-border/60">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Record type</TableHead>
                  <TableHead className="text-right">In ERP</TableHead>
                  <TableHead className="text-right">In QuickBooks</TableHead>
                  <TableHead className="text-right">Waiting</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(overview.entities || []).map((r: any) => (
                  <TableRow key={r.entity_type}>
                    <TableCell className="font-medium">{r.label}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.total}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.sent}</TableCell>
                    <TableCell className={`text-right tabular-nums ${r.pending ? "text-amber-600 font-semibold" : "text-muted-foreground"}`}>{r.pending}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">
            {overview.local_only_journal_entries} ledger entries stay in the local books only (inventory, cost of goods sold,
            production, and entries QuickBooks derives from invoices, bills and payments).
          </p>
          <div className="overflow-x-auto rounded-md border border-border/60">
            <Table>
              <TableHeader>
                <TableRow><TableHead>ERP activity</TableHead><TableHead>How it reaches QuickBooks</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {ROUTING.map(([what, how]) => (
                  <TableRow key={what}>
                    <TableCell className="font-medium text-sm">{what}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{how}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Problems */}
      <Card className="border border-border/60">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className={`h-4 w-4 ${overview.error_count ? "text-red-500" : "text-muted-foreground"}`} />
                Not sent ({overview.error_count})
              </CardTitle>
              <CardDescription className="mt-1">Records QuickBooks refused. Fix the cause (often an account mapping), then retry.</CardDescription>
            </div>
            <Button variant="outline" className="gap-1.5" disabled={!connected || busy !== null || !overview.error_count}
              onClick={() => run("retry", retryQuickBooksErrors, (res) =>
                `Retried: ${res.data.fixed} sent, ${res.data.failed} still failing${res.data.skipped ? `, ${res.data.skipped} no longer exist` : ""}${res.data.remaining ? ` — ${res.data.remaining} left, click again` : ""}`)}>
              <RefreshCw className="h-4 w-4" /> {busy === "retry" ? "Retrying…" : "Retry all"}
            </Button>
          </div>
        </CardHeader>
        {overview.errors?.length > 0 && (
          <CardContent>
            <div className="overflow-x-auto rounded-md border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow><TableHead>When</TableHead><TableHead>Record</TableHead><TableHead>Problem</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {overview.errors.map((e: any) => (
                    <TableRow key={e.id}>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{new Date(e.created_at).toLocaleString()}</TableCell>
                      <TableCell className="text-sm whitespace-nowrap">{e.entity_type.replace("_", " ")} #{e.payload?.local_id ?? "—"}</TableCell>
                      <TableCell className="text-xs text-red-700 max-w-xl break-words">{e.message}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Account mapping */}
      <Card className="border border-border/60">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base">Account mapping</CardTitle>
              <CardDescription className="mt-1 max-w-2xl">
                Which QuickBooks account each ERP ledger account posts to when journal entries are sent.
                Auto-map matches by name, then by account type. {unmappedCount > 0 && <span className="text-amber-700">{unmappedCount} not mapped.</span>}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowAllAccounts((v) => !v)}>
                {showAllAccounts ? "Show only unmapped / auto" : "Show all accounts"}
              </Button>
              <Button variant="outline" className="gap-1.5" disabled={!connected || busy !== null}
                onClick={() => run("automap", autoMapQuickBooksAccounts, (res) =>
                  `Auto-mapped: ${res.data.mapped} mapped, ${res.data.unmapped} need a manual choice`)}>
                <Wand2 className="h-4 w-4" /> {busy === "automap" ? "Mapping…" : "Auto-map accounts"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {visibleMappings.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {leafMappings.length === 0 ? "Seed the chart of accounts first." : "Every account is mapped manually. Use “Show all accounts” to review."}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-md border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ERP account</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="min-w-[260px]">QuickBooks account</TableHead>
                    <TableHead>Mapping</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleMappings.map((m) => (
                    <TableRow key={m.account}>
                      <TableCell className="text-sm"><span className="font-mono text-xs mr-2">{m.code}</span>{m.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{m.type}</TableCell>
                      <TableCell>
                        <Select value={m.quickbooks_account_id || "__none__"} disabled={!connected || qbAccounts.length === 0}
                          onValueChange={(v) => saveMapping(m, v)}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Choose QuickBooks account" /></SelectTrigger>
                          <SelectContent className="z-[200] max-h-72">
                            <SelectItem value="__none__" className="text-xs">Not mapped</SelectItem>
                            {m.quickbooks_account_id && !qbAccounts.some((a) => a.id === m.quickbooks_account_id) && (
                              <SelectItem value={m.quickbooks_account_id} className="text-xs">{m.quickbooks_account_name || m.quickbooks_account_id}</SelectItem>
                            )}
                            {qbAccounts.map((a) => (
                              <SelectItem key={a.id} value={a.id} className="text-xs">{a.name} · {a.type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {!m.quickbooks_account_id ? (
                          <Badge variant="outline" className="border-amber-500/30 text-amber-700 bg-amber-500/5">Not mapped</Badge>
                        ) : m.auto_mapped ? (
                          <Badge variant="outline" className="text-muted-foreground">Auto</Badge>
                        ) : (
                          <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 bg-emerald-500/5">Manual</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Import */}
      <Card className="border border-border/60">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Download className="h-4 w-4 text-primary" /> Import from QuickBooks</CardTitle>
          <CardDescription className="mt-1">Bring records created in QuickBooks into the ERP.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Select value={importType} onValueChange={setImportType}>
            <SelectTrigger className="h-9 w-64 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent className="z-[200]">
              {IMPORT_OPTIONS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" className="gap-1.5" disabled={!connected || busy !== null || !!runningJob}
            onClick={() => startJob("import", () => syncQuickBooks(importType as any, true), "Import from QuickBooks")}>
            <Download className="h-4 w-4" /> {runningJob && runningJob.sync_type !== "push_all" ? "Importing…" : "Import"}
          </Button>
        </CardContent>
      </Card>

      {/* History */}
      <Card className="border border-border/60">
        <CardHeader>
          <CardTitle className="text-base">Sync history</CardTitle>
        </CardHeader>
        <CardContent>
          {overview.recent_sync_runs?.length ? (
            <div className="overflow-x-auto rounded-md border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Started</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead>
                    <TableHead className="text-right">Created</TableHead><TableHead className="text-right">Updated</TableHead>
                    <TableHead className="text-right">Seen</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overview.recent_sync_runs.map((r: any) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{new Date(r.started_at).toLocaleString()}</TableCell>
                      <TableCell className="text-sm">{String(r.sync_type).replace(/_/g, " ")}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={r.status === "success" ? "border-emerald-500/30 text-emerald-600" : r.status === "failed" ? "border-red-500/30 text-red-600" : ""}>
                          {r.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{r.records_created}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.records_updated}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.records_seen}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No syncs yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default QuickBooksTab;
