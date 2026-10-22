import { Progress } from "@/components/ui/progress";

const money = (n: any) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const PARTS: [string, string][] = [
  ["Raw material", "raw_material_cost"],
  ["Operations", "operation_cost"],
  ["Machine", "machine_cost"],
  ["Labour", "labour_cost"],
  ["Utilities & overhead", "overhead_cost"],
  ["Added costs", "extra_cost"],
];

/** Running cost of a work order: spent so far against the plan, updated while it runs. */
export function LiveCostTracker({ cost, running }: { cost: any; running: boolean }) {
  const planned = Number(cost.planned?.total_cost || 0);
  const actual = Number(cost.actual?.total_cost || 0);
  const usedPct = planned > 0 ? (actual / planned) * 100 : 0;
  const variance = Number(cost.variance || 0);
  const over = variance > 0.005;
  const perUnit = Number(cost.actual_unit_cost_per_good_unit || cost.actual?.unit_cost || 0);

  return (
    <div className="space-y-3 text-xs tabular-nums">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Cost so far" value={money(actual)} hint={running ? "live · refreshes every 10s" : undefined} />
        <Stat label="Planned cost" value={money(planned)} />
        <Stat label="Cost per unit" value={money(perUnit)} />
        <Stat
          label="vs plan for output so far"
          value={`${over ? "+" : ""}${money(variance)}`}
          tone={over ? "bad" : "good"}
          hint={cost.variance_percent ? `${over ? "+" : ""}${cost.variance_percent}%` : undefined}
        />
      </div>
      <div>
        <div className="mb-1 flex justify-between text-muted-foreground">
          <span>Budget used</span><span>{Math.round(usedPct)}% of planned cost</span>
        </div>
        <Progress value={Math.min(100, usedPct)} className="h-1.5" aria-label="Share of planned cost spent" />
      </div>
      <div className="rounded-md border border-border bg-muted/30 p-2">
        <p className="text-[11px] text-muted-foreground">Full product cost if completed as planned (raw material + operations + machine + labour + utilities &amp; overhead + added costs)</p>
        <p className="text-base font-semibold">{money(planned)} <span className="text-xs font-normal text-muted-foreground">· {money(cost.planned?.unit_cost)} per unit</span></p>
      </div>
      <table className="w-full">
        <thead className="text-muted-foreground">
          <tr><th className="py-1 text-left font-medium">Where it went</th><th className="py-1 text-right font-medium">Spent</th><th className="py-1 text-right font-medium">Planned</th></tr>
        </thead>
        <tbody>
          {PARTS.map(([label, key]) => (
            <tr key={key} className="border-t border-border">
              <td className="py-1">{label}</td>
              <td className="py-1 text-right">{money(cost.actual?.[key])}</td>
              <td className="py-1 text-right text-muted-foreground">{money(cost.planned?.[key])}</td>
            </tr>
          ))}
          <tr className="border-t border-border font-semibold">
            <td className="py-1">Total</td><td className="py-1 text-right">{money(actual)}</td><td className="py-1 text-right text-muted-foreground">{money(planned)}</td>
          </tr>
        </tbody>
      </table>
      {(cost.planned?.materials || []).length > 0 && (
        <table className="w-full">
          <thead className="text-muted-foreground">
            <tr><th className="py-1 text-left font-medium">Raw material</th><th className="py-1 text-right font-medium">Needed</th><th className="py-1 text-right font-medium">Unit cost</th><th className="py-1 text-right font-medium">Planned</th><th className="py-1 text-right font-medium">Used so far</th></tr>
          </thead>
          <tbody>
            {cost.planned.materials.map((m: any) => {
              const used = (cost.actual?.materials || []).find((a: any) => a.item_id === m.item_id);
              return (
                <tr key={m.item_id} className="border-t border-border">
                  <td className="py-1">{m.item}</td>
                  <td className="py-1 text-right">{Number(m.quantity).toLocaleString()}</td>
                  <td className="py-1 text-right">{money(m.unit_cost)}</td>
                  <td className="py-1 text-right">{money(m.amount)}</td>
                  <td className="py-1 text-right">{money(used?.amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "good" | "bad" }) {
  const cls = tone === "bad" ? "text-red-700 dark:text-red-300" : tone === "good" ? "text-emerald-700 dark:text-emerald-300" : "text-foreground";
  return (
    <div className="rounded-md border border-border p-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={`text-base font-semibold ${cls}`}>{value}</p>
      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
