import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Clock, Calendar, GraduationCap, Shield, BarChart2, UserCircle, AlertTriangle, TrendingUp } from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

type TabId = "overview" | "employees" | "shifts" | "attendance" | "leave" | "training" | "payroll" | "self";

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

  const { data: dash } = useQuery({
    queryKey: ["workforce-dashboard"],
    queryFn: async () => (await getWorkforceDashboard()).data,
    enabled: isHRorAdmin,
  }) as { data: DashData | undefined };

  const hrTabs = [
    { id: "overview", label: "Overview", icon: BarChart2 },
    { id: "employees", label: "Employees", icon: Users },
    { id: "shifts", label: "Shifts", icon: Clock },
    { id: "attendance", label: "Attendance", icon: Calendar },
    { id: "leave", label: "Leave", icon: Calendar, badge: dash?.pending_leave_requests || 0 },
    { id: "training", label: "Training & Safety", icon: GraduationCap, badge: dash?.open_incidents || 0, badgeColor: "bg-red-500" },
    { id: "payroll", label: "Payroll & Reports", icon: TrendingUp },
  ] as const;

  const employeeTabs = [
    { id: "self", label: "My Portal", icon: UserCircle },
  ] as const;

  const tabs = isHRorAdmin ? hrTabs : employeeTabs;

  const statsCards = [
    { label: "Total Employees", value: dash?.total_employees ?? "—", icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
    { label: "Active Today", value: dash?.active_today ?? "—", icon: Users, color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { label: "On Leave", value: dash?.on_leave ?? "—", icon: Calendar, color: "text-amber-400", bg: "bg-amber-500/10" },
    { label: "In Training", value: dash?.in_training ?? "—", icon: GraduationCap, color: "text-purple-400", bg: "bg-purple-500/10" },
    { label: "Pending Leaves", value: dash?.pending_leave_requests ?? "—", icon: Clock, color: "text-orange-400", bg: "bg-orange-500/10" },
    { label: "Open Incidents", value: dash?.open_incidents ?? "—", icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10" },
    { label: "Attendance Rate", value: dash ? `${dash.attendance_rate}%` : "—", icon: TrendingUp, color: "text-teal-400", bg: "bg-teal-500/10" },
    { label: "Overtime (Month)", value: dash ? `${dash.overtime_hours_this_month}h` : "—", icon: Clock, color: "text-violet-400", bg: "bg-violet-500/10" },
  ];

  return (
    <MainLayout
      title="Workforce Management"
      subtitle={isHRorAdmin ? "HR portal – employees, shifts, attendance, leave & compliance" : "My Employee Portal"}
    >
      <div className="space-y-6">
        {/* Stats Overview – HR/Admin only */}
        {isHRorAdmin && (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8">
            {statsCards.map((s, i) => (
              <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card variant="glass" className="p-3">
                  <div className={cn("inline-flex p-2 rounded-lg mb-2", s.bg)}>
                    <s.icon className={cn("h-4 w-4", s.color)} />
                  </div>
                  <p className="text-xs text-muted-foreground leading-tight">{s.label}</p>
                  <p className={cn("text-xl font-bold mt-0.5", s.color)}>{s.value}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1.5 border-b border-border pb-2 flex-wrap">
          {tabs.map(tab => (
            <Button
              key={tab.id}
              size="sm"
              variant={activeTab === tab.id ? "default" : "ghost"}
              onClick={() => setActiveTab(tab.id as TabId)}
              className="relative gap-2"
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {"badge" in tab && tab.badge > 0 && (
                <span className={cn("ml-1 min-w-[18px] h-[18px] text-[10px] font-bold rounded-full flex items-center justify-center px-1", "badge" in tab && tab.badgeColor ? tab.badgeColor : "bg-amber-500", "text-white")}>
                  {tab.badge}
                </span>
              )}
            </Button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}>
            {activeTab === "overview" && isHRorAdmin && (
              <div className="space-y-6">
                {/* Shift Summary */}
                {dash?.shift_summary && dash.shift_summary.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Shift Availability</h3>
                    <div className="grid gap-4 md:grid-cols-3">
                      {dash.shift_summary.map((sh: any) => {
                        const pct = Math.min((sh.active_employees / Math.max(sh.capacity, 1)) * 100, 100);
                        const isShort = sh.active_employees < sh.capacity;
                        return (
                          <Card key={sh.name} variant="glass" className="p-5">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="font-semibold">{sh.name}</h4>
                              <Badge className={isShort ? "bg-amber-500/20 text-amber-400" : "bg-emerald-500/20 text-emerald-400"}>
                                {isShort ? "Short" : "Full"}
                              </Badge>
                            </div>
                            <p className="text-3xl font-bold mb-2">{sh.active_employees} <span className="text-sm font-normal text-muted-foreground">/ {sh.capacity}</span></p>
                            <div className="w-full bg-muted rounded-full h-2">
                              <div className={cn("h-2 rounded-full", isShort ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${pct}%` }} />
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Department Breakdown */}
                {dash?.department_breakdown && dash.department_breakdown.length > 0 && (
                  <Card variant="glass" className="p-5">
                    <h3 className="font-semibold mb-4">Headcount by Department</h3>
                    <div className="space-y-3">
                      {dash.department_breakdown.slice(0, 8).map((dept: any) => {
                        const total = dash.total_employees || 1;
                        const pct = (dept.count / total) * 100;
                        return (
                          <div key={dept.department__name} className="flex items-center gap-3">
                            <span className="text-sm w-40 shrink-0 truncate text-muted-foreground">{dept.department__name || "Unassigned"}</span>
                            <div className="flex-1 bg-muted rounded-full h-2.5">
                              <div className="bg-primary h-2.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-sm font-semibold w-10 text-right">{dept.count}</span>
                            <span className="text-xs text-emerald-400 w-16 text-right">{dept.active} active</span>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                )}

                {/* Quick Links */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: "Manage Employees", tab: "employees" as TabId, icon: Users, color: "from-blue-500/20 to-blue-600/10 border-blue-500/20" },
                    { label: "Shift Planning", tab: "shifts" as TabId, icon: Clock, color: "from-purple-500/20 to-purple-600/10 border-purple-500/20" },
                    { label: "Leave Requests", tab: "leave" as TabId, icon: Calendar, color: "from-amber-500/20 to-amber-600/10 border-amber-500/20", badge: dash?.pending_leave_requests },
                    { label: "Training & Safety", tab: "training" as TabId, icon: Shield, color: "from-red-500/20 to-red-600/10 border-red-500/20", badge: dash?.open_incidents },
                  ].map(item => (
                    <motion.button
                      key={item.label}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab(item.tab)}
                      className={cn("text-left p-4 rounded-xl border bg-gradient-to-br", item.color, "hover:shadow-lg transition-all duration-200")}
                    >
                      <item.icon className="h-6 w-6 mb-2 text-foreground/70" />
                      <p className="font-semibold text-sm">{item.label}</p>
                      {item.badge != null && item.badge > 0 && (
                        <p className="text-xs text-amber-400 mt-1">{item.badge} pending</p>
                      )}
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "employees" && <EmployeesTab canEdit={isHRorAdmin} />}
            {activeTab === "shifts" && <ShiftsTab canEdit={isHRorAdmin} />}
            {activeTab === "attendance" && <AttendanceTab canEdit={isHRorAdmin} />}
            {activeTab === "leave" && <LeaveTab canEdit={isHRorAdmin} />}
            {activeTab === "training" && <TrainingSafetyTab canEdit={isHRorAdmin} />}
            {activeTab === "payroll" && <PayrollReportsTab canEdit={isHRorAdmin} />}
            {activeTab === "self" && <SelfServiceTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}
