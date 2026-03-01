import { useState } from "react";
import { motion } from "framer-motion";
import { ClipboardList, User, Clock, ShieldCheck, Filter, Package, ShoppingCart, Wrench, FlaskConical, Truck, Search } from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface AuditLog {
  id: number;
  username: string;
  module: string;
  action: string;
  description: string;
  created_at: string;
}

const MODULE_CONFIG: Record<string, { color: string; icon: React.ElementType }> = {
  "Sales":       { color: "bg-sky-500/15 text-sky-400 border-sky-500/30",        icon: ShoppingCart },
  "Production":  { color: "bg-violet-500/15 text-violet-400 border-violet-500/30", icon: Wrench },
  "Quality":     { color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", icon: FlaskConical },
  "Inventory":   { color: "bg-amber-500/15 text-amber-400 border-amber-500/30",   icon: Package },
  "Procurement": { color: "bg-orange-500/15 text-orange-400 border-orange-500/30", icon: Truck },
  "Maintenance": { color: "bg-red-500/15 text-red-400 border-red-500/30",         icon: Wrench },
};

function getModuleConfig(module: string) {
  return MODULE_CONFIG[module] || { color: "bg-muted/20 text-muted-foreground border-border/30", icon: ClipboardList };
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
    refetchInterval: 30000, // Refresh every 30s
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

  // Per-module counts
  const moduleCounts = Object.keys(MODULE_CONFIG).reduce((acc, mod) => {
    acc[mod] = logs.filter((l: AuditLog) => l.module === mod).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <MainLayout title="System Audit Logs" subtitle="Track all user activities and decisions across the ERP">
      <div className="space-y-6">
        {/* Summary Stats */}
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <Card variant="glass" className="p-4 sm:col-span-3 lg:col-span-2">
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Events</p>
                <p className="text-2xl font-bold">{logs.length}</p>
              </div>
            </div>
          </Card>
          {Object.entries(MODULE_CONFIG).map(([mod, cfg]) => {
            const Icon = cfg.icon;
            return (
              <Card
                key={mod}
                variant="glass"
                className={cn("p-4 cursor-pointer transition-all border", moduleFilter === mod ? "ring-2 ring-primary" : "")}
                onClick={() => setModuleFilter(moduleFilter === mod ? "All" : mod)}
              >
                <div className="flex items-center gap-3">
                  <div className={cn("rounded-lg p-2 border text-xs font-bold", cfg.color)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase">{mod}</p>
                    <p className="text-xl font-bold">{moduleCounts[mod] || 0}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <Card variant="glass">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Activity Feed
                {filtered.length !== logs.length && (
                  <Badge variant="outline" className="ml-2 text-xs">
                    {filtered.length} of {logs.length}
                  </Badge>
                )}
              </CardTitle>
              <div className="flex items-center gap-2">
                {/* Module Filter Buttons */}
                <div className="flex items-center gap-1 flex-wrap">
                  {modules.map(mod => (
                    <button
                      key={mod}
                      onClick={() => setModuleFilter(mod)}
                      className={cn(
                        "text-[10px] font-bold uppercase px-2 py-1 rounded-md transition-all border",
                        moduleFilter === mod
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted/20 text-muted-foreground border-transparent hover:border-border"
                      )}
                    >
                      {mod}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search logs..."
                    className="pl-8 h-8 text-xs w-48"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="relative space-y-3 before:absolute before:left-[17px] before:top-2 before:h-[calc(100%-16px)] before:w-0.5 before:bg-border/50">
              {isLoading ? (
                <p className="text-center text-muted-foreground py-12">Loading logs...</p>
              ) : filtered.length === 0 ? (
                <div className="text-center py-20 opacity-40">
                  <ClipboardList className="h-12 w-12 mx-auto mb-3" />
                  <p>No activities recorded yet. Perform actions across the ERP to see them here.</p>
                </div>
              ) : (
                filtered.map((log: AuditLog, index: number) => {
                  const cfg = getModuleConfig(log.module);
                  const Icon = cfg.icon;
                  return (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: Math.min(index * 0.03, 0.4) }}
                      className="relative pl-10"
                    >
                      <div className={cn("absolute left-0 top-1.5 flex h-9 w-9 items-center justify-center rounded-full border shadow-sm", cfg.color)}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="rounded-xl border border-border/50 bg-card/50 p-4 transition-all hover:bg-card hover:border-border/80">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-primary text-sm">
                              <User className="h-3.5 w-3.5" />
                              {log.username || "System"}
                            </span>
                            <span className="text-muted-foreground text-xs">•</span>
                            <span className={cn("rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border", cfg.color)}>
                              {log.module}
                            </span>
                          </div>
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {format(new Date(log.created_at), "MMM dd, HH:mm")}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-foreground mb-1">{log.action}</p>
                        <p className="text-xs text-muted-foreground leading-relaxed border-l-2 border-primary/20 pl-3">
                          {log.description}
                        </p>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
