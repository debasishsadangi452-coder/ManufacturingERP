import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ClipboardList, 
  User, 
  Clock, 
  ShieldCheck, 
  Filter, 
  Package, 
  ShoppingCart, 
  Wrench, 
  FlaskConical, 
  Truck, 
  Search,
  Activity,
  Zap,
  Globe,
  Database,
  Lock,
  Target
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface AuditLog {
  id: number;
  username: string;
  module: string;
  action: string;
  description: string;
  created_at: string;
}

const MODULE_CONFIG: Record<string, { color: string; icon: React.ElementType; accent: string }> = {
  "Sales":       { color: "text-blue-500 bg-blue-500/10 border-blue-500/20", accent: "bg-blue-500", icon: Target },
  "Production":  { color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20", accent: "bg-indigo-500", icon: Zap },
  "Quality":     { color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20", accent: "bg-emerald-500", icon: FlaskConical },
  "Inventory":   { color: "text-amber-500 bg-amber-500/10 border-amber-500/20", accent: "bg-amber-500", icon: Package },
  "Procurement": { color: "text-sky-500 bg-sky-500/10 border-sky-500/20", accent: "bg-sky-500", icon: ShoppingCart },
  "Maintenance": { color: "text-rose-500 bg-rose-500/10 border-rose-500/20", accent: "bg-rose-500", icon: Wrench },
  "Logistics":   { color: "text-slate-500 bg-slate-500/10 border-slate-500/20", accent: "bg-slate-500", icon: Truck },
};

function getModuleConfig(module: string) {
  return MODULE_CONFIG[module] || { color: "text-slate-400 bg-slate-400/10 border-slate-400/20", accent: "bg-slate-400", icon: Database };
}

export default function AuditLogs() {
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState<string>("All");

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: async () => {
      const res = await api.get('/api/core/audit-logs/');
      return res.data;
    },
    refetchInterval: 30000, 
  });

  const modules = ["All", ...Object.keys(MODULE_CONFIG)];

  const filtered = logs.filter((log: AuditLog) => {
    const matchesModule = moduleFilter === "All" || log.module === moduleFilter;
    const matchesSearch = !search || 
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.description.toLowerCase().includes(search.toLowerCase()) ||
      log.username?.toLowerCase().includes(search.toLowerCase());
    return matchesModule && matchesSearch;
  });

  return (
    <MainLayout title="Audit Logs" subtitle="Full history of system operations and user actions">
      <div className="space-y-8 pb-20">
        
        {/* Security Summary */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
           {[
             { label: "Ledger Events", value: logs.length, icon: Database, color: "text-blue-500" },
             { label: "Authorized Users", value: new Set(logs.map((l: any) => l.username)).size, icon: User, color: "text-indigo-500" },
             { label: "Security Status", value: "ENCRYPTED", icon: Lock, color: "text-emerald-500" },
             { label: "Operational Depth", value: logs.length > 100 ? "HIGH" : "NORMAL", icon: Activity, color: "text-blue-500" },
           ].map((stat, i) => (
             <Card key={i} variant="glass" className="p-6 relative overflow-hidden group">
                <div className="flex items-center justify-between">
                   <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground text-slate-400">{stat.label}</p>
                      <h3 className="text-2xl font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{stat.value}</h3>
                   </div>
                   <div className={cn("h-12 w-12 rounded-2xl bg-blue-600/10 flex items-center justify-center transition-transform group-hover:rotate-12", stat.color)}>
                      <stat.icon className="h-6 w-6" />
                   </div>
                </div>
                <div className="absolute bottom-0 left-0 h-1 bg-blue-600/10 w-full" />
             </Card>
           ))}
        </div>

        {/* Operational Activity Feed */}
        <Card variant="glass" className="border-none shadow-none bg-transparent">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/10">
            <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
               {modules.map(mod => (
                 <Button
                   key={mod}
                   variant={moduleFilter === mod ? "default" : "ghost"}
                   size="sm"
                   onClick={() => setModuleFilter(mod)}
                   className={cn(
                     "rounded-lg h-9 px-4 text-xs font-medium text-muted-foreground transition-all",
                     moduleFilter === mod ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-500 hover:text-blue-500"
                   )}
                 >
                   {mod}
                 </Button>
               ))}
            </div>

            <div className="flex items-center gap-3">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <Input 
                    placeholder="Search Audit Logs..." 
                    className="pl-9 h-11 w-64 text-[10px] font-bold bg-slate-100 dark:bg-slate-950 border-none rounded-xl"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
               </div>
               <Button className="h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] uppercase tracking-[0.2em] shadow-lg shadow-blue-600/30">
                  Export Ledger
               </Button>
            </div>
          </div>

          <div className="space-y-4">
             <AnimatePresence mode="popLayout">
               {isLoading ? (
                 <div className="py-20 text-center space-y-4">
                    <Activity className="h-12 w-12 text-blue-600 animate-pulse mx-auto" />
                    <p className="text-xs font-medium text-muted-foreground text-slate-400">Syncing Secure Feed...</p>
                 </div>
               ) : filtered.length === 0 ? (
                 <div className="py-20 text-center opacity-40">
                    <ShieldCheck className="h-16 w-16 mx-auto mb-4 text-slate-400" />
                    <p className="text-xs font-medium text-muted-foreground text-slate-500">No anomalous activities detected</p>
                 </div>
               ) : (
                 filtered.map((log: AuditLog, index: number) => {
                   const config = getModuleConfig(log.module);
                   const Icon = config.icon;
                   return (
                     <motion.div
                       key={log.id}
                       initial={{ opacity: 0, x: -10 }}
                       animate={{ opacity: 1, x: 0 }}
                       exit={{ opacity: 0, scale: 0.95 }}
                       transition={{ delay: Math.min(index * 0.05, 0.5) }}
                       className="group relative"
                     >
                       <Card variant="glass" className="group overflow-hidden hover:border-blue-500/30 transition-all duration-300">
                          <CardContent className="p-0">
                             <div className="flex items-stretch min-h-[100px]">
                                <div className={cn("w-1.5 transition-all group-hover:w-3", config.accent)} />
                                <div className="flex-1 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                   <div className="flex items-start gap-4">
                                      <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center border shrink-0", config.color)}>
                                         <Icon className="h-6 w-6" />
                                      </div>
                                      <div className="space-y-1">
                                         <div className="flex items-center gap-2 flex-wrap">
                                            <Badge variant="glass" className={cn("h-5 px-2 text-[8px] font-semibold uppercase border", config.color)}>
                                               {log.module}
                                            </Badge>
                                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">•</span>
                                            <span className="text-[10px] font-semibold text-blue-600 uppercase tracking-widest flex items-center gap-1.5">
                                               <User className="h-3 w-3" /> {log.username || "SEC-OPS"}
                                            </span>
                                         </div>
                                         <h4 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight group-hover:text-blue-600 transition-colors">
                                            {log.action}
                                         </h4>
                                         <p className="text-xs font-medium text-slate-500 dark:text-slate-400 line-clamp-1 max-w-2xl">
                                            {log.description}
                                         </p>
                                      </div>
                                   </div>
                                   
                                   <div className="flex flex-col items-end gap-2 shrink-0">
                                      <div className="flex items-center gap-2 text-slate-400 font-semibold text-[10px] uppercase tracking-widest bg-slate-50 dark:bg-slate-900/50 px-3 py-1.5 rounded-lg border border-blue-50 dark:border-blue-900/10">
                                         <Clock className="h-3 w-3" />
                                         {format(new Date(log.created_at), "MMM dd • HH:mm:ss")}
                                      </div>
                                      <Badge variant="outline" className="text-[8px] font-bold border-blue-50 dark:border-blue-900/10 text-slate-300">
                                         EVENT_ID: {log.id}
                                      </Badge>
                                   </div>
                                </div>
                             </div>
                          </CardContent>
                       </Card>
                     </motion.div>
                   );
                 })
               )}
             </AnimatePresence>
          </div>
        </Card>
      </div>
    </MainLayout>
  );
}
