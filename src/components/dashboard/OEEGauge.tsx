interface GaugeProps {
  label: string;
  value: number;
  color: string;
}

function MiniGauge({ label, value, color }: GaugeProps) {
  const r = 28;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative h-16 w-16">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 70 70">
          <circle cx="35" cy="35" r={r} fill="none" stroke="hsl(214,20%,93%)" strokeWidth="5" />
          <circle
            cx="35" cy="35" r={r} fill="none"
            stroke={color} strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1s ease-out' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-semibold text-foreground tabular-nums">{value}%</span>
        </div>
      </div>
      <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
    </div>
  );
}

export function OEEGauge() {
  const oee = 84.7;
  const r = 52;
  const circ = 2 * Math.PI * r;
  const offset = circ - (oee / 100) * circ;

  return (
    <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm">
      <div className="px-5 py-3 border-b border-border">
        <p className="text-sm font-semibold text-foreground">OEE</p>
        <p className="text-xs text-muted-foreground mt-0.5">Overall equipment effectiveness</p>
      </div>

      <div className="p-5 flex flex-col items-center gap-5">
        {/* Main gauge */}
        <div className="relative h-32 w-32">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 130 130">
            <circle cx="65" cy="65" r={r} fill="none" stroke="hsl(214,20%,93%)" strokeWidth="8" />
            <circle
              cx="65" cy="65" r={r} fill="none"
              stroke="hsl(172,100%,21%)" strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 1.2s ease-out' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-semibold text-foreground tabular-nums">{oee}</span>
            <span className="text-[10px] text-muted-foreground">OEE %</span>
          </div>
        </div>

        {/* Sub-metrics */}
        <div className="grid grid-cols-3 gap-4 w-full pt-3 border-t border-border">
          <MiniGauge label="Availability" value={92} color="hsl(172,100%,21%)" />
          <MiniGauge label="Performance" value={95} color="hsl(214,89%,52%)" />
          <MiniGauge label="Quality" value={97} color="hsl(142,71%,45%)" />
        </div>
      </div>
    </div>
  );
}
