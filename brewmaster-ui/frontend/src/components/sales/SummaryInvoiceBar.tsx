import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { createSummaryInvoice, deleteSummaryInvoice, getSummaryInvoices } from "@/lib/erpExtras";
import { apiError } from "@/lib/trackB";

/** Combine any number of one buyer's invoices into a single summary invoice. */
export function SummaryInvoiceBar({ invoices, selected, onClear }: { invoices: any[]; selected: number[]; onClear: () => void }) {
  const qc = useQueryClient();
  const [viewing, setViewing] = useState<{ id: number; number: string } | null>(null);
  const { data: summaries = [] } = useQuery({ queryKey: ["summary-invoices"], queryFn: async () => (await getSummaryInvoices()).data });

  const chosen = invoices.filter((i) => selected.includes(i.id));
  const customers = new Set(chosen.map((i) => i.customer));
  const total = chosen.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const problem = chosen.length < 2 ? "Select at least two invoices" : customers.size > 1 ? "Pick invoices of one buyer" : null;

  const refresh = () => { qc.invalidateQueries({ queryKey: ["summary-invoices"] }); qc.invalidateQueries({ queryKey: ["invoices"] }); };
  const combine = useMutation({
    mutationFn: () => createSummaryInvoice(selected),
    onSuccess: (res) => {
      refresh(); onClear();
      toast.success(`${res.data.number} created`, { description: `Combines ${res.data.invoice_ids.length} invoices for ${res.data.customer_name}.` });
      setViewing({ id: res.data.id, number: res.data.number });
    },
    onError: (e) => toast.error("Could not combine invoices", { description: apiError(e) }),
  });
  const dissolve = useMutation({
    mutationFn: (id: number) => deleteSummaryInvoice(id),
    onSuccess: () => { refresh(); toast.success("Summary invoice removed; the invoices are unchanged."); },
    onError: (e) => toast.error("Could not remove", { description: apiError(e) }),
  });

  return (
    <div className="space-y-3 px-6 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5">
        <p className="text-xs text-muted-foreground">
          {chosen.length === 0
            ? "Tick invoices below to combine them into one summary invoice for a buyer."
            : `${chosen.length} selected · $${total.toLocaleString(undefined, { maximumFractionDigits: 2 })}${problem ? ` · ${problem}` : ""}`}
        </p>
        <div className="flex gap-2">
          {chosen.length > 0 && <Button size="sm" variant="ghost" className="h-8" onClick={onClear}>Clear</Button>}
          <Button size="sm" className="h-8" disabled={!!problem || combine.isPending} onClick={() => combine.mutate()}>
            {combine.isPending ? "Combining…" : "Create summary invoice"}
          </Button>
        </div>
      </div>

      {summaries.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {summaries.map((s: any) => (
            <span key={s.id} className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-3 pr-1 text-xs">
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => setViewing({ id: s.id, number: s.number })}>
                {s.number}
              </button>
              <span className="text-muted-foreground">{s.customer_name} · {s.invoice_ids.length} invoices</span>
              <button type="button" className="rounded-full px-2 py-0.5 text-muted-foreground hover:bg-muted hover:text-destructive"
                title="Remove this summary (invoices stay)" onClick={() => dissolve.mutate(s.id)}>×</button>
            </span>
          ))}
        </div>
      )}

      <Dialog open={!!viewing} onOpenChange={(o) => { if (!o) setViewing(null); }}>
        <DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle>{viewing?.number}</DialogTitle></DialogHeader>
          {viewing && <DocumentViewer type="summary_invoice" id={viewing.id} downloadName={viewing.number} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
