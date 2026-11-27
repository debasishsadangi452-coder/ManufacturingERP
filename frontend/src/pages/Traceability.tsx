import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  GitBranch, Boxes, Package, ArrowDownToLine, ArrowUpFromLine, Truck, Factory,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { getLots, traceLotBack, traceLotForward } from "@/lib/api";
import { MainLayout } from "@/components/layout/MainLayout";

// Lot source → chip. Raw lots trace forward (recall reach); finished lots trace
// back (ingredient genealogy).
const SOURCE_META: Record<string, { label: string; cls: string; Icon: any }> = {
  received: { label: "Raw", cls: "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border-blue-300", Icon: Boxes },
  produced: { label: "Finished", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300", Icon: Package },
  legacy: { label: "Legacy", cls: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300", Icon: Boxes },
};

type Filter = "all" | "received" | "produced";

export default function Traceability() {
  const [filter, setFilter] = useState<Filter>("all");
  const [activeLot, setActiveLot] = useState<any | null>(null);

  const { data: lots = [], isLoading } = useQuery({
    queryKey: ["lots"],
    queryFn: async () => (await getLots()).data,
  });

  // For finished lots trace back to ingredients; for raw lots trace forward to
  // where they ended up. The drawer picks the right direction from the source.
  const isFinished = activeLot?.source === "produced";
  const { data: trace, isLoading: traceLoading } = useQuery({
    queryKey: ["lot-trace", activeLot?.id, activeLot?.source],
    queryFn: async () => {
      const res = isFinished
        ? await traceLotBack(activeLot.id)
        : await traceLotForward(activeLot.id);
      return res.data;
    },
    enabled: !!activeLot,
  });

  const filtered = lots.filter((l: any) => filter === "all" || l.source === filter);

  return (
    <MainLayout title="Lot Traceability" subtitle="From supplier receipt to customer shipment">
      <div className="mx-auto w-full max-w-5xl space-y-6 p-6">
        <div>
          <p className="text-sm text-muted-foreground mt-1">
            Every received and produced lot, with full genealogy. Open a finished lot
            to see the ingredients that went into it, or a raw lot to see every
            shipment it reached — the record you need for an SQF recall.
          </p>
        </div>

        <div className="flex gap-2">
          {(["all", "received", "produced"] as Filter[]).map((f) => (
            <Button
              key={f}
              size="sm"
              variant={filter === f ? "default" : "outline"}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All lots" : f === "received" ? "Raw" : "Finished"}
            </Button>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lots ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>
            ) : filtered.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground space-y-2">
                <GitBranch className="h-8 w-8 mx-auto opacity-40" />
                <p className="text-sm">No lots yet.</p>
                <p className="text-xs">Lots are created when you receive materials or complete production.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((lot: any) => {
                  const meta = SOURCE_META[lot.source] || SOURCE_META.legacy;
                  return (
                    <button
                      key={lot.id}
                      type="button"
                      onClick={() => setActiveLot(lot)}
                      className="w-full flex items-center gap-3 border border-border rounded-lg p-3 text-left hover:bg-muted/30 transition"
                    >
                      <meta.Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm font-mono truncate">{lot.batch_number}</p>
                        <p className="text-xs text-muted-foreground truncate">{lot.item_name}</p>
                      </div>
                      <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                        {lot.remaining_quantity ?? lot.quantity} / {lot.quantity}
                      </span>
                      <Badge variant="outline" className={`gap-1 shrink-0 ${meta.cls}`}>
                        <meta.Icon className="h-3 w-3" />
                        {meta.label}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Genealogy drawer */}
        <Sheet open={!!activeLot} onOpenChange={(o) => !o && setActiveLot(null)}>
          <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="font-mono">{activeLot?.batch_number}</SheetTitle>
              <SheetDescription>
                {activeLot?.item} · {isFinished ? "Ingredient genealogy (trace back)" : "Downstream reach (trace forward)"}
              </SheetDescription>
            </SheetHeader>

            {traceLoading ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Tracing…</p>
            ) : isFinished ? (
              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <ArrowDownToLine className="h-4 w-4 text-blue-500" />
                  Raw lots consumed
                </div>
                {(trace?.consumed_raw_lots || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No linked raw lots (produced from legacy stock without lot tracking).
                  </p>
                ) : (
                  <div className="space-y-2">
                    {trace.consumed_raw_lots.map((r: any, i: number) => (
                      <div key={i} className="border border-border rounded-lg p-3">
                        <p className="font-mono text-sm">{r.lot_code}</p>
                        <p className="text-xs text-muted-foreground">{r.item}</p>
                        <div className="flex justify-between text-xs mt-1">
                          <span>Consumed: <span className="tabular-nums">{r.quantity_consumed}</span></span>
                          {r.goods_receipt_id && <span className="text-muted-foreground">GRN #{r.goods_receipt_id}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {trace?.production_order && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2">
                    <Factory className="h-3.5 w-3.5" /> Produced on order #{trace.production_order}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <ArrowUpFromLine className="h-4 w-4 text-emerald-500" />
                  Finished lots &amp; shipments
                </div>
                {(trace?.downstream || []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    This lot hasn't been consumed into any finished production yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {trace.downstream.map((d: any, i: number) => (
                      <div key={i} className="border border-border rounded-lg p-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-emerald-500 shrink-0" />
                          <span className="font-mono text-sm">{d.finished_lot}</span>
                          <span className="text-xs text-muted-foreground">· {d.item}</span>
                        </div>
                        {d.shipments.length === 0 ? (
                          <p className="text-xs text-muted-foreground pl-6">Not yet shipped.</p>
                        ) : (
                          d.shipments.map((s: any, j: number) => (
                            <div key={j} className="flex items-center gap-2 pl-6 text-xs">
                              <Truck className="h-3.5 w-3.5 text-muted-foreground" />
                              <span>{s.customer}</span>
                              <span className="text-muted-foreground tabular-nums">
                                · {s.quantity} · {s.replacement ? `warranty replacement ${s.replacement}` : `shipment #${s.shipment_id}`}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </MainLayout>
  );
}
