import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiError, decideQualityCheck, openDocument, sendToRework } from "@/lib/trackB";

/** TB-04 QA decision: split the inspected quantity into accepted / rejected /
 * quarantined / rework. Only the accepted quantity becomes usable stock. */
export default function QaDecisionDialog({ check, onClose }: { check: any | null; onClose: () => void }) {
  const qc = useQueryClient();
  const inspected = Number(check?.inspected_quantity ?? 0);
  const incoming = check?.inspection_type === "incoming";
  const [v, setV] = useState<any>({});
  useEffect(() => {
    if (check) setV({ accepted_quantity: String(inspected), rejected_quantity: "", quarantined_quantity: "", rework_quantity: "", sample_quantity: "", result: "", remarks: "" });
  }, [check, inspected]);
  const total = ["accepted_quantity", "rejected_quantity", "quarantined_quantity", "rework_quantity"]
    .reduce((s, k) => s + Number(v[k] || 0), 0);
  const balanced = Math.abs(total - inspected) < 1e-6;

  const save = useMutation({
    mutationFn: async () => {
      const res = await decideQualityCheck(check.id, {
        accepted_quantity: Number(v.accepted_quantity || 0), rejected_quantity: Number(v.rejected_quantity || 0),
        quarantined_quantity: Number(v.quarantined_quantity || 0), rework_quantity: Number(v.rework_quantity || 0),
        sample_quantity: v.sample_quantity === "" ? undefined : Number(v.sample_quantity), result: v.result, remarks: v.remarks,
      });
      if (Number(v.rework_quantity || 0) > 0) await sendToRework(check.id);
      return res;
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["quality-checks"] });
      qc.invalidateQueries({ queryKey: ["wip"] });
      toast.success(`QA decision recorded: ${res.data.result_decision}`, {
        description: Number(v.rework_quantity || 0) > 0 ? "A rework production order was created." : undefined,
      });
      onClose();
    },
    onError: (e) => toast.error("Decision not saved", { description: apiError(e) }),
  });

  const fields: [string, string][] = [
    ["accepted_quantity", "Accepted (becomes stock)"], ["rejected_quantity", "Rejected"], ["quarantined_quantity", "Quarantine"],
  ];
  if (!incoming) fields.push(["rework_quantity", "Rework"]);

  return (
    <Dialog open={!!check} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>QA decision · {check?.order_number || check?.product_name}</DialogTitle>
          <DialogDescription>
            {incoming ? `Incoming material from ${check?.vendor_name || "supplier"}` : "Production output"} · inspected {inspected}
            {check?.lot_code ? ` · lot ${check.lot_code}` : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {fields.map(([k, l]) => (
            <div key={k}>
              <Label className="text-xs">{l}</Label>
              <Input type="number" min={0} value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
            </div>
          ))}
          <div><Label className="text-xs">Sample size</Label><Input type="number" min={0} value={v.sample_quantity ?? ""} onChange={(e) => setV({ ...v, sample_quantity: e.target.value })} /></div>
          <div><Label className="text-xs">Result / reading</Label><Input value={v.result ?? ""} onChange={(e) => setV({ ...v, result: e.target.value })} /></div>
        </div>
        <Textarea placeholder="Remarks" value={v.remarks ?? ""} onChange={(e) => setV({ ...v, remarks: e.target.value })} />
        <p className={`text-xs ${balanced ? "text-muted-foreground" : "text-red-600"}`}>
          Total {total} of {inspected} inspected{balanced ? "" : " — quantities must add up to the inspected quantity"}
        </p>
        <DialogFooter className="gap-2">
          {check?.status !== "pending" && (
            <Button variant="outline" onClick={() => openDocument("qa_inspection", check.id).catch((e) => toast.error(apiError(e)))}>Inspection record</Button>
          )}
          <Button disabled={!balanced || save.isPending || check?.status !== "pending"} onClick={() => save.mutate()}>Record decision</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
