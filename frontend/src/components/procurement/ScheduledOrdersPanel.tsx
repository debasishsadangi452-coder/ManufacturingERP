import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Pencil, Play, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  cancelScheduledOrder,
  createScheduledOrder,
  getItems,
  getScheduledOrders,
  getVendors,
  placeScheduledOrderNow,
  updateScheduledOrder,
} from "@/lib/api";

const BEST_PRICE = "best";

const STATUS_STYLE: Record<string, string> = {
  scheduled: "border-blue-500/30 text-blue-600 bg-blue-500/5",
  processing: "border-amber-500/30 text-amber-600 bg-amber-500/5",
  placed: "border-emerald-500/30 text-emerald-600 bg-emerald-500/5",
  failed: "border-red-500/30 text-red-600 bg-red-500/5",
  cancelled: "text-muted-foreground",
};

const REPEAT_LABEL: Record<string, string> = { none: "Once", weekly: "Every week", monthly: "Every month" };

type FormState = {
  id?: number;
  item: string;
  quantity: string;
  vendor: string;
  scheduled_date: string;
  repeat: string;
  notes: string;
};

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const emptyForm = (): FormState => ({
  item: "", quantity: "", vendor: BEST_PRICE, scheduled_date: todayISO(), repeat: "none", notes: "",
});

/**
 * Purchase orders that are placed automatically on a chosen date (optionally
 * repeating). Shared by AI Automation and Procurement. The backend places due
 * orders itself; this panel only creates, edits, cancels or places them early.
 */
