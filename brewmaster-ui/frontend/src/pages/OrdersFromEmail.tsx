import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mail, CheckCircle2, AlertCircle, ChevronDown, ChevronRight, Send, Trash2, Inbox } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
// Single and bulk delete both go through bulk_delete, so one id list covers
// every case and the "confirmed emails are protected" report is consistent.
import { getInboundOrders, confirmInboundOrder, bulkDeleteInboundOrders } from "@/lib/api";

// Status → chip styling. Draft/parsed = amber (review), needs_attention = red,
// confirmed = green. Mirrors the "Orders from Email" mockup in the gap report.
const STATUS_META: Record<string, { label: string; cls: string; Icon: any }> = {
  parsed: { label: "Draft — review", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300", Icon: AlertCircle },
  received: { label: "Received", cls: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300", Icon: Mail },
  needs_attention: { label: "Needs attention", cls: "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300 border-red-300", Icon: AlertCircle },
  confirmed: { label: "Confirmed", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300", Icon: CheckCircle2 },
  failed: { label: "Failed", cls: "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300 border-red-300", Icon: AlertCircle },
};

function confidencePct(c: number | null) {
  return c == null ? "—" : `${Math.round(c * 100)}%`;
}

export default function OrdersFromEmail() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState<number | null>(null);
  const [tab, setTab] = useState<"inbox" | "sent">("inbox");
  const [selected, setSelected] = useState<number[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<null | number | "selected" | "all">(null);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["inbound-orders"],
    queryFn: async () => (await getInboundOrders()).data,
  });

  const confirmMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await confirmInboundOrder(id, {
        force: true,
        override: true,
        manual_review: true,
      });
      return response;
    },
    onSuccess: () => {
      // Confirming moves the email out of the Inbox and into Sent, so point the
      // user at where it went rather than leaving them looking at an empty row.
      toast.success("Sent to Sales Orders", {
        description: "Moved to the Sent tab; it will now sync to QuickBooks and production.",
      });
      setTab("sent");
      queryClient.invalidateQueries({ queryKey: ["inbound-orders"] });
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Could not send this order."),
  });

  const deleteMutation = useMutation({
    mutationFn: (payload: { ids?: number[]; all_unconfirmed?: boolean }) =>
      bulkDeleteInboundOrders(payload),
    onSuccess: (res: any) => {
      const { deleted = 0, protected_confirmed = [] } = res.data ?? {};
      queryClient.invalidateQueries({ queryKey: ["inbound-orders"] });
      setSelected([]);
      setConfirmDelete(null);
      toast.success(`${deleted} email${deleted === 1 ? "" : "s"} deleted`, {
        description: protected_confirmed.length
          ? `${protected_confirmed.length} sent order${protected_confirmed.length === 1 ? "" : "s"} kept — those are the order's audit record.`
          : undefined,
      });
    },
    onError: (e: any) =>
      toast.error("Could not delete", {
        description: e?.response?.data?.error || "Unknown error",
      }),
  });

  // A confirmed email became a real sales order, so it belongs in Sent.
  // Everything still awaiting a decision stays in the Inbox.
  const inboxOrders = useMemo(
    () => orders.filter((o: any) => o.status !== "confirmed"),
    [orders]
  );
  const sentOrders = useMemo(
    () => orders.filter((o: any) => o.status === "confirmed"),
    [orders]
  );
  const visibleOrders = tab === "inbox" ? inboxOrders : sentOrders;

  const selectedDeletable = selected.filter((id) =>
    inboxOrders.some((o: any) => o.id === id)
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <Mail className="h-6 w-6 text-primary" /> Orders from Email
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Purchase orders emailed to your inbox, read and pre-filled automatically.
          Review each draft and confirm — nothing reaches production or QuickBooks until you do.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex rounded border border-border overflow-hidden">
              {([
                { id: "inbox", label: "Inbox", icon: Inbox, count: inboxOrders.length },
                { id: "sent", label: "Sent Orders", icon: Send, count: sentOrders.length },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  onClick={() => { setTab(t.id); setExpanded(null); }}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors",
                    tab === t.id
                      ? "bg-primary text-white"
                      : "bg-white dark:bg-card text-muted-foreground hover:bg-muted"
                  )}
                >
                  <t.icon className="h-3.5 w-3.5" />
                  {t.label}
                  {t.count > 0 && (
                    <span className={cn(
                      "text-[10px] font-semibold rounded px-1",
                      tab === t.id ? "bg-white/20" : "bg-muted"
                    )}>{t.count}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Only Inbox mail is deletable — Sent entries are the audit record. */}
            {tab === "inbox" && inboxOrders.length > 0 && (
              <div className="flex items-center gap-2">
                {selectedDeletable.length > 0 ? (
                  <>
                    <button onClick={() => setSelected([])}
                      className="text-xs text-muted-foreground hover:text-primary underline">
                      Clear selection
                    </button>
                    <Button size="sm" variant="outline"
                      className="h-7 px-2 text-xs border-red-200 text-red-600 hover:bg-red-50"
                      disabled={deleteMutation.isPending}
                      onClick={() => setConfirmDelete("selected")}>
                      <Trash2 className="h-3 w-3 mr-1" />
                      Delete Selected ({selectedDeletable.length})
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="outline"
                    className="h-7 px-2 text-xs border-red-200 text-red-600 hover:bg-red-50"
                    disabled={deleteMutation.isPending}
                    onClick={() => setConfirmDelete("all")}>
                    <Trash2 className="h-3 w-3 mr-1" />
                    Clear Inbox ({inboxOrders.length})
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>
          ) : visibleOrders.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground space-y-2">
              <Mail className="h-8 w-8 mx-auto opacity-40" />
              <p className="text-sm">
                {tab === "sent" ? "No orders sent yet." : "No order emails yet."}
              </p>
              <p className="text-xs">
                {tab === "sent"
                  ? "Confirmed emails move here once they become sales orders."
                  : "Forward a PO to your order inbox and it'll appear here as a draft."}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {visibleOrders.map((o: any) => {
                const meta = STATUS_META[o.status] || STATUS_META.received;
                const isOpen = expanded === o.id;
                const canConfirm = o.status === "parsed" && o.sales_order;
                return (
                  <div key={o.id} className="border border-border rounded-lg">
                    <div className="flex items-center gap-1 pr-2">
                      {/* Selection and delete sit outside the expand button so
                          clicking them doesn't toggle the row open. */}
                      {tab === "inbox" && (
                        <input
                          type="checkbox"
                          aria-label={`Select email from ${o.sender}`}
                          className="ml-3 h-3.5 w-3.5 cursor-pointer accent-primary shrink-0"
                          checked={selected.includes(o.id)}
                          onChange={() =>
                            setSelected((prev) =>
                              prev.includes(o.id) ? prev.filter((x) => x !== o.id) : [...prev, o.id]
                            )
                          }
                        />
                      )}
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : o.id)}
                      className="w-full flex items-center gap-3 p-3 text-left hover:bg-muted/30 transition rounded-lg"
                    >
                      {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                      <Mail className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">
                          {o.customer_name || "Unknown customer"}
                          <span className="text-muted-foreground font-normal"> · {o.total_cases} cases</span>
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{o.sender}</p>
                      </div>
                      <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                        {confidencePct(o.confidence)}
                      </span>
                      <Badge variant="outline" className={`gap-1 shrink-0 ${meta.cls}`}>
                        <meta.Icon className="h-3 w-3" />
                        {meta.label}
                      </Badge>
                    </button>
                      {tab === "inbox" && (
                        <Button variant="ghost" size="icon"
                          className="h-7 w-7 shrink-0 text-muted-foreground hover:text-red-600"
                          title="Delete this email"
                          disabled={deleteMutation.isPending}
                          onClick={() => setConfirmDelete(o.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>

                    {isOpen && (
                      <div className="border-t border-border px-4 py-3 space-y-3 text-sm">
                        <div className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                          <span>From: {o.sender}</span>
                          <span>Received: {new Date(o.received_at).toLocaleString()}</span>
                          {o.subject && <span className="sm:col-span-2">Subject: {o.subject}</span>}
                        </div>

                        <div>
                          <p className="text-xs font-medium mb-1 text-muted-foreground">Line items (AI-extracted)</p>
                          <div className="space-y-1">
                            {(o.order_lines || []).map((li: any, i: number) => (
                              <div key={i} className="flex justify-between bg-muted/40 rounded px-2 py-1 text-xs">
                                <span>{li.product}</span>
                                <span className="tabular-nums">{li.cases} cases</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {o.error_message && (
                          <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded p-2 text-xs text-red-700 dark:text-red-300">
                            {o.error_message}
                          </div>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-1">
                          {canConfirm ? (
                            <Button
                              size="sm"
                              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                              disabled={confirmMutation.isPending}
                              onClick={() => confirmMutation.mutate(o.id)}
                            >
                              <Send className="h-3.5 w-3.5" />
                              {confirmMutation.isPending ? "Sending…" : "Send to Sales Order"}
                            </Button>
                          ) : o.status === "confirmed" || o.status === "sent" ? (
                            <button
                              type="button"
                              onClick={() => navigate("/sales")}
                              className="text-xs text-emerald-600 flex items-center gap-1 hover:underline"
                            >
                              <CheckCircle2 className="h-4 w-4" /> Sent → SO-{o.sales_order}
                            </button>
                          ) : (
                            <div className="flex flex-col items-start gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 px-3 text-xs"
                                disabled={confirmMutation.isPending}
                                onClick={() => confirmMutation.mutate(o.id)}
                              >
                                <Send className="h-3.5 w-3.5 mr-2" />
                                {confirmMutation.isPending ? "Sending…" : "Send to Sales Order"}
                              </Button>
                              <span className="text-[11px] text-muted-foreground">
                                {o.status === "needs_review" || o.status === "parsed" ? "Manual review suggested; you can still send after filling the required details." : "You can also send this order after filling the required details manually."}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deletion is irreversible, so it is always confirmed first. */}
      {confirmDelete !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm bg-white dark:bg-card border border-border rounded-md shadow-xl p-5">
            <h3 className="text-base font-semibold">
              {confirmDelete === "all"
                ? `Clear all ${inboxOrders.length} inbox emails?`
                : confirmDelete === "selected"
                  ? `Delete ${selectedDeletable.length} email${selectedDeletable.length === 1 ? "" : "s"}?`
                  : "Delete this email?"}
            </h3>
            <p className="text-xs text-muted-foreground mt-2">
              This cannot be undone. Orders already sent to Sales are kept — they are
              the audit record of what reached production.
            </p>
            <div className="flex gap-2 mt-5">
              <Button variant="outline" className="flex-1 h-9 text-sm"
                onClick={() => setConfirmDelete(null)}>
                Cancel
              </Button>
              <Button className="flex-1 h-9 text-sm bg-red-600 hover:bg-red-700 text-white"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  if (confirmDelete === "all") {
                    deleteMutation.mutate({ all_unconfirmed: true });
                  } else if (confirmDelete === "selected") {
                    deleteMutation.mutate({ ids: selectedDeletable });
                  } else {
                    deleteMutation.mutate({ ids: [confirmDelete as number] });
                  }
                }}>
                {deleteMutation.isPending ? "Deleting…" : "Delete"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
