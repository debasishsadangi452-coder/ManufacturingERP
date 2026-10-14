import { useQuery } from "@tanstack/react-query";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getCostTrend } from "@/lib/erpExtras";

const money = (n: number) => `$${Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const monthLabel = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleString(undefined, { month: "short" });

/** Invoiced sales against production cost, month by month. */
export function SalesCostChart() {
  const { data = [], isLoading } = useQuery({ queryKey: ["cost-trend"], queryFn: async () => (await getCostTrend(6)).data });
  const sales = data.reduce((s, r) => s + r.sales, 0);
  const cost = data.reduce((s, r) => s + r.production_cost, 0);

  return (
    <div className="rounded-md border border-border bg-white shadow-sm dark:bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Sales vs Production Cost</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Invoiced sales and the cost of what was produced, last 6 months
            {sales > 0 && ` · production cost is ${Math.round((cost / sales) * 100)}% of sales`}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />Sales</span>
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-amber-500" />Production cost</span>
        </div>
      </div>
      <div className="p-5">
        <div className="h-56 w-full">
          {isLoading ? (
            <p className="pt-20 text-center text-sm text-muted-foreground">Loading…</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(214,20%,93%)" />
                <XAxis dataKey="month" tickFormatter={monthLabel} axisLine={false} tickLine={false} tick={{ fill: "hsl(215,16%,55%)", fontSize: 11 }} dy={8} />
                <YAxis axisLine={false} tickLine={false} width={56} tick={{ fill: "hsl(215,16%,55%)", fontSize: 11 }}
                  tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))} />
                <Tooltip
                  cursor={{ fill: "hsl(172,100%,21%,0.04)" }}
                  content={({ active, payload }) => active && payload?.length ? (
                    <div className="rounded-md border border-border bg-white p-3 text-xs shadow-md dark:bg-card">
                      <p className="mb-2 font-semibold text-foreground">{monthLabel(payload[0].payload.month)} {payload[0].payload.month.slice(0, 4)}</p>
                      {payload.map((e: any) => (
                        <div key={e.dataKey} className="flex justify-between gap-6">
                          <span className="text-muted-foreground">{e.name}</span>
                          <span className="font-semibold tabular-nums text-foreground">{money(e.value)}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                />
                <Bar dataKey="sales" name="Sales" fill="hsl(172,100%,21%)" radius={[2, 2, 0, 0]} barSize={28} />
                <Line dataKey="production_cost" name="Production cost" type="monotone" stroke="hsl(38,92%,50%)" strokeWidth={2} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
