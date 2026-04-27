import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  Bell,
  ShoppingCart,
  TrendingUp,
  Zap,
  Settings,
  CheckCircle,
  AlertTriangle,
  Package,
  Truck,
  Wrench,
  BarChart3,
  Clock,
  RefreshCcw,
  Eye,
  X,
  Power,
  PowerOff,
  ArrowRight,
  Sparkles,
  Bot,
  Activity,
  Target,
  LineChart,
  ThermometerSun,
  DollarSign,
  Fingerprint,
  Cpu,
  Layers,
  Database,
  ShieldCheck,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAI } from "@/contexts/AIContext";
import { toast } from "sonner";

export default function AIAutomation() {
  const {
    notifications = [],
    autoOrders = [],
    insights = [],
    aiEnabled,
    autoOrderEnabled,
    toggleAI,
    toggleAutoOrder,
    markAsRead,
    markAllAsRead,
    clearNotification,
    confirmAutoOrder,
    cancelAutoOrder,
  } = useAI();

  const [activeTab, setActiveTab] = useState<"overview" | "notifications" | "orders" | "predictions" | "decisions">("overview");

  const notificationTypeConfig: Record<string, { icon: any, color: string }> = {
    critical: { icon: AlertTriangle, color: "text-rose-500 bg-rose-500/10 border-rose-500/20" },
    warning: { icon: AlertTriangle, color: "text-amber-500 bg-amber-500/10 border-amber-500/20" },
    info: { icon: Bell, color: "text-blue-500 bg-blue-500/10 border-blue-500/20" },
    success: { icon: CheckCircle, color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" },
    "auto-order": { icon: ShoppingCart, color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20" },
  };

  const orderStatusConfig: Record<string, { label: string, color: string }> = {
    pending: { label: "Pending Approval", color: "bg-amber-500/20 text-amber-500" },
    confirmed: { label: "Confirmed", color: "bg-emerald-500/20 text-emerald-500" },
    shipped: { label: "Shipped", color: "bg-blue-500/20 text-blue-500" },
    delivered: { label: "Delivered", color: "bg-emerald-500/20 text-emerald-500" },
  };

  const aiModules = [
    { id: "inventory", name: "Inventory Monitoring", icon: Package, status: "active", accuracy: 96, actions: 24 },
    { id: "demand", name: "Demand Forecasting", icon: TrendingUp, status: "active", accuracy: 89, actions: 12 },
    { id: "maintenance", name: "Predictive Maintenance", icon: Wrench, status: "active", accuracy: 94, actions: 8 },
    { id: "quality", name: "Quality Prediction", icon: Target, status: "active", accuracy: 92, actions: 5 },
    { id: "logistics", name: "Route Optimization", icon: Truck, status: "learning", accuracy: 78, actions: 3 },
    { id: "pricing", name: "Dynamic Pricing", icon: DollarSign, status: "inactive", accuracy: 0, actions: 0 },
  ];

  const formatTimeAgo = (dateStr: string | Date) => {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <MainLayout title="AI & Automation" subtitle="Intelligent automation and predictive analytics">
      <div className="space-y-8 pb-20">
        
        {/* Core AI Status */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
           <Card variant="glass" className={cn(
             "relative overflow-hidden p-8 border-2 transition-all duration-500",
             aiEnabled ? "border-blue-500/30 bg-blue-600/5 shadow-2xl shadow-blue-500/10" : "border-slate-200 dark:border-slate-800"
           )}>
             <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                <Brain className="h-64 w-64 text-blue-500" />
             </div>
             <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="flex items-center gap-6">
                   <div className={cn(
                     "h-20 w-20 rounded-3xl flex items-center justify-center transition-all duration-500 shadow-xl",
                     aiEnabled ? "bg-blue-600 text-white shadow-blue-600/30 rotate-3" : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                   )}>
                      <Brain className="h-10 w-10" />
                   </div>
                   <div className="space-y-2">
                      <div className="flex items-center gap-3">
                         <h2 className="text-2xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">AI Engine v4</h2>
                         {aiEnabled && (
                            <Badge variant="success" className="h-6 px-3 text-[10px] font-semibold uppercase animate-pulse shadow-lg shadow-emerald-500/20">
                               Sync Active
                            </Badge>
                         )}
                      </div>
                      <p className="max-w-md text-sm font-bold text-slate-400 leading-relaxed uppercase tracking-wide">
                        {aiEnabled 
                          ? "Real-time Operational Telemetry processing at 4.2 TFLOPs. Autonomous decision cycles enabled for critical path optimization."
                          : "AI engine is inactive. Enterprise efficiency reduced by an estimated 22.4%."}
                      </p>
                   </div>
                </div>
                <div className="flex flex-wrap items-center gap-6 bg-white dark:bg-slate-950/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/10 backdrop-blur-sm">
                   <div className="flex items-center gap-4 px-4 border-r border-slate-100 dark:border-slate-800">
                      <div className="space-y-0.5 text-right">
                         <p className="text-[10px] font-semibold uppercase text-slate-400">AI Status</p>
                         <p className={cn("text-xs font-semibold uppercase", aiEnabled ? "text-blue-600" : "text-slate-500")}>
                            {aiEnabled ? "Enabled" : "Offline"}
                         </p>
                      </div>
                      <Switch checked={aiEnabled} onCheckedChange={toggleAI} className="data-[state=checked]:bg-blue-600" />
                   </div>
                   <div className="flex items-center gap-4 px-4">
                      <div className="space-y-0.5 text-right">
                         <p className="text-[10px] font-semibold uppercase text-slate-400">Auto-Order</p>
                         <p className={cn("text-xs font-semibold uppercase", autoOrderEnabled ? "text-indigo-600" : "text-slate-500")}>
                            {autoOrderEnabled ? "Operational" : "Inhibited"}
                         </p>
                      </div>
                      <Switch checked={autoOrderEnabled} onCheckedChange={toggleAutoOrder} disabled={!aiEnabled} className="data-[state=checked]:bg-indigo-600" />
                   </div>
                </div>
             </div>
           </Card>
        </motion.div>

        {/* Global Intelligence Metrics */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "AI Predictions", value: 1472, icon: Sparkles, trend: "+12.4%", trendUp: true },
            { label: "Autonomous Cycles", value: autoOrders.length, icon: Cpu, trend: "Optimal", trendColor: "text-blue-500" },
            { label: "Operational Yield", value: "$42.1K", icon: DollarSign, trend: "Saved", trendColor: "text-emerald-500" },
            { label: "AI Latency", value: "14ms", icon: Activity, trend: "Sub-zero", trendColor: "text-blue-500" },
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
                      <p className="text-xs font-medium text-muted-foreground text-slate-400">{stat.label}</p>
                      <h3 className="kpi-value text-slate-900 dark:text-white">{stat.value}</h3>
                      <p className={cn("text-[10px] font-bold uppercase", stat.trendColor || (stat.trendUp ? "text-emerald-500" : "text-rose-500"))}>
                        {stat.trend} <span className="text-slate-400">indicator</span>
                      </p>
                    </div>
                    <div className="h-12 w-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center group-hover:rotate-12 transition-transform duration-500">
                      <stat.icon className="h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Operational Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
           <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              {[
                { id: "overview", label: "Intelligence Grid", icon: Layers },
                { id: "notifications", label: `Notifications (${notifications.filter(n => !n.read).length})`, icon: Bell },
                { id: "orders", label: "Autonomous Orders", icon: ShoppingCart },
                { id: "predictions", label: "AI Forecasts", icon: TrendingUp },
                { id: "decisions", label: "Strategic Decisions", icon: Target },
              ].map((tab) => (
                <Button 
                  key={tab.id} 
                  variant={activeTab === tab.id ? "default" : "ghost"} 
                  size="sm" 
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    "rounded-lg px-4 h-9 text-[11px] font-semibold uppercase tracking-wider transition-all",
                    activeTab === tab.id ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-500 hover:text-blue-500"
                  )}
                >
                  <tab.icon className="h-3.5 w-3.5 mr-2" />
                  {tab.label}
                </Button>
              ))}
           </div>
           <Button variant="outline" className="h-10 px-6 rounded-xl border-blue-100 dark:border-blue-900/50 text-blue-600 font-semibold text-[10px] uppercase tracking-widest" onClick={markAllAsRead}>
              <CheckCircle className="mr-2 h-4 w-4" /> Finalize All Feeds
           </Button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "overview" && (
            <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
               {aiModules.map((module, idx) => (
                 <Card key={module.id} variant="glass" className="p-6 group hover:border-blue-500/30 transition-all duration-300 relative overflow-hidden">
                    <div className="flex justify-between items-start mb-6">
                       <div className="flex items-center gap-4">
                          <div className={cn(
                            "h-12 w-12 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform",
                            module.status === "active" ? "bg-blue-600/10 text-blue-600" : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                          )}>
                             <module.icon className="h-6 w-6" />
                          </div>
                          <div className="space-y-0.5">
                             <h4 className="text-base font-semibold uppercase tracking-tight text-slate-900 dark:text-white">{module.name}</h4>
                             <Badge variant={module.status === "active" ? "success" : "glass"} className="text-[8px] h-4 uppercase font-semibold">
                                {module.status}
                             </Badge>
                          </div>
                       </div>
                       <Switch checked={module.status !== "inactive"} className="data-[state=checked]:bg-blue-600" />
                    </div>
                    {module.status !== "inactive" && (
                       <div className="space-y-4">
                          <div className="space-y-1.5">
                             <div className="flex justify-between text-xs font-medium text-muted-foreground text-slate-400">
                                <span>Core Accuracy</span>
                                <span className="text-blue-600">{module.accuracy}%</span>
                             </div>
                             <Progress value={module.accuracy} className="h-1.5 [&>div]:bg-blue-600" />
                          </div>
                          <div className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-blue-50 dark:border-blue-900/10">
                             <span className="text-[10px] font-semibold uppercase text-slate-400">Decisions</span>
                             <span className="text-sm font-semibold text-slate-900 dark:text-white">{module.actions}</span>
                          </div>
                       </div>
                    )}
                 </Card>
               ))}
            </motion.div>
          )}

          {activeTab === "notifications" && (
            <motion.div key="notifications" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
               {notifications.map((n: any, idx: number) => {
                 const config = notificationTypeConfig[n.type] || notificationTypeConfig.info;
                 const Icon = config.icon;
                 return (
                   <motion.div 
                    key={n.id} 
                    initial={{ opacity: 0, x: -20 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    transition={{ delay: idx * 0.05 }}
                   >
                     <Card variant="glass" className={cn(
                       "relative p-6 group cursor-pointer hover:border-blue-500/30 transition-all overflow-hidden",
                       !n.read && "border-l-4 border-l-blue-600"
                     )} onClick={() => markAsRead(n.id)}>
                        <div className="flex items-start gap-6">
                           <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 border", config.color)}>
                              <Icon className="h-6 w-6" />
                           </div>
                           <div className="flex-1 space-y-1">
                              <div className="flex justify-between items-start">
                                 <h4 className="text-base font-semibold uppercase tracking-tight text-slate-900 dark:text-white">{n.title}</h4>
                                 <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest">{formatTimeAgo(n.timestamp)}</span>
                              </div>
                              <p className="text-sm font-bold text-slate-500 leading-relaxed uppercase tracking-wide">{n.message}</p>
                           </div>
                           <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); clearNotification(n.id); }}>
                              <X className="h-4 w-4" />
                           </Button>
                        </div>
                     </Card>
                   </motion.div>
                 );
               })}
               {notifications.length === 0 && (
                 <div className="py-20 text-center space-y-4">
                    <Database className="h-12 w-12 text-slate-200 mx-auto" />
                    <p className="text-sm font-semibold uppercase text-slate-400 tracking-widest">Notifications Clear</p>
                 </div>
               )}
            </motion.div>
          )}

          {activeTab === "orders" && (
            <motion.div key="orders" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Order ID</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Operational SKU</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Quantity</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Intelligence</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Status</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {autoOrders.map((o: any) => (
                          <tr key={o.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                            <td className="px-6 py-5 font-semibold text-xs text-blue-600">{o.id}</td>
                            <td className="px-6 py-5">
                               <div className="space-y-0.5">
                                  <p className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{o.itemName}</p>
                                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{o.itemId}</p>
                               </div>
                            </td>
                            <td className="px-6 py-5 text-sm font-semibold">{o.quantity.toLocaleString()}</td>
                            <td className="px-6 py-5">
                               <Badge variant={o.triggeredBy === "ai" ? "glass" : "outline"} className="text-[9px] h-5 font-semibold uppercase">
                                  {o.triggeredBy === "ai" && <Bot className="mr-1 h-3 w-3" />}
                                  {o.triggeredBy}
                               </Badge>
                            </td>
                            <td className="px-6 py-5">
                               <Badge className={cn("text-[9px] h-5 font-semibold uppercase", orderStatusConfig[o.status]?.color)}>
                                  {orderStatusConfig[o.status]?.label || o.status}
                               </Badge>
                            </td>
                            <td className="px-6 py-5 text-right">
                               {o.status === "pending" && (
                                 <div className="flex justify-end gap-2">
                                    <Button size="sm" className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[9px] uppercase tracking-widest" onClick={() => confirmAutoOrder(o.id)}>Confirm</Button>
                                    <Button size="sm" className="h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[9px] uppercase tracking-widest" onClick={() => cancelAutoOrder(o.id)}>Abort</Button>
                                 </div>
                               )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
               </Card>
            </motion.div>
          )}

          {activeTab === "predictions" && (
            <motion.div key="predictions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6 lg:grid-cols-2">
               {insights.map((ins: any, idx: number) => (
                 <Card key={ins.id} variant="glass" className={cn(
                   "p-8 border-l-4 group hover:border-blue-500/30 transition-all",
                   ins.impact === "critical" ? "border-l-rose-500" : ins.impact === "high" ? "border-l-amber-500" : "border-l-blue-600"
                 )}>
                    <div className="flex justify-between items-start mb-6">
                       <div className="space-y-1">
                          <h4 className="text-lg font-semibold uppercase tracking-tight text-slate-900 dark:text-white">{ins.title}</h4>
                          <Badge variant={ins.impact === "critical" ? "destructive" : "glass"} className="text-[9px] h-4 uppercase font-semibold">
                             {ins.impact} Impact
                          </Badge>
                       </div>
                       <div className="text-right">
                          <p className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest mb-1">Confidence</p>
                          <p className="text-2xl font-semibold text-blue-600">{ins.confidence}%</p>
                       </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-blue-600/5 border border-blue-500/10 mb-6 italic text-sm font-bold text-slate-600 dark:text-slate-400">
                       <Sparkles className="h-4 w-4 text-blue-600 inline mr-2" />
                       "{ins.prediction}"
                    </div>
                    <div className="flex gap-3">
                       <Button variant="outline" className="flex-1 h-10 rounded-xl font-semibold uppercase text-[10px] tracking-widest">Detail Matrix</Button>
                       <Button className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-[10px] tracking-widest shadow-lg shadow-blue-600/30">Commit Action</Button>
                    </div>
                 </Card>
               ))}
            </motion.div>
          )}

          {activeTab === "decisions" && (
            <motion.div key="decisions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
               <div className="p-10 rounded-3xl bg-slate-900 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                     <ShieldCheck className="h-32 w-32" />
                  </div>
                  <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 text-center lg:text-left">
                     <div className="space-y-2">
                        <h3 className="text-2xl font-semibold uppercase tracking-tight">Autonomous Executive Mode</h3>
                        <p className="max-w-xl text-slate-400 text-sm font-bold uppercase tracking-wide leading-relaxed">
                           Allow AI Engine v4 to autonomously execute operational decisions with confidence levels above 95%. Reduces administrative overhead by a projected 14.2%.
                        </p>
                     </div>
                     <Button variant="premium" className="h-14 px-10 rounded-2xl font-semibold text-[11px] uppercase tracking-[0.2em] shadow-2xl">Initialize Autonomy</Button>
                  </div>
               </div>

               <div className="grid gap-6">
                  {[
                    { title: "Inventory Optimization: Fizz Concentrate safety stock", desc: "AI predicts a 20% surge in demand for fruit fizz due to local events. Recommend increasing Concentrate safety stock to avoid stockouts.", impact: "Prevented 15% revenue loss", confidence: 94, icon: Package },
                    { title: "Energy Efficiency: Line 3 power state", desc: "Line 3 has a 4-hour gap between batches. AI recommends switching to 'Eco-Idle' mode to save $450 in energy costs.", impact: "$450 cost saving", confidence: 98, icon: Zap },
                  ].map((d, i) => (
                    <Card key={i} variant="glass" className="p-8 group hover:border-blue-500/30 transition-all border-l-4 border-l-blue-600">
                       <div className="flex flex-col md:flex-row items-start gap-8">
                          <div className="h-16 w-16 rounded-3xl bg-blue-600/10 flex items-center justify-center text-blue-600 shrink-0">
                             <d.icon className="h-8 w-8" />
                          </div>
                          <div className="flex-1 space-y-4">
                             <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                                <div className="space-y-1">
                                   <h4 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">{d.title}</h4>
                                   <Badge variant="glass" className="text-emerald-500 border-emerald-500/20 font-semibold text-[9px] uppercase tracking-widest">{d.impact}</Badge>
                                </div>
                                <div className="text-right shrink-0">
                                   <p className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest mb-1">Confidence Score</p>
                                   <p className="text-3xl font-semibold text-blue-600">{d.confidence}%</p>
                                </div>
                             </div>
                             <p className="text-sm font-bold text-slate-500 leading-relaxed uppercase tracking-wide">{d.desc}</p>
                             <div className="flex justify-end gap-3 pt-4 border-t border-blue-50 dark:border-blue-900/10">
                                <Button variant="ghost" className="h-10 px-6 rounded-xl text-xs font-medium text-muted-foreground text-slate-400">Ignore Pattern</Button>
                                <Button className="h-10 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] uppercase tracking-widest shadow-lg shadow-blue-600/30">Execute Decision</Button>
                             </div>
                          </div>
                       </div>
                    </Card>
                  ))}
               </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}
