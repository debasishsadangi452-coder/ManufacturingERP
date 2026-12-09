import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
  ComposedChart,
} from "recharts";

const chartData = [
  { time: "06:00", actual: 4500, target: 4000 },
  { time: "08:00", actual: 5200, target: 4800 },
  { time: "10:00", actual: 4800, target: 5000 },
  { time: "12:00", actual: 6100, target: 5500 },
  { time: "14:00", actual: 5900, target: 5800 },
  { time: "16:00", actual: 4200, target: 4500 },
  { time: "18:00", actual: 5500, target: 5200 },
];

export function ProductionChart() {
  return (
    <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm">
      <div className="flex items-center justify-between px-5 py-3 border-b border-border">
        <div>
          <p className="text-sm font-semibold text-foreground">Production Output</p>
          <p className="text-xs text-muted-foreground mt-0.5">Actual vs. target yield — today</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-primary" />
            <span className="text-xs text-muted-foreground">Actual</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-primary/20" />
            <span className="text-xs text-muted-foreground">Target</span>
          </div>
        </div>
      </div>
      <div className="p-5">
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(214,20%,93%)" />
              <XAxis
                dataKey="time"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'hsl(215,16%,55%)', fontSize: 11 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'hsl(215,16%,55%)', fontSize: 11 }}
                tickFormatter={(v) => `${(v/1000).toFixed(1)}k`}
              />
              <Tooltip
                cursor={{ fill: 'hsl(172,100%,21%,0.04)' }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-white border border-border rounded-md shadow-md p-3 text-xs">
                        <p className="font-semibold text-foreground mb-2">{payload[0].payload.time}</p>
                        {payload.map((entry: any, i: number) => (
                          <div key={i} className="flex items-center justify-between gap-6">
                            <span className="text-muted-foreground capitalize">{entry.name}</span>
                            <span className="font-semibold text-foreground tabular-nums">{entry.value.toLocaleString()} u</span>
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="actual" name="Actual" fill="hsl(172,100%,21%)" radius={[2, 2, 0, 0]} barSize={24} />
              <Bar dataKey="target" name="Target" fill="hsl(172,100%,21%,0.15)" radius={[2, 2, 0, 0]} barSize={24} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
