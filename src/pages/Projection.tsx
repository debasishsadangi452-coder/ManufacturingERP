import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { 
  Activity, 
  BarChart3, 
  ClipboardCheck, 
  Factory, 
  Loader2, 
  Wrench,
  TrendingUp,
  Target,
  Zap,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  Search,
  Filter,
} from "lucide-react";

import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getProjectionDashboard } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function Projection() {
  const { data, isLoading } = useQuery({
    queryKey: ["projection-dashboard"],
    queryFn: async () => (await getProjectionDashboard()).data,
  });

  return (
    <MainLayout
      title="Strategic Projection"
      subtitle="AI-driven operational forecasting & predictive manufacturing telemetry"
    >
      <div className="space-y-8 pb-20">
        
        {/* Intelligence Banner */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden p-8 rounded-3xl bg-slate-900 border border-blue-900/30 shadow-2xl shadow-blue-900/20"
        >
           <div className="absolute top-0 right-0 p-12 opacity-10 pointer-events-none">
              <Sparkles className="h-64 w-64 text-blue-500" />
           </div>
           <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                 <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                       <Target className="h-5 w-5" />
                    </div>
                    <h2 className="text-2xl font-black tracking-tight text-white uppercase">Operational Forensics</h2>
                 </div>
                 <p className="max-w-xl text-slate-400 text-sm font-bold leading-relaxed">
                    Analyzing historical batch telemetry and asset performance to generate high-fidelity manufacturing projections for the next 30 days.
                 </p>
              </div>
              <div className="flex items-center gap-4">
                 <div className="px-4 py-3 rounded-2xl bg-blue-600/10 border border-blue-500/20 text-center">
                    <p className="text-[10px] font-black uppercase text-blue-400 tracking-widest mb-1">Confidence Score</p>
                    <p className="text-xl font-black text-white">98.4%</p>
                 </div>
                 <Button variant="premium" className="h-14 px-8 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em]">
                    Recalibrate AI
                 </Button>
              </div>
           </div>
        </motion.div>

        {/* Tactical Metrics */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Projected Throughput", value: data?.summary?.manufacturing_total ?? 0, icon: Factory, trend: "+14.2%", trendUp: true },
            { label: "Predictive Risk Index", value: data?.summary?.avg_maintenance_risk ?? 0, icon: ShieldCheck, trend: "-2.1%", trendUp: false, inverse: true },
            { label: "Expected Compliance", value: `${data?.summary?.avg_quality_pass_rate ?? 0}%`, icon: ClipboardCheck, trend: "Stable", trendColor: "text-blue-500" },
            { label: "Energy Utilization", value: "84.2 kW", icon: Zap, trend: "-5.4%", trendUp: false, inverse: true },
          ].map((stat, index) => (
            <motion.div 
              key={stat.label} 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="relative group overflow-hidden hover:border-blue-500/50 transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{stat.label}</p>
                      <h3 className="text-3xl font-black tracking-tighter text-slate-900 dark:text-white">{stat.value}</h3>
                      {stat.trend && (
                        <p className={cn("text-[10px] font-bold uppercase", 
                          stat.trendColor || (stat.trendUp ? (stat.inverse ? "text-rose-500" : "text-emerald-500") : (stat.inverse ? "text-emerald-500" : "text-rose-500"))
                        )}>
                          {stat.trend} <span className="text-slate-400">vs prev</span>
                        </p>
                      )}
                    </div>
                    <div className="h-12 w-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                      <stat.icon className="h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {isLoading ? (
          <div className="flex min-h-[400px] items-center justify-center">
             <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
                <p className="text-xs font-black uppercase tracking-[0.3em] text-slate-400 animate-pulse">Analyzing Data Feed...</p>
             </div>
          </div>
        ) : (
          <div className="grid gap-8">
            
            {/* Main Production Forecast */}
            <Card variant="glass" className="overflow-hidden border-none shadow-none">
              <CardHeader className="p-8 pb-0">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-xl font-black uppercase tracking-tight flex items-center gap-3 text-slate-900 dark:text-white">
                       <TrendingUp className="h-6 w-6 text-blue-600" />
                       Manufacturing Output Forecast
                    </CardTitle>
                    <CardDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Predictive SKU volume analysis for next operational cycle</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                     <Button variant="ghost" size="sm" className="h-9 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-blue-600">30 Days</Button>
                     <Button variant="ghost" size="sm" className="h-9 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-blue-600">90 Days</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-8">
                <div className="h-[400px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data?.manufacturing_forecast || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="cola200" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="cola500" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="cola1l" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.1)" />
                      <XAxis 
                        dataKey="date" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }}
                      />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '12px', fontSize: '10px', color: '#fff' }}
                        itemStyle={{ fontWeight: 800, textTransform: 'uppercase' }}
                      />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', paddingTop: '20px' }} />
                      <Area type="monotone" dataKey="Cola 200" stroke="#2563eb" fill="url(#cola200)" strokeWidth={3} />
                      <Area type="monotone" dataKey="Cola 500" stroke="#0ea5e9" fill="url(#cola500)" strokeWidth={3} />
                      <Area type="monotone" dataKey="Cola 1L" stroke="#6366f1" fill="url(#cola1l)" strokeWidth={3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-8 lg:grid-cols-2">
               {/* Risk Analysis */}
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <CardHeader className="p-8 pb-0">
                    <div className="space-y-1">
                      <CardTitle className="text-xl font-black uppercase tracking-tight flex items-center gap-3 text-slate-900 dark:text-white">
                         <ShieldCheck className="h-6 w-6 text-blue-600" />
                         Asset Failure Risk Map
                      </CardTitle>
                      <CardDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Predictive risk scoring across primary mechanical systems</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="p-8">
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data?.maintenance_forecast || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.1)" />
                          <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }} />
                          <Tooltip cursor={{ fill: 'rgba(37,99,235,0.05)' }} contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '12px' }} />
                          <Bar dataKey="risk_score" fill="#2563eb" radius={[6, 6, 0, 0]} barSize={20} />
                          <Bar dataKey="scheduled_machines" fill="#e2e8f0" radius={[6, 6, 0, 0]} barSize={20} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
               </Card>

               {/* Quality Forecast */}
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <CardHeader className="p-8 pb-0">
                    <div className="space-y-1">
                      <CardTitle className="text-xl font-black uppercase tracking-tight flex items-center gap-3 text-slate-900 dark:text-white">
                         <Sparkles className="h-6 w-6 text-blue-600" />
                         Quality Reliability Path
                      </CardTitle>
                      <CardDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Expected compliance trajectory and rejection heuristics</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="p-8">
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={data?.quality_control_forecast || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.1)" />
                          <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }} />
                          <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }} />
                          <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '12px' }} />
                          <Line yAxisId="left" type="monotone" dataKey="pass_rate" stroke="#2563eb" strokeWidth={4} dot={{ r: 6, fill: '#2563eb', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 8 }} />
                          <Line yAxisId="right" type="monotone" dataKey="flagged_batches" stroke="#f43f5e" strokeWidth={3} strokeDasharray="5 5" dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
               </Card>
            </div>

          </div>
        )}
      </div>
    </MainLayout>
  );
}
