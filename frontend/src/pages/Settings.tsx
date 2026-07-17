import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Settings as SettingsIcon,
  Save,
  User,
  Bell,
  Shield,
  Database,
  Globe,
  Palette,
  Clock,
  Building2,
  Mail,
  Phone,
  MapPin,
  ChevronDown,
  CheckCircle,
  RefreshCw,
  Lock,
  ChevronRight,
  Fingerprint,
  Cpu,
  Activity,
  ShieldCheck,
  Smartphone,
  HardDrive,
  Cloud,
  History,
  Zap,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import {
  connectQuickBooks,
  disconnectQuickBooks,
  getQuickBooksStatus,
  pushAllToQuickBooks,
  syncQuickBooks,
} from "@/lib/api";

type Section = "general" | "notifications" | "security" | "system" | "company" | "quickbooks";

export default function Settings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState<Section>("general");
  const [quickBooks, setQuickBooks] = useState<any>(null);
  const [quickBooksLoading, setQuickBooksLoading] = useState(false);

  const sections: { id: Section; label: string; icon: any }[] = [
    { id: "general", label: "Regional Matrix", icon: Globe },
    { id: "company", label: "Enterprise Identity", icon: Building2 },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Access Protocols", icon: ShieldCheck },
    { id: "quickbooks", label: "QuickBooks", icon: Cloud },
    { id: "system", label: "Infrastructure", icon: Database },
  ];

  const handleSave = (section: string) => {
    toast.success(`${section} Logic Synchronized`, {
      description: "Neural core updated with new configuration parameters.",
    });
  };

  const loadQuickBooks = async () => {
    try {
      const res = await getQuickBooksStatus();
      setQuickBooks(res.data);
    } catch {
      setQuickBooks(null);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const result = params.get("quickbooks");

    if (result === "connected") {
      toast.success("QuickBooks Sandbox Connected");
      // Force redirect after a tiny delay to ensure page is ready
      const timer = setTimeout(() => {
        window.location.href = "/quickbooks-onboarding";
      }, 500);
      return () => clearTimeout(timer);
    }
    if (result === "error") {
      toast.error("QuickBooks connection failed");
    }

    loadQuickBooks();
  }, [location.search]);

  const handleQuickBooksConnect = async () => {
    try {
      setQuickBooksLoading(true);
      const res = await connectQuickBooks("/settings");
      window.location.href = res.data.authorization_url;
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "QuickBooks sandbox credentials are not configured");
    } finally {
      setQuickBooksLoading(false);
    }
  };

  const handleQuickBooksDisconnect = async () => {
    try {
      setQuickBooksLoading(true);
      await disconnectQuickBooks();
      await loadQuickBooks();
      toast.success("QuickBooks Sandbox Disconnected");
    } catch {
      toast.error("Unable to disconnect QuickBooks");
    } finally {
      setQuickBooksLoading(false);
    }
  };

  const handleQuickBooksPushAll = async () => {
    try {
      setQuickBooksLoading(true);
      const res = await pushAllToQuickBooks();
      await loadQuickBooks();
      const run = res.data;
      toast.success(
        `Pushed ERP data to QuickBooks: ${run.records_created} created, ${run.records_updated} updated`
      );
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "QuickBooks push failed");
    } finally {
      setQuickBooksLoading(false);
    }
  };

  const handleQuickBooksSync = async (syncType: "all" | "company" | "customers" | "vendors" | "items" | "sales") => {
    try {
      setQuickBooksLoading(true);
      await syncQuickBooks(syncType);
      await loadQuickBooks();
      toast.success("QuickBooks sandbox sync completed");
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "QuickBooks sandbox sync failed");
    } finally {
      setQuickBooksLoading(false);
    }
  };

  const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
    <div className="space-y-2">
      <label className="text-xs font-medium text-muted-foreground text-slate-400">{label}</label>
      {children}
      {hint && <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">{hint}</p>}
    </div>
  );

  const inputCls = "h-12 w-full rounded-xl border border-blue-50 dark:border-blue-900/10 bg-white dark:bg-slate-950 px-4 text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 transition-all";

  return (
    <MainLayout title="Settings" subtitle="System configuration and user preferences">
      <div className="flex flex-col lg:flex-row gap-8 pb-20">
        
        {/* Navigation Sidebar */}
        <div className="lg:w-64 shrink-0">
           <div className="space-y-1 bg-white dark:bg-slate-900/50 p-2 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm sticky top-6">
              {sections.map(s => (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group",
                    activeSection === s.id 
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30" 
                      : "text-slate-500 hover:bg-blue-50 dark:hover:bg-blue-900/10 hover:text-blue-600"
                  )}
                >
                  <div className="flex items-center gap-3">
                     <s.icon className={cn("h-4 w-4", activeSection === s.id ? "text-white" : "text-slate-400 group-hover:text-blue-600")} />
                     <span className="text-[11px] font-semibold uppercase tracking-wider">{s.label}</span>
                  </div>
                  <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", activeSection === s.id ? "rotate-90" : "opacity-0 group-hover:opacity-100")} />
                </button>
              ))}
           </div>
        </div>

        {/* Content Matrix */}
        <div className="flex-1 space-y-8">
           <AnimatePresence mode="wait">
              {activeSection === "general" && (
                <motion.div key="general" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-8">
                   <Card variant="glass" className="overflow-hidden">
                      <div className="p-8 border-b border-blue-50 dark:border-blue-900/10 flex items-center gap-4">
                         <div className="h-10 w-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                            <Globe className="h-5 w-5" />
                         </div>
                         <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Regional Configuration</h3>
                      </div>
                      <div className="p-8 grid gap-8 md:grid-cols-2">
                         <Field label="Operational Timezone">
                            <select className={inputCls}>
                               <option>Asia/Kolkata (IST)</option>
                               <option>America/New_York (EST)</option>
                               <option>Europe/London (GMT)</option>
                            </select>
                         </Field>
                         <Field label="Neural Language">
                            <select className={inputCls}>
                               <option>English (Synthetic)</option>
                               <option>Hindi (Localized)</option>
                               <option>Spanish (Global)</option>
                            </select>
                         </Field>
                         <Field label="Fiscal Units">
                            <select className={inputCls}>
                               <option>USD — US Dollar</option>
                               <option>EUR — Euro</option>
                               <option>GBP — British Pound</option>
                            </select>
                         </Field>
                         <Field label="Temporal Format">
                            <select className={inputCls}>
                               <option>DD / MM / YYYY</option>
                               <option>YYYY - MM - DD</option>
                            </select>
                         </Field>
                      </div>
                      <div className="p-8 pt-0 flex justify-end">
                         <Button className="h-11 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-[10px] tracking-widest shadow-lg shadow-blue-600/30" onClick={() => handleSave("Regional")}>
                            Update Matrix
                         </Button>
                      </div>
                   </Card>

                   <Card variant="glass" className="p-8 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:rotate-12 transition-transform duration-500">
                         <Fingerprint className="h-24 w-24 text-blue-600" />
                      </div>
                      <div className="flex items-center gap-6">
                         <div className="h-16 w-16 rounded-full bg-blue-600/10 flex items-center justify-center text-blue-600 font-semibold text-xl border-2 border-blue-600 shadow-xl shadow-blue-600/10">
                            {user?.username?.substring(0, 2).toUpperCase() || "??"}
                         </div>
                         <div className="space-y-1">
                            <p className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">{user?.username}</p>
                            <div className="flex items-center gap-3">
                               <Badge variant="glass" className="h-5 px-2 text-[9px] font-semibold uppercase text-blue-600">{user?.role}</Badge>
                               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{user?.email}</span>
                            </div>
                         </div>
                      </div>
                   </Card>
                </motion.div>
              )}

              {activeSection === "notifications" && (
                <motion.div key="notifications" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                   <Card variant="glass" className="p-8">
                      <h3 className="text-lg font-semibold uppercase tracking-tight text-slate-900 dark:text-white mb-8 flex items-center gap-3">
                         <Zap className="h-5 w-5 text-blue-600" /> Notifications Preferences
                      </h3>
                      <div className="grid gap-4">
                         {[
                           { label: "Critical Anomalies", hint: "Instant neural link for high-priority system alerts", icon: AlertTriangle },
                           { label: "Inventory Velocity", hint: "Notifications when resource levels fall below safety thresholds", icon: Package },
                           { label: "Production Cycles", hint: "Operational status updates for batch manufacturing", icon: Activity },
                           { label: "Asset Integrity", hint: "Predictive maintenance and equipment health warnings", icon: Wrench },
                           { label: "Fiscal Drawdown", hint: "Budget alerts and expense authorization requests", icon: DollarSign },
                         ].map(item => (
                           <div key={item.label} className="flex items-center justify-between p-5 rounded-2xl bg-white dark:bg-slate-950/50 border border-blue-50 dark:border-blue-900/10 hover:border-blue-500/30 transition-all group">
                              <div className="flex items-center gap-4">
                                 <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors">
                                    <item.icon className="h-5 w-5" />
                                 </div>
                                 <div className="space-y-0.5">
                                    <p className="text-xs font-semibold uppercase tracking-tight text-slate-900 dark:text-white">{item.label}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{item.hint}</p>
                                 </div>
                              </div>
                              <Switch defaultChecked className="data-[state=checked]:bg-blue-600" />
                           </div>
                         ))}
                      </div>
                      <div className="mt-8 pt-8 border-t border-blue-50 dark:border-blue-900/10 flex justify-end">
                         <Button className="h-11 px-8 rounded-xl bg-blue-600 text-white font-semibold uppercase text-[10px] tracking-widest" onClick={() => handleSave("Neural")}>Synchronize Feeds</Button>
                      </div>
                   </Card>
                </motion.div>
              )}

              {activeSection === "security" && (
                <motion.div key="security" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                   <div className="grid gap-6 md:grid-cols-2">
                      <Card variant="glass" className="p-8 space-y-6">
                         <div className="h-12 w-12 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-600 mb-2">
                            <ShieldCheck className="h-6 w-6" />
                         </div>
                         <div className="space-y-2">
                            <h4 className="text-lg font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Neural Protection</h4>
                            <p className="text-[10px] font-bold text-slate-400 uppercase leading-relaxed tracking-wide">Multi-factor authentication and session governance to prevent unauthorized terminal access.</p>
                         </div>
                         <div className="space-y-4 pt-4">
                            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-blue-50 dark:border-blue-900/10">
                               <span className="text-[10px] font-semibold uppercase text-slate-900 dark:text-white tracking-widest">Two-Factor Sync</span>
                               <Switch className="data-[state=checked]:bg-emerald-500" />
                            </div>
                            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-blue-50 dark:border-blue-900/10">
                               <span className="text-[10px] font-semibold uppercase text-slate-900 dark:text-white tracking-widest">Biometric bypass</span>
                               <Switch className="data-[state=checked]:bg-blue-600" />
                            </div>
                         </div>
                      </Card>

                      <Card variant="glass" className="p-8 space-y-6">
                         <div className="h-12 w-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 mb-2">
                            <Clock className="h-6 w-6" />
                         </div>
                         <div className="space-y-2">
                            <h4 className="text-lg font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Session Matrix</h4>
                            <p className="text-[10px] font-bold text-slate-400 uppercase leading-relaxed tracking-wide">Configure temporal access windows and automated terminal lock intervals.</p>
                         </div>
                         <Field label="Auto-Lock Threshold (Min)">
                            <input type="number" className={inputCls} defaultValue="60" />
                         </Field>
                         <Button variant="outline" className="w-full h-11 rounded-xl font-semibold uppercase text-[10px] tracking-widest border-blue-100 dark:border-blue-900/50 text-blue-600">Flush Active Sessions</Button>
                      </Card>
                   </div>
                </motion.div>
              )}

              {activeSection === "quickbooks" && (
                <motion.div key="quickbooks" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                   <Card variant="glass" className="p-8">
                      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                         <div className="space-y-3">
                            <div className="flex items-center gap-4">
                               <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                                  <Cloud className="h-6 w-6" />
                               </div>
                               <div>
                                  <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">QuickBooks Sandbox</h3>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Developer-mode accounting sync for test companies only.</p>
                               </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                               <Badge variant="glass" className="h-6 px-3 text-[9px] font-semibold uppercase text-emerald-600">
                                  {quickBooks?.environment || "sandbox"}
                               </Badge>
                               <Badge variant={quickBooks?.connected ? "success" : "glass"} className="h-6 px-3 text-[9px] font-semibold uppercase">
                                  {quickBooks?.connected ? "Connected" : "Disconnected"}
                               </Badge>
                               {!quickBooks?.configured && (
                                  <Badge variant="destructive" className="h-6 px-3 text-[9px] font-semibold uppercase">
                                     Credentials Missing
                                  </Badge>
                               )}
                            </div>
                         </div>

                         <div className="flex flex-wrap gap-3">
                            {quickBooks?.connected ? (
                              <>
                                <Button
                                  className="h-11 rounded-xl bg-emerald-600 text-white font-semibold uppercase text-[10px] tracking-widest"
                                  disabled={quickBooksLoading}
                                  onClick={() => handleQuickBooksSync("all")}
                                >
                                  <RefreshCw className="mr-2 h-4 w-4" /> Pull From QuickBooks
                                </Button>
                                <Button
                                  className="h-11 rounded-xl bg-blue-600 text-white font-semibold uppercase text-[10px] tracking-widest"
                                  disabled={quickBooksLoading}
                                  onClick={handleQuickBooksPushAll}
                                >
                                  <RefreshCw className="mr-2 h-4 w-4" /> Push ERP Data
                                </Button>
                                <Button
                                  variant="outline"
                                  className="h-11 rounded-xl font-semibold uppercase text-[10px] tracking-widest"
                                  disabled={quickBooksLoading}
                                  onClick={handleQuickBooksDisconnect}
                                >
                                  Disconnect
                                </Button>
                              </>
                            ) : (
                              <Button
                                className="h-11 rounded-xl bg-blue-600 text-white font-semibold uppercase text-[10px] tracking-widest"
                                disabled={quickBooksLoading || !quickBooks?.configured}
                                onClick={handleQuickBooksConnect}
                              >
                                Connect Sandbox
                              </Button>
                            )}
                         </div>
                      </div>

                      <div className="mt-8 grid gap-4 md:grid-cols-3">
                         <div className="rounded-2xl bg-white dark:bg-slate-950/50 border border-blue-50 dark:border-blue-900/10 p-5">
                            <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest mb-2">Company</p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">{quickBooks?.connection?.company_name || "No sandbox company connected"}</p>
                         </div>
                         <div className="rounded-2xl bg-white dark:bg-slate-950/50 border border-blue-50 dark:border-blue-900/10 p-5">
                            <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest mb-2">Realm ID</p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">{quickBooks?.connection?.realm_id || "Pending"}</p>
                         </div>
                         <div className="rounded-2xl bg-white dark:bg-slate-950/50 border border-blue-50 dark:border-blue-900/10 p-5">
                            <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest mb-2">Last Sync</p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">{quickBooks?.connection?.last_synced_at || "Never"}</p>
                         </div>
                      </div>

                      {quickBooks?.connected && (
                        <div className="mt-8 flex flex-wrap gap-2">
                           {(["company", "customers", "vendors", "items", "sales"] as const).map(syncType => (
                             <Button
                               key={syncType}
                               variant="outline"
                               className="h-9 rounded-lg text-[10px] font-semibold uppercase tracking-widest"
                               disabled={quickBooksLoading}
                               onClick={() => handleQuickBooksSync(syncType)}
                             >
                               Sync {syncType}
                             </Button>
                           ))}
                        </div>
                      )}
                   </Card>

                   <Card variant="glass" className="overflow-hidden">
                      <div className="p-6 border-b border-blue-50 dark:border-blue-900/10">
                         <h4 className="text-sm font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Recent Sync Runs</h4>
                      </div>
                      <div className="divide-y divide-blue-50 dark:divide-blue-900/10">
                         {(quickBooks?.recent_sync_runs || []).length === 0 && (
                           <div className="p-6 text-xs font-bold uppercase tracking-wide text-slate-400">No sandbox sync has run yet.</div>
                         )}
                         {(quickBooks?.recent_sync_runs || []).map((run: any) => (
                           <div key={run.id} className="grid gap-3 p-6 md:grid-cols-5 md:items-center">
                              <span className="text-xs font-semibold uppercase text-slate-900 dark:text-white">{run.sync_type}</span>
                              <Badge variant={run.status === "success" ? "success" : run.status === "failed" ? "destructive" : "glass"} className="w-fit text-[9px] font-semibold uppercase">{run.status}</Badge>
                              <span className="text-[10px] font-bold uppercase text-slate-400">Seen {run.records_seen}</span>
                              <span className="text-[10px] font-bold uppercase text-slate-400">Created {run.records_created}</span>
                              <span className="text-[10px] font-bold uppercase text-slate-400">Updated {run.records_updated}</span>
                           </div>
                         ))}
                      </div>
                   </Card>
                </motion.div>
              )}

              {activeSection === "system" && (
                <motion.div key="system" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                   <div className="grid gap-6 lg:grid-cols-3">
                      {[
                        { label: "Core Server", value: "Online", icon: Cpu, color: "text-emerald-500" },
                        { label: "Data Ledger", value: "Optimized", icon: HardDrive, color: "text-blue-500" },
                        { label: "Neural Net", value: "Syncing", icon: Cloud, color: "text-indigo-500" },
                      ].map(stat => (
                        <Card key={stat.label} variant="glass" className="p-6 text-center group">
                           <stat.icon className={cn("h-8 w-8 mx-auto mb-4 group-hover:scale-110 transition-transform", stat.color)} />
                           <p className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest mb-1">{stat.label}</p>
                           <p className={cn("text-base font-semibold uppercase tracking-tight", stat.color)}>{stat.value}</p>
                        </Card>
                      ))}
                   </div>

                   <Card variant="glass" className="p-8">
                      <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-8">
                         <div className="space-y-2">
                            <h4 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Infrastructure Maintenance</h4>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Manage automated ledger backups and historical data retention cycles.</p>
                         </div>
                         <div className="flex gap-3">
                            <Button variant="outline" className="h-12 px-6 rounded-xl font-semibold uppercase text-[10px] tracking-widest border-blue-100 dark:border-blue-900/50 text-blue-600" onClick={() => toast.info("Initializing system backup...")}>
                               <History className="mr-2 h-4 w-4" /> Trigger Backup
                            </Button>
                            <Button className="h-12 px-8 rounded-xl bg-blue-600 text-white font-semibold uppercase text-[10px] tracking-widest shadow-lg shadow-blue-600/30">Force Sync</Button>
                         </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-6">
                         <Field label="Backup Frequency">
                            <select className={inputCls}>
                               <option>Every 6 Cycles (Standard)</option>
                               <option>Every Cycle (Real-time)</option>
                               <option>Weekly (Historical)</option>
                            </select>
                         </Field>
                         <Field label="Retention Horizon (Days)">
                            <input type="number" className={inputCls} defaultValue="90" />
                         </Field>
                      </div>
                   </Card>
                </motion.div>
              )}

              {activeSection === "company" && (
                <motion.div key="company" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
                   <Card variant="glass" className="p-8">
                      <div className="flex items-center gap-4 mb-8">
                         <div className="h-12 w-12 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                            <Building2 className="h-6 w-6" />
                         </div>
                         <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Enterprise Identity</h3>
                      </div>
                      <div className="grid gap-6 md:grid-cols-2">
                         <Field label="Organization Denomination">
                            <input className={inputCls} defaultValue="ClearWave Beverages Ltd." />
                         </Field>
                         <Field label="Communication Node (Email)">
                            <div className="relative">
                               <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                               <input className={cn(inputCls, "pl-12")} defaultValue="admin@clearwave.com" />
                            </div>
                         </Field>
                         <Field label="System (Phone)">
                            <div className="relative">
                               <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                               <input className={cn(inputCls, "pl-12")} defaultValue="+1-555-0100" />
                            </div>
                         </Field>
                         <Field label="Geographic Coordinate (Address)">
                            <div className="relative">
                               <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                               <input className={cn(inputCls, "pl-12")} defaultValue="123 Industrial Ave, Sector 7" />
                            </div>
                         </Field>
                      </div>
                      <div className="mt-8 pt-8 border-t border-blue-50 dark:border-blue-900/10 flex justify-end">
                         <Button className="h-12 px-10 rounded-xl bg-blue-600 text-white font-semibold uppercase text-[10px] tracking-widest shadow-lg shadow-blue-600/30" onClick={() => handleSave("Enterprise")}>Update Identity</Button>
                      </div>
                   </Card>
                </motion.div>
              )}
           </AnimatePresence>
        </div>
      </div>
    </MainLayout>
  );
}
