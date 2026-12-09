import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, 
  Clock, 
  Calendar, 
  GraduationCap, 
  Shield, 
  BarChart2, 
  UserCircle, 
  AlertTriangle, 
  TrendingUp,
  Fingerprint,
  Activity,
  Award,
  Zap,
  Briefcase,
  ChevronRight,
  ShieldCheck,
  Search,
  Filter,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { getWorkforceDashboard } from "@/lib/api";

import EmployeesTab from "./workforce/EmployeesTab";
import ShiftsTab from "./workforce/ShiftsTab";
import LeaveTab from "./workforce/LeaveTab";
import AttendanceTab from "./workforce/AttendanceTab";
import TrainingSafetyTab from "./workforce/TrainingSafetyTab";
import PayrollReportsTab from "./workforce/PayrollReportsTab";
import SelfServiceTab from "./workforce/SelfServiceTab";
import UserAccountsTab from "./workforce/UserAccountsTab";

type TabId = "overview" | "employees" | "shifts" | "attendance" | "leave" | "training" | "payroll" | "self" | "accounts";

interface DashData {
  total_employees: number;
  active_today: number;
  on_leave: number;
  in_training: number;
  pending_leave_requests: number;
  open_incidents: number;
  upcoming_trainings: number;
  attendance_rate: number;
  overtime_hours_this_month: number;
  department_breakdown: any[];
  shift_summary: any[];
}

