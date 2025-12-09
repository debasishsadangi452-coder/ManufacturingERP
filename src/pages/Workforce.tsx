import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Calendar,
  Award,
  Shield,
  AlertTriangle,
  Plus,
  Search,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Check,
  X,
  GraduationCap,
  Briefcase,
  HardHat,
  Wrench,
  Factory,
  TrendingUp,
  Star,
  Edit2,
  Phone,
  Mail,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  shift: "morning" | "afternoon" | "night";
  status: "active" | "on-leave" | "training" | "off-duty";
  phone: string;
  email: string;
  performance: number;
  attendance: number;
  certifications: string[];
  safetyScore: number;
  assignedLine?: string;
  avatar?: string;
}

interface Shift {
  id: string;
  name: string;
  time: string;
  employees: number;
  capacity: number;
  supervisor: string;
  status: "active" | "upcoming" | "completed";
}

interface TrainingProgram {
  id: string;
  name: string;
  type: "safety" | "technical" | "compliance" | "leadership";
  enrolled: number;
  completed: number;
  dueDate: string;
  mandatory: boolean;
}

const employeesData: Employee[] = [
  { id: "EMP-001", name: "John Martinez", role: "Line Supervisor", department: "Production", shift: "morning", status: "active", phone: "+1-555-0101", email: "j.martinez@bevflow.com", performance: 94, attendance: 98, certifications: ["HACCP", "Forklift", "First Aid"], safetyScore: 100, assignedLine: "Line 1" },
  { id: "EMP-002", name: "Sarah Chen", role: "Quality Inspector", department: "Quality Control", shift: "morning", status: "active", phone: "+1-555-0102", email: "s.chen@bevflow.com", performance: 96, attendance: 100, certifications: ["HACCP", "ISO 9001", "Lab Safety"], safetyScore: 100, assignedLine: "QC Lab" },
  { id: "EMP-003", name: "Mike Johnson", role: "Machine Operator", department: "Production", shift: "afternoon", status: "active", phone: "+1-555-0103", email: "m.johnson@bevflow.com", performance: 88, attendance: 95, certifications: ["Machine Operation", "Safety"], safetyScore: 95, assignedLine: "Line 2" },
  { id: "EMP-004", name: "Emily Brown", role: "Maintenance Tech", department: "Maintenance", shift: "morning", status: "training", phone: "+1-555-0104", email: "e.brown@bevflow.com", performance: 91, attendance: 97, certifications: ["Electrical Safety", "OSHA"], safetyScore: 98 },
  { id: "EMP-005", name: "David Wilson", role: "Warehouse Associate", department: "Logistics", shift: "night", status: "active", phone: "+1-555-0105", email: "d.wilson@bevflow.com", performance: 85, attendance: 92, certifications: ["Forklift", "Hazmat"], safetyScore: 90, assignedLine: "Warehouse A" },
  { id: "EMP-006", name: "Lisa Anderson", role: "Production Manager", department: "Production", shift: "morning", status: "active", phone: "+1-555-0106", email: "l.anderson@bevflow.com", performance: 97, attendance: 99, certifications: ["HACCP", "Six Sigma", "Leadership"], safetyScore: 100 },
  { id: "EMP-007", name: "James Taylor", role: "Line Operator", department: "Production", shift: "afternoon", status: "on-leave", phone: "+1-555-0107", email: "j.taylor@bevflow.com", performance: 82, attendance: 88, certifications: ["Machine Operation"], safetyScore: 85, assignedLine: "Line 3" },
  { id: "EMP-008", name: "Maria Garcia", role: "Lab Technician", department: "Quality Control", shift: "morning", status: "active", phone: "+1-555-0108", email: "m.garcia@bevflow.com", performance: 93, attendance: 96, certifications: ["Lab Safety", "Microbiology"], safetyScore: 100, assignedLine: "QC Lab" },
];

const shiftsData: Shift[] = [
  { id: "SH-001", name: "Morning Shift", time: "06:00 - 14:00", employees: 24, capacity: 28, supervisor: "Lisa Anderson", status: "active" },
  { id: "SH-002", name: "Afternoon Shift", time: "14:00 - 22:00", employees: 18, capacity: 24, supervisor: "John Martinez", status: "upcoming" },
  { id: "SH-003", name: "Night Shift", time: "22:00 - 06:00", employees: 12, capacity: 16, supervisor: "Robert Kim", status: "upcoming" },
];

