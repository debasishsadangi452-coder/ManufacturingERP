import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

const segments = [
  { label: "Availability", value: 92, color: "hsl(172,100%,21%)" },
  { label: "Performance", value: 95, color: "hsl(214,89%,52%)" },
  { label: "Quality", value: 97, color: "hsl(142,71%,45%)" },
];

const oee = 84.7;

export function OeeBreakdown() {
  return (
    <div className="rounded-lg border border-border bg-white shadow-sm dark:bg-card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <p className="text-base font-semibold text-foreground">OEE Breakdown</p>
          <p className="text-sm text-muted-foreground mt-0.5">Overall equipment effectiveness</p>
        </div>
      </div>

      <div className="flex flex-col items-center p-5">
        <div className="relative h-44 w-44">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={segments}
                dataKey="value"
                nameKey="label"
                innerRadius={54}
                outerRadius={78}
                paddingAngle={3}
                startAngle={90}
                endAngle={-270}
                strokeWidth={0}
              >
                {segments.map((s) => (
                  <Cell key={s.label} fill={s.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-2xl font-bold tabular-nums text-foreground">{oee}%</span>
            <span className="text-xs text-muted-foreground">OEE</span>
          </div>
        </div>

        <div className="mt-5 w-full space-y-2.5">
          {segments.map((s) => (
            <div key={s.label} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                {s.label}
              </span>
              <span className="font-mono font-semibold tabular-nums text-foreground">{s.value}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