export default function Workforce() {
  const { user } = useAuth();
  const isHRorAdmin = user?.role === "admin" || user?.role === "hr";
  const [activeTab, setActiveTab] = useState<TabId>(isHRorAdmin ? "overview" : "self");

  const { data: dash, isLoading } = useQuery({
    queryKey: ["workforce-dashboard"],
    queryFn: async () => (await getWorkforceDashboard()).data,
    enabled: isHRorAdmin,
  }) as { data: DashData | undefined; isLoading: boolean };

  const hrTabs = [
    { id: "overview", label: "Overview", icon: BarChart2 },
    { id: "employees", label: "Registry", icon: Users },
    { id: "shifts", label: "Operational Shifts", icon: Clock },
    { id: "attendance", label: "Biometrics", icon: Fingerprint },
    { id: "leave", label: "Absence", icon: Calendar, badge: dash?.pending_leave_requests || 0 },
    { id: "training", label: "Safety & Compliance", icon: ShieldCheck, badge: dash?.open_incidents || 0, badgeColor: "bg-rose-500" },
    { id: "payroll", label: "Finance & Payroll", icon: TrendingUp },
    ...(user?.role === "admin" ? ([{ id: "accounts", label: "User Accounts", icon: Shield }] as const) : []),
  ] as const;

  const employeeTabs = [
    { id: "self", label: "My Profile", icon: UserCircle },
  ] as const;

  const tabs = isHRorAdmin ? hrTabs : employeeTabs;

  return (
    <MainLayout
      title="Human Intelligence"
      subtitle={isHRorAdmin ? "Enterprise workforce coordination and operational deployment" : "Personal employment records and self-service portal"}
      isLoading={isLoading}
    >
      <div className="space-y-8 pb-20">
        
        {/* Operational Metrics */}
        {isHRorAdmin && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Active Deployment", value: `${dash?.active_today ?? "—"}/${dash?.total_employees ?? "—"}`, icon: Users, trend: "Optimal", trendColor: "text-emerald-500" },
              { label: "Attendance Yield", value: dash ? `${dash.attendance_rate}%` : "—", icon: Activity, trend: "+0.4%", trendUp: true },
              { label: "Operational Incidents", value: dash?.open_incidents ?? 0, icon: AlertTriangle, trend: "Low Risk", trendColor: "text-blue-500" },
              { label: "Training Velocity", value: dash?.in_training ?? 0, icon: GraduationCap, trend: "Accelerating", trendUp: true },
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
        )}

        {/* Operational Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
           <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-2xl">
              {tabs.map(tab => (
                <button 
                  key={tab.id} 
                  onClick={() => setActiveTab(tab.id as TabId)}
                  className={cn(
                    "relative px-5 h-10 text-[10px] font-bold uppercase tracking-widest transition-colors duration-300 rounded-xl flex items-center gap-2",
                    activeTab === tab.id ? "text-blue-600 dark:text-blue-400" : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                  )}
                >
                  {activeTab === tab.id && (
                    <motion.div 
                      layoutId="activeTabWorkforce"
                      className="absolute inset-0 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-blue-100/50 dark:border-blue-900/30"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <tab.icon className={cn("relative z-10 h-4 w-4 transition-transform duration-300", activeTab === tab.id && "scale-110")} />
                  <span className="relative z-10">{tab.label}</span>
                  {"badge" in tab && tab.badge > 0 && (
                    <span className={cn(
                      "relative z-10 ml-1 px-1.5 py-0.5 rounded-full text-[8px] font-bold animate-pulse text-white shadow-sm", 
                      "badge" in tab && tab.badgeColor ? tab.badgeColor : "bg-blue-600"
                    )}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
           </div>

           {isHRorAdmin && (
             <div className="flex items-center gap-3">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <Input placeholder="Registry Search..." className="pl-9 h-9 w-48 text-[10px] font-bold bg-slate-100 dark:bg-slate-950 border-none rounded-lg" />
               </div>
               <Button variant="outline" className="h-9 px-4 rounded-lg border-blue-100 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 font-semibold text-[10px] uppercase tracking-widest">
                  <Filter className="mr-2 h-3.5 w-3.5" /> Filter
               </Button>
            </div>
           )}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div 
            key={activeTab} 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -10 }} 
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            {activeTab === "overview" && isHRorAdmin && (
              <div className="grid gap-8">
                {/* Departmental Intelligence */}
                <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <CardHeader className="p-8 pb-0">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                        <Briefcase className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Departmental Distribution</CardTitle>
                        <CardDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Strategic headcount and deployment across core operational units</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-8 grid gap-8 md:grid-cols-2">
                    <div className="space-y-6">
                      {dash?.department_breakdown?.slice(0, 5).map((dept: any, idx: number) => {
                        const total = dash.total_employees || 1;
                        const pct = (dept.count / total) * 100;
                        return (
                          <div key={dept.department__name || idx} className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-semibold uppercase text-slate-900 dark:text-white tracking-widest">{dept.department__name || "General Ops"}</span>
                              <div className="flex items-center gap-4">
                                <span className="text-[10px] font-bold text-blue-600">{dept.count} Units</span>
                                <span className="text-[10px] font-bold text-emerald-500">{dept.active} Active</span>
                              </div>
                            </div>
                            <div className="relative h-2 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }} 
                                animate={{ width: `${pct}%` }} 
                                transition={{ duration: 1, delay: idx * 0.1 }}
                                className="absolute top-0 left-0 h-full bg-blue-600 rounded-full" 
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-950/50 rounded-2xl p-6 border border-blue-50 dark:border-blue-900/10 flex flex-col justify-center">
                       <div className="space-y-1 mb-6">
                          <p className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest">Global Resource Load</p>
                          <p className="text-2xl font-semibold tracking-tighter text-slate-900 dark:text-white">82.4%</p>
                       </div>
                       <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-blue-50 dark:border-blue-900/20">
                             <p className="text-[9px] font-semibold uppercase text-blue-600 mb-1">Overtime Index</p>
                             <p className="text-lg font-semibold text-slate-900 dark:text-white">{dash?.overtime_hours_this_month}h</p>
                          </div>
                          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-blue-50 dark:border-blue-900/20">
                             <p className="text-[9px] font-semibold uppercase text-rose-500 mb-1">Incident Rate</p>
                             <p className="text-lg font-semibold text-slate-900 dark:text-white">{dash?.open_incidents}</p>
                          </div>
                       </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Shift Telemetry */}
                <div className="grid gap-8 lg:grid-cols-3">
                  {dash?.shift_summary?.map((sh: any, idx: number) => {
                    const pct = Math.min((sh.active_employees / Math.max(sh.capacity, 1)) * 100, 100);
                    const isShort = sh.active_employees < sh.capacity;
                    return (
                      <motion.div 
                        key={sh.name}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.1 }}
                      >
                        <Card variant="glass" className="p-6 relative overflow-hidden group hover:border-blue-500/30">
                          <div className="flex justify-between items-start mb-6">
                             <div className="space-y-1">
                                <h4 className="text-base font-semibold uppercase tracking-tight text-slate-900 dark:text-white">{sh.name}</h4>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Deployment Status</p>
                             </div>
                             <Badge variant={isShort ? "warning" : "success"} className="h-5 px-2 text-[9px] font-semibold uppercase">
                                {isShort ? "Incomplete" : "Full Force"}
                             </Badge>
                          </div>
                          <div className="flex items-end gap-3 mb-4">
                             <span className="text-3xl font-semibold text-slate-900 dark:text-white">{sh.active_employees}</span>
                             <span className="text-sm font-bold text-slate-400 mb-1 uppercase tracking-widest">/ {sh.capacity} Units</span>
                          </div>
                          <Progress value={pct} className={cn("h-2", isShort ? "[&>div]:bg-amber-500" : "[&>div]:bg-emerald-500")} />
                          <div className="mt-6 pt-6 border-t border-blue-50 dark:border-blue-900/10 flex justify-between">
                             <Button variant="ghost" size="sm" className="h-8 rounded-lg text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-blue-600">Shift Details</Button>
                          </div>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "employees" && <EmployeesTab canEdit={isHRorAdmin} />}
            {activeTab === "shifts" && <ShiftsTab canEdit={isHRorAdmin} />}
            {activeTab === "attendance" && <AttendanceTab canEdit={isHRorAdmin} />}
            {activeTab === "leave" && <LeaveTab canEdit={isHRorAdmin} />}
            {activeTab === "training" && <TrainingSafetyTab canEdit={isHRorAdmin} />}
            {activeTab === "payroll" && <PayrollReportsTab canEdit={isHRorAdmin} />}
            {activeTab === "accounts" && user?.role === "admin" && <UserAccountsTab />}
            {activeTab === "self" && <SelfServiceTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}