const trainingData: TrainingProgram[] = [
  { id: "TR-001", name: "HACCP Certification Renewal", type: "compliance", enrolled: 15, completed: 12, dueDate: "Dec 31, 2024", mandatory: true },
  { id: "TR-002", name: "Forklift Safety Refresher", type: "safety", enrolled: 8, completed: 5, dueDate: "Dec 15, 2024", mandatory: true },
  { id: "TR-003", name: "New Bottling Line Training", type: "technical", enrolled: 20, completed: 18, dueDate: "Dec 10, 2024", mandatory: false },
  { id: "TR-004", name: "Leadership Development", type: "leadership", enrolled: 5, completed: 2, dueDate: "Jan 15, 2025", mandatory: false },
  { id: "TR-005", name: "Emergency Response Drill", type: "safety", enrolled: 45, completed: 0, dueDate: "Dec 20, 2024", mandatory: true },
];

const statusConfig = {
  active: { label: "Active", color: "bg-success/20 text-success", icon: UserCheck },
  "on-leave": { label: "On Leave", color: "bg-warning/20 text-warning", icon: Calendar },
  training: { label: "In Training", color: "bg-info/20 text-info", icon: GraduationCap },
  "off-duty": { label: "Off Duty", color: "bg-muted text-muted-foreground", icon: UserX },
};

const trainingTypeConfig = {
  safety: { label: "Safety", color: "bg-destructive/20 text-destructive" },
  technical: { label: "Technical", color: "bg-primary/20 text-primary" },
  compliance: { label: "Compliance", color: "bg-warning/20 text-warning" },
  leadership: { label: "Leadership", color: "bg-info/20 text-info" },
};

