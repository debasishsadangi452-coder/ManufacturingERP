import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiError, getManufacturingSettings, updateManufacturingSettings } from "@/lib/trackB";

const OVERHEAD = [
  ["none", "No overhead"], ["per_unit", "Fixed amount per good unit"], ["percent_of_material", "% of raw material cost"],
  ["per_machine_hour", "Rate per machine hour"], ["per_labour_hour", "Rate per labour hour"],
];
const BUSINESS_MODELS = [
  ["mto", "Make to Order"], ["mts", "Make to Stock"], ["hybrid", "MTO + MTS"],
];

/** Manufacturing settings: the TB-19 formula parameters and Track B switches. Admin only. */
export default function ManufacturingSettingsPanel() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["mfg-settings"], queryFn: async () => (await getManufacturingSettings()).data });
  const [v, setV] = useState<any>(null);
  useEffect(() => { if (data) setV(data); }, [data]);
  const save = useMutation({
    mutationFn: () => updateManufacturingSettings({
      business_model: v.business_model, customer_order_approval_required: v.customer_order_approval_required,
      production_plan_approval_required: v.production_plan_approval_required,
      require_materials_available_for_conversion: v.require_materials_available_for_conversion,
      include_open_purchase_orders_in_mrp: v.include_open_purchase_orders_in_mrp,
      protect_safety_stock_in_mrp: v.protect_safety_stock_in_mrp,
      allow_partial_production_and_dispatch: v.allow_partial_production_and_dispatch,
      enforce_operation_sequence: v.enforce_operation_sequence, incoming_qc_required: v.incoming_qc_required,
      business_rules_confirmed: v.business_rules_confirmed, business_rules_notes: v.business_rules_notes,
      auto_invoice_on_dispatch: v.auto_invoice_on_dispatch, overhead_method: v.overhead_method,
      overhead_rate: v.overhead_rate, shift_start_time: v.shift_start_time,
      default_hours_per_shift: v.default_hours_per_shift, default_shifts_per_day: v.default_shifts_per_day,
      default_working_days_per_week: v.default_working_days_per_week, overload_threshold_percent: v.overload_threshold_percent,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["mfg-settings"] }); toast.success("Settings saved"); },
    onError: (e) => toast.error("Not saved", { description: apiError(e) }),
  });
  if (!v) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>;

  const toggle = (key: string, label: string, help: string) => (
    <div className="flex items-start justify-between gap-4 rounded-md border border-border p-3">
      <div><p className="text-sm font-medium">{label}</p><p className="text-xs text-muted-foreground">{help}</p></div>
      <Switch checked={!!v[key]} onCheckedChange={(c) => setV({ ...v, [key]: c })} />
    </div>
  );
  const num = (key: string, label: string, step = "1") => (
    <div><Label className="text-xs">{label}</Label>
      <Input type="number" step={step} value={v[key] ?? ""} onChange={(e) => setV({ ...v, [key]: e.target.value })} /></div>
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Workflow</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <div>
            <Label className="text-xs">Production business model</Label>
            <Select value={v.business_model} onValueChange={(m) => setV({ ...v, business_model: m })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{BUSINESS_MODELS.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {toggle("customer_order_approval_required", "Require customer-order approval", "New orders remain pending approval until Sales confirms them.")}
          {toggle("production_plan_approval_required", "Require production-plan approval", "A plan must be approved before any production order can be created.")}
          {toggle("require_materials_available_for_conversion", "Require materials before conversion", "Block plan conversion if the required materials are not available.")}
          {toggle("include_open_purchase_orders_in_mrp", "Count open purchase orders in MRP", "Approved and ordered purchase quantities reduce the net shortage.")}
          {toggle("protect_safety_stock_in_mrp", "Protect safety stock", "MRP includes the item's configured safety-stock target.")}
          {toggle("allow_partial_production_and_dispatch", "Allow partial production and dispatch", "When disabled, production conversion and dispatch must cover the remaining quantity.")}
          {toggle("enforce_operation_sequence", "Enforce operation sequence", "An operation cannot process more than the previous one completed, nor be completed before it.")}
          {toggle("incoming_qc_required", "Incoming material QC", "Received material is held until quality inspects it; only accepted quantity becomes usable stock.")}
          {toggle("auto_invoice_on_dispatch", "Invoice on dispatch", "Create the customer invoice automatically when a dispatch is confirmed.")}
          {toggle("business_rules_confirmed", "Client has confirmed manufacturing rules", "Record sign-off only after the client approves the configured costing, capacity, replenishment, quality, and exception rules.")}
          <div>
            <Label className="text-xs">Open decisions / signed-off rule notes</Label>
            <textarea
              className="min-h-24 w-full rounded-md border border-border bg-background p-2 text-sm"
              value={v.business_rules_notes || ""}
              onChange={(e) => setV({ ...v, business_rules_notes: e.target.value })}
              placeholder="Record confirmed formulas, trigger points, and exception rules; leave unresolved choices explicit."
            />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Costing (overhead)</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Overhead method</Label>
            <Select value={v.overhead_method} onValueChange={(m) => setV({ ...v, overhead_method: m })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{OVERHEAD.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {num("overhead_rate", "Overhead rate", "0.01")}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Capacity calendar defaults</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div><Label className="text-xs">Shift start</Label>
            <Input type="time" value={(v.shift_start_time || "08:00").slice(0, 5)} onChange={(e) => setV({ ...v, shift_start_time: e.target.value })} /></div>
          {num("default_hours_per_shift", "Hours per shift", "0.5")}
          {num("default_shifts_per_day", "Shifts per day")}
          {num("default_working_days_per_week", "Working days per week")}
          {num("overload_threshold_percent", "Overload threshold %")}
        </CardContent>
      </Card>
      <Button onClick={() => save.mutate()} disabled={save.isPending}>Save settings</Button>
      <p className="text-xs text-muted-foreground">Only an administrator can change these settings. Confirm safety-stock, purchase-order and partial-fulfilment policies with the client.</p>
    </div>
  );
}
