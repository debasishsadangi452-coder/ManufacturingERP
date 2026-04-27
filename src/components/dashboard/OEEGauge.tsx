import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface GaugeProps {
  label: string;
  value: number;
  color: string;
}

function Gauge({ label, value, color }: GaugeProps) {
  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative h-20 w-20">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="6"
          />
          <motion.circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-bold text-slate-900 font-mono">{value}%</span>
        </div>
      </div>
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</span>
    </div>
  );
}

export function OEEGauge() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: 0.5 }}
    >
      <div className="industrial-card p-6 h-full flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="data-label text-slate-400">Plant Efficiency</span>
          <h2 className="text-lg font-bold text-slate-900">OEE Metrics</h2>
        </div>

        <div className="flex flex-col items-center justify-center py-4">
          <div className="relative h-40 w-40">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="10"
              />
              <motion.circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#0f172a"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 40}
                initial={{ strokeDashoffset: 2 * Math.PI * 40 }}
                animate={{ strokeDashoffset: (2 * Math.PI * 40) * (1 - 0.847) }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold text-slate-900 font-mono tracking-tighter">84.7</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Total OEE</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100">
          <Gauge label="Avail" value={92} color="#2563eb" />
          <Gauge label="Perf" value={95} color="#0f172a" />
          <Gauge label="Qual" value={97} color="#059669" />
        </div>
      </div>
    </motion.div>
  );
}
