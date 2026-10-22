import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { openDocument } from "@/lib/trackB";
import { toast } from "sonner";

export type HandoffKind = "production" | "delivery";

const COPY: Record<HandoffKind, { title: string; full: [string, string]; partial: [string, string] }> = {
  production: {
    title: "Send to production",
    full: ["Full order", "Send the whole order quantity to production as one plan."],
    partial: ["Partial", "Choose how much to produce now, or split it into several production runs."],
  },
  delivery: {
    title: "Send to delivery",
    full: ["Full order", "Deliver everything that is ordered in one go."],
    partial: ["Partial", "Deliver only part of the order from stock now. The rest stays on the order until it is delivered."],
  },
};

/** Asks whether to hand an order over in full or in part, before doing either.
 *  The delivery version also lists the order's dispatch notes — the only place they are opened from. */
export function OrderHandoffDialog({ order, kind, busy, onClose, onFull, onPartial }: {
  order: any; kind: HandoffKind; busy?: boolean;
  onClose: () => void; onFull: () => void; onPartial: () => void;
}) {
  const [mode, setMode] = useState<"full" | "partial">("full");
  const copy = COPY[kind];
  const notes: any[] = kind === "delivery" ? (order.dispatches || []).filter((d: any) => d.status !== "cancelled") : [];

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{copy.title} · SO-{order.id}</DialogTitle>
          <DialogDescription>{order.customer_name}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-2" role="radiogroup" aria-label={copy.title}>
          {(["full", "partial"] as const).map((value) => {
            const [label, hint] = copy[value];
            return (
              <button key={value} type="button" role="radio" aria-checked={mode === value} onClick={() => setMode(value)}
                className={`rounded-lg border p-3 text-left text-sm transition-colors ${mode === value ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}>
                <p className="font-medium text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground">{hint}</p>
              </button>
            );
          })}
        </div>

        {kind === "delivery" && (
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">Dispatch notes ({notes.length})</p>
            {notes.length === 0 ? <p className="text-xs text-muted-foreground">None yet — a dispatch note is issued with each partial delivery.</p> : (
              <ul className="space-y-1 text-xs">
                {notes.map((d: any) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 rounded border border-border px-2 py-1">
                    <span>{d.dispatch_number} <span className="text-muted-foreground capitalize">· {d.status}</span></span>
                    <button type="button" className="text-primary hover:underline"
                      onClick={() => openDocument("dispatch_note", d.id).catch(() => toast.error("Could not open document"))}>Open</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={busy} onClick={() => (mode === "full" ? onFull() : onPartial())}>
            {mode === "full" ? (kind === "production" ? "Send full order" : "Deliver full order") : "Continue"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
