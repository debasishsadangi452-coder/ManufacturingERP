import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils";

const chartData = [
  { time: "06:00", yield: 4500, target: 4000, efficiency: 92 },
  { time: "08:00", yield: 5200, target: 4800, efficiency: 95 },
  { time: "10:00", yield: 4800, target: 5000, efficiency: 88 },
  { time: "12:00", yield: 6100, target: 5500, efficiency: 98 },
  { time: "14:00", yield: 5900, target: 5800, efficiency: 94 },
  { time: "16:00", yield: 4200, target: 4500, efficiency: 85 },
  { time: "18:00", yield: 5500, target: 5200, efficiency: 92 },
];

export function ProductionChart() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: 0.2 }}
    >
      <div className="industrial-card p-6">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <span className="data-label text-slate-400">Yield Analysis</span>
              <h2 className="text-lg font-bold text-slate-900">Operational Output</h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-slate-900 rounded-sm" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Actual</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-slate-200 rounded-sm" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Target</span>
              </div>
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis 
                  dataKey="time" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white border border-slate-200 p-3 shadow-lg rounded-md min-w-[140px]">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">{payload[0].payload.time}</p>
                          <div className="space-y-1.5">
                            {payload.map((entry: any, index: number) => (
                              <div key={index} className="flex items-center justify-between gap-4">
                                <span className="text-xs font-medium text-slate-600">{entry.name}</span>
                                <span className="text-xs font-bold text-slate-900">{entry.value.toLocaleString()}</span>
                              </div>
                            ))}
                            <div className="pt-1.5 mt-1.5 border-t border-slate-100 flex items-center justify-between">
                              <span className="text-xs font-medium text-slate-600">Efficiency</span>
                              <span className="text-xs font-bold text-blue-600">{payload[0].payload.efficiency}%</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar 
                  dataKey="yield" 
                  name="Actual" 
                  fill="#0f172a" 
                  radius={[2, 2, 0, 0]} 
                  barSize={32}
                />
                <Bar 
                  dataKey="target" 
                  name="Target" 
                  fill="#e2e8f0" 
                  radius={[2, 2, 0, 0]} 
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
