import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiError, getQaLots, releaseQuarantine, scrapLot } from "@/lib/trackB";

const STATUS_CLS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300",
  quarantine: "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/40 dark:text-orange-300",
  rejected: "bg-red-100 text-red-800 border-red-300 dark:bg-red-950/40 dark:text-red-300",
  rework: "bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-300",
};

/** TB-04 / TB-18: lots QA is holding — release quarantine, scrap rejects. */
export default function QaLotsPanel({ canAct }: { canAct: boolean }) {
  const qc = useQueryClient();
  const { data: lots = [], isLoading } = useQuery({ queryKey: ["qa-lots"], queryFn: async () => (await getQaLots()).data });
  const [releasing, setReleasing] = useState<any | null>(null);
  const [accepted, setAccepted] = useState("");
  const refresh = () => { qc.invalidateQueries({ queryKey: ["qa-lots"] }); qc.invalidateQueries({ queryKey: ["quality-checks"] }); };

  const release = useMutation({
    mutationFn: () => releaseQuarantine({
      lot: releasing.id, accepted_quantity: Number(accepted || 0),
      rejected_quantity: Number(releasing.remaining_quantity) - Number(accepted || 0),
    }),
    onSuccess: () => { toast.success("Quarantine decision recorded"); setReleasing(null); refresh(); },
    onError: (e) => toast.error("Not saved", { description: apiError(e) }),
  });
  const scrap = useMutation({
    mutationFn: (id: number) => scrapLot(id, "Scrapped by QA"),
    onSuccess: (res: any) => { toast.success(`Lot scrapped (cost ${res.data.cost_impact})`); refresh(); },
    onError: (e) => toast.error("Not scrapped", { description: apiError(e) }),
  });

  return (
    <Card>
      <CardContent className="p-0">
        {isLoading ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Loading…</p>
        ) : lots.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No lots are held by QA.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs text-muted-foreground">
              <tr><th className="p-2 text-left">Lot</th><th className="text-left">Item</th><th className="text-left">Source</th>
                <th className="text-right">Quantity</th><th className="pl-3 text-left">QA status</th><th /></tr>
            </thead>
            <tbody>
              {lots.map((l: any) => (
                <tr key={l.id} className="border-t border-border">
                  <td className="p-2 font-mono text-xs">{l.lot}</td>
                  <td>{l.item}</td>
                  <td className="text-xs text-muted-foreground">{l.production_order || (l.source === "received" ? "Incoming receipt" : l.source)}</td>
                  <td className="text-right tabular-nums">{l.remaining_quantity ?? l.quantity}</td>
                  <td className="pl-3"><Badge variant="outline" className={STATUS_CLS[l.qa_status] || ""}>{l.qa_status}</Badge></td>
                  <td className="space-x-1 pr-2 text-right">
                    {l.qa_status === "quarantine" && (
                      <Button size="sm" variant="outline" disabled={!canAct}
                        onClick={() => { setReleasing(l); setAccepted(String(l.remaining_quantity ?? 0)); }}>Re-inspect</Button>
                    )}
                    {["quarantine", "rejected"].includes(l.qa_status) && l.production_order && (
                      <Button size="sm" variant="ghost" className="text-red-600" disabled={!canAct || scrap.isPending}
                        onClick={() => scrap.mutate(l.id)}>Scrap</Button>
                    )}
                    {l.qa_status === "pending" && <span className="text-xs text-muted-foreground">Decide on the inspection</span>}
                    {l.qa_status === "rework" && <span className="text-xs text-muted-foreground">On a rework order</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
      <Dialog open={!!releasing} onOpenChange={(o) => !o && setReleasing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Re-inspect quarantined lot {releasing?.lot}</DialogTitle>
            <DialogDescription>Accepted units become usable stock; the rest are rejected.</DialogDescription>
          </DialogHeader>
          <Label className="text-xs">Accepted (of {releasing?.remaining_quantity})</Label>
          <Input type="number" min={0} max={releasing?.remaining_quantity} value={accepted} onChange={(e) => setAccepted(e.target.value)} />
          <DialogFooter>
            <Button disabled={release.isPending || Number(accepted) > Number(releasing?.remaining_quantity) || Number(accepted) < 0}
              onClick={() => release.mutate()}>Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