export default function Workforce() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"employees" | "shifts" | "training" | "safety">("employees");
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [employees, setEmployees] = useState(employeesData);
  const [currentWeek, setCurrentWeek] = useState(0);

  const stats = {
    totalEmployees: employees.length,
    activeToday: employees.filter((e) => e.status === "active").length,
    onLeave: employees.filter((e) => e.status === "on-leave").length,
    inTraining: employees.filter((e) => e.status === "training").length,
  };

  const handleClockIn = (employeeId: string) => {
    setEmployees(employees.map(e => 
      e.id === employeeId ? { ...e, status: "active" as const } : e
    ));
    toast.success("Clocked In", {
      description: `Employee ${employeeId} has been clocked in`,
    });
  };

  const handleClockOut = (employeeId: string) => {
    setEmployees(employees.map(e => 
      e.id === employeeId ? { ...e, status: "off-duty" as const } : e
    ));
    toast.success("Clocked Out", {
      description: `Employee ${employeeId} has been clocked out`,
    });
  };

  const handleAssignShift = (employeeId: string, shift: Employee["shift"]) => {
    setEmployees(employees.map(e => 
      e.id === employeeId ? { ...e, shift } : e
    ));
    toast.success("Shift Assigned", {
      description: `Employee assigned to ${shift} shift`,
    });
  };

  const filteredEmployees = employees.filter((employee) =>
    employee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    employee.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
    employee.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const getWeekDates = () => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1 + currentWeek * 7);
    return weekDays.map((_, i) => {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      return date.getDate();
    });
  };

  return (
    <MainLayout title="Workforce Management" subtitle="Manage employees, shifts, and training programs">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Employees", value: stats.totalEmployees, icon: Users, color: "text-muted-foreground bg-muted/50" },
            { label: "Active Today", value: stats.activeToday, icon: UserCheck, color: "text-success bg-success/10" },
            { label: "On Leave", value: stats.onLeave, icon: Calendar, color: "text-warning bg-warning/10" },
            { label: "In Training", value: stats.inTraining, icon: GraduationCap, color: "text-info bg-info/10" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                  </div>
                  <div className={cn("rounded-xl p-3", stat.color)}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-2">
          {[
            { id: "employees", label: "Employees", icon: Users },
            { id: "shifts", label: "Shift Planning", icon: Clock },
            { id: "training", label: "Training", icon: GraduationCap },
            { id: "safety", label: "Safety & Compliance", icon: Shield },
          ].map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className="gap-2"
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </Button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* Employees Tab */}
          {activeTab === "employees" && (
            <motion.div
              key="employees"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {/* Search and Filters */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="relative w-72">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search employees..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-card/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm">
                    <Filter className="mr-2 h-4 w-4" />
                    Filter
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </Button>
                  <Button variant="premium" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Employee
                  </Button>
                </div>
              </div>

              {/* Employees Table */}
              <Card variant="glass">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Department</th>
                          <th>Shift</th>
                          <th>Status</th>
                          <th>Performance</th>
                          <th>Safety Score</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEmployees.map((employee, index) => {
                          const StatusIcon = statusConfig[employee.status].icon;
                          return (
                            <motion.tr
                              key={employee.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                              className="group cursor-pointer"
                              onClick={() => setSelectedEmployee(employee)}
                            >
                              <td>
                                <div className="flex items-center gap-3">
                                  <div className="h-10 w-10 rounded-full bg-gradient-primary flex items-center justify-center text-sm font-semibold text-primary-foreground">
                                    {employee.name.split(" ").map(n => n[0]).join("")}
                                  </div>
                                  <div>
                                    <span className="font-medium text-foreground">{employee.name}</span>
                                    <span className="block text-xs text-muted-foreground">{employee.role}</span>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <Badge variant="glass">{employee.department}</Badge>
                              </td>
                              <td className="text-muted-foreground capitalize">{employee.shift}</td>
                              <td>
                                <Badge className={statusConfig[employee.status].color}>
                                  <StatusIcon className="mr-1 h-3 w-3" />
                                  {statusConfig[employee.status].label}
                                </Badge>
                              </td>
                              <td>
                                <div className="flex items-center gap-2">
                                  <Progress value={employee.performance} className="h-2 w-16" />
                                  <span className={cn(
                                    "text-sm font-medium",
                                    employee.performance >= 90 ? "text-success" :
                                    employee.performance >= 70 ? "text-warning" : "text-destructive"
                                  )}>{employee.performance}%</span>
                                </div>
                              </td>
                              <td>
                                <div className="flex items-center gap-2">
                                  <Shield className={cn(
                                    "h-4 w-4",
                                    employee.safetyScore >= 95 ? "text-success" :
                                    employee.safetyScore >= 80 ? "text-warning" : "text-destructive"
                                  )} />
                                  <span className="text-sm text-foreground">{employee.safetyScore}%</span>
                                </div>
                              </td>
                              <td className="text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-end gap-2">
                                  {employee.status === "off-duty" ? (
                                    <Button 
                                      variant="success" 
                                      size="sm"
                                      onClick={() => handleClockIn(employee.id)}
                                    >
                                      <Clock className="mr-1 h-3 w-3" />
                                      Clock In
                                    </Button>
                                  ) : employee.status === "active" ? (
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => handleClockOut(employee.id)}
                                    >
                                      <Clock className="mr-1 h-3 w-3" />
                                      Clock Out
                                    </Button>
                                  ) : null}
                                  <Button variant="ghost" size="icon-sm">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </div>
                              </td>
                            </motion.tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Shifts Tab */}
          {activeTab === "shifts" && (
            <motion.div
              key="shifts"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {/* Week Navigation */}
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">Weekly Schedule</h3>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon-sm" onClick={() => setCurrentWeek(currentWeek - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-muted-foreground px-2">
                    {currentWeek === 0 ? "This Week" : currentWeek > 0 ? `+${currentWeek} weeks` : `${currentWeek} weeks`}
                  </span>
                  <Button variant="outline" size="icon-sm" onClick={() => setCurrentWeek(currentWeek + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setCurrentWeek(0)}>Today</Button>
                </div>
              </div>

              {/* Shift Cards */}
              <div className="grid gap-4 lg:grid-cols-3">
                {shiftsData.map((shift, index) => (
                  <motion.div
                    key={shift.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card variant="glass" className="p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h4 className="font-semibold text-foreground">{shift.name}</h4>
                          <p className="text-sm text-muted-foreground">{shift.time}</p>
                        </div>
                        <Badge
                          variant={
                            shift.status === "active" ? "success" :
                            shift.status === "upcoming" ? "info" : "glass"
                          }
                        >
                          {shift.status.charAt(0).toUpperCase() + shift.status.slice(1)}
                        </Badge>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-muted-foreground">Staffing Level</span>
                            <span className="text-foreground">{shift.employees} / {shift.capacity}</span>
                          </div>
                          <Progress 
                            value={(shift.employees / shift.capacity) * 100} 
                            className={cn(
                              "h-2",
                              shift.employees / shift.capacity < 0.7 && "[&>div]:bg-warning"
                            )}
                          />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Supervisor</span>
                          <span className="text-foreground">{shift.supervisor}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border">
                        <Button variant="outline" size="sm" className="flex-1">
                          <Users className="mr-2 h-4 w-4" />
                          View Team
                        </Button>
                        <Button variant="default" size="sm" className="flex-1">
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {/* Weekly Calendar Grid */}
              <Card variant="glass" className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-foreground">Week Overview</h4>
                  <Button variant="premium" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Shift
                  </Button>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {weekDays.map((day, i) => (
                    <div key={day} className="text-center">
                      <div className="text-xs text-muted-foreground mb-1">{day}</div>
                      <div className={cn(
                        "text-sm font-medium p-2 rounded-lg",
                        i < 5 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                      )}>
                        {getWeekDates()[i]}
                      </div>
                      <div className="mt-2 space-y-1">
                        {i < 5 && (
                          <>
                            <div className="text-[10px] bg-success/20 text-success rounded px-1 py-0.5">8 AM</div>
                            <div className="text-[10px] bg-info/20 text-info rounded px-1 py-0.5">6 PM</div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          )}

          {/* Training Tab */}
          {activeTab === "training" && (
            <motion.div
              key="training"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">Training Programs</h3>
                <Button variant="premium" size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Program
                </Button>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {trainingData.map((training, index) => (
                  <motion.div
                    key={training.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card variant="glass" className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground">{training.name}</h4>
                            {training.mandatory && (
                              <Badge variant="destructive" className="text-xs">Mandatory</Badge>
                            )}
                          </div>
                          <Badge className={cn("mt-1", trainingTypeConfig[training.type].color)}>
                            {trainingTypeConfig[training.type].label}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Due Date</p>
                          <p className="text-sm font-medium text-foreground">{training.dueDate}</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-muted-foreground">Completion Progress</span>
                            <span className="text-foreground">{training.completed} / {training.enrolled}</span>
                          </div>
                          <Progress 
                            value={(training.completed / training.enrolled) * 100} 
                            className="h-2"
                          />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Enrolled</span>
                          <span className="text-foreground">{training.enrolled} employees</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border">
                        <Button variant="outline" size="sm" className="flex-1">
                          View Details
                        </Button>
                        <Button variant="default" size="sm" className="flex-1">
                          Manage Enrollment
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Safety Tab */}
          {activeTab === "safety" && (
            <motion.div
              key="safety"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="grid gap-4 lg:grid-cols-3">
                {/* Safety Score Card */}
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-foreground">Overall Safety Score</h4>
                    <Shield className="h-5 w-5 text-success" />
                  </div>
                  <div className="text-center">
                    <div className="text-5xl font-bold text-success mb-2">94%</div>
                    <p className="text-sm text-muted-foreground">+2% from last month</p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-border">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-muted-foreground">Days without incident</span>
                      <span className="text-success font-medium">127</span>
                    </div>
                    <Progress value={100} className="h-2 [&>div]:bg-success" />
                  </div>
                </Card>

                {/* Compliance Status */}
                <Card variant="glass" className="p-6">
                  <h4 className="font-semibold text-foreground mb-4">Compliance Status</h4>
                  <div className="space-y-3">
                    {[
                      { name: "HACCP", status: "compliant", expiry: "Jun 2025" },
                      { name: "OSHA", status: "compliant", expiry: "Mar 2025" },
                      { name: "GMP", status: "compliant", expiry: "Aug 2025" },
                      { name: "ISO 22000", status: "pending", expiry: "Review needed" },
                    ].map((item) => (
                      <div key={item.name} className="flex items-center justify-between">
                        <span className="text-sm text-foreground">{item.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{item.expiry}</span>
                          {item.status === "compliant" ? (
                            <Check className="h-4 w-4 text-success" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-warning" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Safety Alerts */}
                <Card variant="glass" className="p-6">
                  <h4 className="font-semibold text-foreground mb-4">Recent Alerts</h4>
                  <div className="space-y-3">
                    {[
                      { type: "warning", message: "PPE check needed for Line 2", time: "2h ago" },
                      { type: "info", message: "Fire drill scheduled Dec 15", time: "1d ago" },
                      { type: "success", message: "Safety audit passed", time: "3d ago" },
                    ].map((alert, i) => (
                      <div key={i} className="flex items-start gap-3 p-2 rounded-lg bg-muted/30">
                        {alert.type === "warning" && <AlertTriangle className="h-4 w-4 text-warning mt-0.5" />}
                        {alert.type === "info" && <Shield className="h-4 w-4 text-info mt-0.5" />}
                        {alert.type === "success" && <Check className="h-4 w-4 text-success mt-0.5" />}
                        <div className="flex-1">
                          <p className="text-sm text-foreground">{alert.message}</p>
                          <p className="text-xs text-muted-foreground">{alert.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              {/* Safety Leaderboard */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Safety Leaderboard</h4>
                <div className="grid gap-3 lg:grid-cols-5">
                  {employees
                    .sort((a, b) => b.safetyScore - a.safetyScore)
                    .slice(0, 5)
                    .map((employee, i) => (
                      <div 
                        key={employee.id} 
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-lg",
                          i === 0 ? "bg-primary/10 border border-primary/30" : "bg-muted/30"
                        )}
                      >
                        <div className="flex items-center justify-center h-8 w-8 rounded-full bg-gradient-primary text-primary-foreground text-sm font-bold">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{employee.name}</p>
                          <p className="text-xs text-muted-foreground">{employee.safetyScore}% score</p>
                        </div>
                        {i === 0 && <Star className="h-5 w-5 text-primary" />}
                      </div>
                    ))}
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Employee Detail Modal */}
        <AnimatePresence>
          {selectedEmployee && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setSelectedEmployee(null)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-lg mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                <Card variant="glass" className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 rounded-full bg-gradient-primary flex items-center justify-center text-xl font-bold text-primary-foreground">
                        {selectedEmployee.name.split(" ").map(n => n[0]).join("")}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-foreground">{selectedEmployee.name}</h3>
                        <p className="text-sm text-muted-foreground">{selectedEmployee.role}</p>
                        <Badge className={cn(statusConfig[selectedEmployee.status].color, "mt-1")}>
                          {statusConfig[selectedEmployee.status].label}
                        </Badge>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={() => setSelectedEmployee(null)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Department</p>
                      <p className="text-sm text-foreground">{selectedEmployee.department}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Shift</p>
                      <p className="text-sm text-foreground capitalize">{selectedEmployee.shift}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Assigned Line</p>
                      <p className="text-sm text-foreground">{selectedEmployee.assignedLine || "Unassigned"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Attendance</p>
                      <p className="text-sm text-foreground">{selectedEmployee.attendance}%</p>
                    </div>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Performance</span>
                        <span className="text-foreground">{selectedEmployee.performance}%</span>
                      </div>
                      <Progress value={selectedEmployee.performance} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Safety Score</span>
                        <span className="text-foreground">{selectedEmployee.safetyScore}%</span>
                      </div>
                      <Progress value={selectedEmployee.safetyScore} className="h-2 [&>div]:bg-success" />
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-xs text-muted-foreground mb-2">Certifications</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedEmployee.certifications.map((cert) => (
                        <Badge key={cert} variant="glass">{cert}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-4 border-t border-border">
                    <Button variant="outline" className="flex-1">
                      <Phone className="mr-2 h-4 w-4" />
                      Call
                    </Button>
                    <Button variant="outline" className="flex-1">
                      <Mail className="mr-2 h-4 w-4" />
                      Email
                    </Button>
                    <Button variant="default" className="flex-1">
                      <Edit2 className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}