export function ScheduledOrdersPanel() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState | null>(null);
  const [showFinished, setShowFinished] = useState(false);

  const schedulesQuery = useQuery({
    queryKey: ["scheduled-orders"],
    queryFn: async () => (await getScheduledOrders()).data,
    refetchInterval: 60_000,
    retry: (count, err: any) => err?.response?.status !== 403 && count < 2,
  });
  const { data: items = [] } = useQuery({ queryKey: ["items"], queryFn: async () => (await getItems()).data });
  const { data: vendors = [] } = useQuery({ queryKey: ["vendors"], queryFn: async () => (await getVendors()).data });
  const rawMaterials = items.filter((i: any) => i.category === "raw_material");

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["scheduled-orders"] });
    queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
  };
  const errorText = (e: any) => {
    const d = e?.response?.data || {};
    const first = d.error || d.detail || d.non_field_errors || d.item || d.vendor || d.quantity || d.scheduled_date;
    return [].concat(first || e.message).join(" ");
  };

  const saveMutation = useMutation({
    mutationFn: (f: FormState) => {
      const payload = {
        item: Number(f.item),
        quantity: Number(f.quantity),
        vendor: f.vendor === BEST_PRICE ? null : Number(f.vendor),
        scheduled_date: f.scheduled_date,
        repeat: f.repeat,
        notes: f.notes,
      };
      return f.id ? updateScheduledOrder(f.id, payload) : createScheduledOrder(payload);
    },
    onSuccess: (res: any) => {
      toast.success("Order scheduled", {
        description: `${res.data.quantity} ${res.data.item_unit} of ${res.data.item_name} will be ordered on ${res.data.scheduled_date}.`,
      });
      setForm(null);
      refresh();
    },
    onError: (e: any) => toast.error("Could not schedule order", { description: errorText(e) }),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => cancelScheduledOrder(id),
    onSuccess: () => { toast.success("Scheduled order cancelled"); refresh(); },
    onError: (e: any) => toast.error("Could not cancel", { description: errorText(e) }),
  });

  const placeNowMutation = useMutation({
    mutationFn: (id: number) => placeScheduledOrderNow(id),
    onSuccess: (res: any) => {
      if (res.data.status === "failed") toast.error("Order could not be placed", { description: res.data.last_message });
      else toast.success("Order placed", { description: res.data.last_message });
      refresh();
    },
    onError: (e: any) => toast.error("Could not place order", { description: errorText(e) }),
  });

  const submit = () => {
    if (!form) return;
    if (!form.item) return void toast.error("Choose an ingredient");
    if (!(Number(form.quantity) > 0)) return void toast.error("Enter a quantity greater than zero");
    if (!form.scheduled_date || form.scheduled_date < todayISO()) return void toast.error("Choose today or a future date");
    saveMutation.mutate(form);
  };

  if ((schedulesQuery.error as any)?.response?.status === 403) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground border border-dashed rounded-md">
        Scheduling purchase orders is available to Store and Admin users.
      </div>
    );
  }

  const schedules: any[] = schedulesQuery.data || [];
  const active = schedules.filter((s) => ["scheduled", "processing", "failed"].includes(s.status));
  const visible = showFinished ? schedules : active;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" /> Scheduled purchase orders
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl">
            Set an ingredient, quantity and date; the purchase order is placed automatically on that date at the
            vendor's price, following your approval limit. You can also ask AI Procurement, e.g. "order 500 kg sugar
            on the 1st of next month".
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" className="h-9 text-xs" onClick={() => setShowFinished((v) => !v)}>
            {showFinished ? "Hide finished" : "Show finished"}
          </Button>
          <Button size="sm" className="h-9 gap-1.5" onClick={() => setForm(emptyForm())}>
            <Plus className="h-4 w-4" /> Schedule order
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground border border-dashed rounded-md">
          {schedulesQuery.isLoading ? "Loading…" : "No scheduled orders. Use “Schedule order” to set one up."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border bg-white dark:bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order date</TableHead>
                <TableHead>Ingredient</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>Repeat</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last result</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((s) => {
                const editable = s.status === "scheduled" || s.status === "failed";
                return (
                  <TableRow key={s.id}>
                    <TableCell className="whitespace-nowrap font-medium">{s.scheduled_date}</TableCell>
                    <TableCell>{s.item_name}</TableCell>
                    <TableCell className="text-right tabular-nums whitespace-nowrap">
                      {s.quantity} <span className="text-muted-foreground text-xs">{s.item_unit}</span>
                    </TableCell>
                    <TableCell className="text-sm">{s.vendor_name || <span className="text-muted-foreground">Best price</span>}</TableCell>
                    <TableCell className="text-sm whitespace-nowrap">{REPEAT_LABEL[s.repeat] || s.repeat}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("capitalize", STATUS_STYLE[s.status])}>{s.status}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs">{s.last_message || "—"}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {editable && (
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" className="h-8 px-2" title="Edit"
                            onClick={() => setForm({
                              id: s.id, item: String(s.item), quantity: String(s.quantity),
                              vendor: s.vendor ? String(s.vendor) : BEST_PRICE,
                              scheduled_date: s.scheduled_date < todayISO() ? todayISO() : s.scheduled_date,
                              repeat: s.repeat, notes: s.notes || "",
                            })}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 px-2" title="Place this order now"
                            disabled={placeNowMutation.isPending} onClick={() => placeNowMutation.mutate(s.id)}>
                            <Play className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 px-2 text-destructive" title="Cancel schedule"
                            disabled={cancelMutation.isPending}
                            onClick={() => window.confirm(`Cancel the scheduled order for ${s.item_name}?`) && cancelMutation.mutate(s.id)}>
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={!!form} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Edit scheduled order" : "Schedule a purchase order"}</DialogTitle>
            <DialogDescription>
              It will be placed automatically on the chosen date. Leave the vendor on “Best price” to use the
              cheapest vendor quote on file that day.
            </DialogDescription>
          </DialogHeader>
          {form && (
            <form className="space-y-4 py-1" onSubmit={(e) => { e.preventDefault(); submit(); }}>
              <div className="space-y-1.5">
                <Label>Ingredient *</Label>
                <Select value={form.item} onValueChange={(v) => setForm({ ...form, item: v })}>
                  <SelectTrigger><SelectValue placeholder="Choose a raw material" /></SelectTrigger>
                  <SelectContent className="z-[200]">
                    {rawMaterials.map((i: any) => (
                      <SelectItem key={i.id} value={String(i.id)}>{i.name}{i.unit ? ` (${i.unit})` : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sched-qty">Quantity *</Label>
                  <Input id="sched-qty" type="number" min="0" step="any" value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sched-date">Order date *</Label>
                  <Input id="sched-date" type="date" min={todayISO()} value={form.scheduled_date}
                    onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Vendor</Label>
                  <Select value={form.vendor} onValueChange={(v) => setForm({ ...form, vendor: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="z-[200]">
                      <SelectItem value={BEST_PRICE}>Best price on the day</SelectItem>
                      {vendors.map((v: any) => (
                        <SelectItem key={v.id} value={String(v.id)}>{v.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Repeat</Label>
                  <Select value={form.repeat} onValueChange={(v) => setForm({ ...form, repeat: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="z-[200]">
                      <SelectItem value="none">Once</SelectItem>
                      <SelectItem value="weekly">Every week</SelectItem>
                      <SelectItem value="monthly">Every month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sched-notes">Notes</Label>
                <Input id="sched-notes" placeholder="Optional, copied onto the purchase order" value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? "Saving…" : form.id ? "Save changes" : "Schedule order"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
