import { useState } from "react";
import { motion } from "framer-motion";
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
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

type Section = "general" | "notifications" | "security" | "system" | "company";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SectionCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <Card className="p-6 border-border/40 bg-card/60 backdrop-blur-sm">
      <div className="flex items-center gap-2 mb-6 pb-4 border-b border-border/50">
        <div className="p-2 rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
      </div>
      <div className="space-y-5">{children}</div>
    </Card>
  );
}

const inputCls = "w-full rounded-lg border border-border bg-background/80 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all";
const selectCls = `${inputCls} appearance-none cursor-pointer`;

export default function Settings() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState<Section>("general");

  // General
  const [companyName, setCompanyName] = useState("FreshFizz Beverages Ltd.");
  const [companyEmail, setCompanyEmail] = useState("admin@freshfizz.com");
  const [companyPhone, setCompanyPhone] = useState("+1-555-0100");
  const [companyAddress, setCompanyAddress] = useState("123 Industrial Ave, Beverton, CA 94000");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [dateFormat, setDateFormat] = useState("DD/MM/YYYY");
  const [currency, setCurrency] = useState("USD");
  const [language, setLanguage] = useState("en-US");

  // Notifications
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [productionAlerts, setProductionAlerts] = useState(true);
  const [maintenanceAlerts, setMaintenanceAlerts] = useState(true);
  const [qualityAlerts, setQualityAlerts] = useState(true);
  const [leaveAlerts, setLeaveAlerts] = useState(true);
  const [financeAlerts, setFinanceAlerts] = useState(true);

  // Security
  const [sessionTimeout, setSessionTimeout] = useState("60");
  const [enforcePasswordChange, setEnforcePasswordChange] = useState(false);
  const [twoFactor, setTwoFactor] = useState(false);

  // System
  const [autoBackup, setAutoBackup] = useState(true);
  const [backupFrequency, setBackupFrequency] = useState("daily");
  const [logRetentionDays, setLogRetentionDays] = useState("90");
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const handleSave = (section: string) => {
    toast.success(`${section} settings saved`, {
      description: "Changes have been applied successfully.",
    });
  };

  const sections: { id: Section; label: string; icon: React.ElementType }[] = [
    { id: "general", label: "General", icon: Globe },
    { id: "company", label: "Company Info", icon: Building2 },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Shield },
    { id: "system", label: "System", icon: Database },
  ];

  const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50",
        checked ? "bg-primary" : "bg-muted"
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform duration-200",
          checked ? "translate-x-6" : "translate-x-1"
        )}
      />
    </button>
  );

  return (
    <MainLayout title="Settings" subtitle="System configuration and preferences">
      <div className="flex gap-6 pb-10">
        {/* Sidebar */}
        <div className="w-56 shrink-0">
          <Card className="p-2 border-border/40 sticky top-6">
            <nav className="space-y-0.5">
              {sections.map(s => (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 text-left",
                    activeSection === s.id
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  )}
                >
                  <s.icon className="h-4 w-4 shrink-0" />
                  {s.label}
                </button>
              ))}
            </nav>
          </Card>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5">
          {activeSection === "general" && (
            <motion.div key="general" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
              <SectionCard title="Regional Settings" icon={Globe}>
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field label="Timezone">
                    <div className="relative">
                      <select className={selectCls} value={timezone} onChange={e => setTimezone(e.target.value)}>
                        <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                        <option value="America/New_York">America/New_York (EST)</option>
                        <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                        <option value="Europe/London">Europe/London (GMT)</option>
                        <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    </div>
                  </Field>
                  <Field label="Date Format">
                    <div className="relative">
                      <select className={selectCls} value={dateFormat} onChange={e => setDateFormat(e.target.value)}>
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    </div>
                  </Field>
                  <Field label="Currency">
                    <div className="relative">
                      <select className={selectCls} value={currency} onChange={e => setCurrency(e.target.value)}>
                        <option value="USD">USD — US Dollar</option>
                        <option value="INR">INR — Indian Rupee</option>
                        <option value="EUR">EUR — Euro</option>
                        <option value="GBP">GBP — British Pound</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    </div>
                  </Field>
                  <Field label="Language">
                    <div className="relative">
                      <select className={selectCls} value={language} onChange={e => setLanguage(e.target.value)}>
                        <option value="en-US">English (US)</option>
                        <option value="en-GB">English (UK)</option>
                        <option value="hi">Hindi</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    </div>
                  </Field>
                </div>
                <div className="flex justify-end pt-2">
                  <Button size="sm" onClick={() => handleSave("General")}><Save className="mr-2 h-4 w-4" />Save Changes</Button>
                </div>
              </SectionCard>

              <SectionCard title="Signed-In As" icon={User}>
                <div className="flex items-center gap-4 p-4 rounded-xl bg-primary/5 border border-primary/10">
                  <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary text-lg">
                    {user?.username?.substring(0, 2).toUpperCase() || "??"}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{user?.username || "—"}</p>
                    <p className="text-xs text-muted-foreground capitalize">{user?.role || "user"} · {user?.email || ""}</p>
                  </div>
                  <Badge variant="success" className="ml-auto">Active</Badge>
                </div>
              </SectionCard>
            </motion.div>
          )}

          {activeSection === "company" && (
            <motion.div key="company" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <SectionCard title="Company Information" icon={Building2}>
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field label="Company Name">
                    <input className={inputCls} value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="e.g. FreshFizz Beverages Ltd." />
                  </Field>
                  <Field label="Contact Email">
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      <input className={`${inputCls} pl-9`} value={companyEmail} onChange={e => setCompanyEmail(e.target.value)} placeholder="admin@company.com" />
                    </div>
                  </Field>
                  <Field label="Phone Number">
                    <div className="relative">
                      <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      <input className={`${inputCls} pl-9`} value={companyPhone} onChange={e => setCompanyPhone(e.target.value)} placeholder="+1-555-0100" />
                    </div>
                  </Field>
                  <Field label="Address">
                    <div className="relative">
                      <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      <input className={`${inputCls} pl-9`} value={companyAddress} onChange={e => setCompanyAddress(e.target.value)} placeholder="123 Main St, City, Country" />
                    </div>
                  </Field>
                </div>
                <div className="flex justify-end pt-2">
                  <Button size="sm" onClick={() => handleSave("Company")}><Save className="mr-2 h-4 w-4" />Save Changes</Button>
                </div>
              </SectionCard>
            </motion.div>
          )}

          {activeSection === "notifications" && (
            <motion.div key="notif" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <SectionCard title="Alert Preferences" icon={Bell}>
                <div className="space-y-4">
                  {[
                    { label: "Email Alerts", hint: "Send email notifications for critical events", value: emailAlerts, set: setEmailAlerts },
                    { label: "Low Stock Alerts", hint: "Notify when inventory falls below threshold", value: lowStockAlerts, set: setLowStockAlerts },
                    { label: "Production Alerts", hint: "Notify on production order status changes", value: productionAlerts, set: setProductionAlerts },
                    { label: "Maintenance Alerts", hint: "Notify on upcoming or overdue maintenance", value: maintenanceAlerts, set: setMaintenanceAlerts },
                    { label: "Quality Control Alerts", hint: "Notify on QC failures or rejections", value: qualityAlerts, set: setQualityAlerts },
                    { label: "Leave Request Alerts", hint: "Notify HR on new or pending leave requests", value: leaveAlerts, set: setLeaveAlerts },
                    { label: "Finance Alerts", hint: "Notify on budget overruns and expense approvals", value: financeAlerts, set: setFinanceAlerts },
                  ].map(item => (
                    <div key={item.label} className="flex items-center justify-between p-3 rounded-lg bg-muted/20 border border-border/40">
                      <div>
                        <p className="text-sm font-medium text-foreground">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.hint}</p>
                      </div>
                      <Toggle checked={item.value} onChange={item.set} />
                    </div>
                  ))}
                </div>
                <div className="flex justify-end pt-2">
                  <Button size="sm" onClick={() => handleSave("Notification")}><Save className="mr-2 h-4 w-4" />Save Preferences</Button>
                </div>
              </SectionCard>
            </motion.div>
          )}

          {activeSection === "security" && (
            <motion.div key="security" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
              <SectionCard title="Authentication & Access" icon={Lock}>
                <Field label="Session Timeout (minutes)" hint="Users will be logged out after this period of inactivity">
                  <input type="number" className={inputCls} value={sessionTimeout} onChange={e => setSessionTimeout(e.target.value)} min={5} max={480} />
                </Field>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/20 border border-border/40">
                  <div>
                    <p className="text-sm font-medium text-foreground">Enforce Periodic Password Change</p>
                    <p className="text-xs text-muted-foreground">Require users to change passwords every 90 days</p>
                  </div>
                  <Toggle checked={enforcePasswordChange} onChange={setEnforcePasswordChange} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/20 border border-border/40">
                  <div>
                    <p className="text-sm font-medium text-foreground">Two-Factor Authentication</p>
                    <p className="text-xs text-muted-foreground">Require OTP for all admin logins</p>
                  </div>
                  <Toggle checked={twoFactor} onChange={setTwoFactor} />
                </div>
                <div className="flex justify-end pt-2">
                  <Button size="sm" onClick={() => handleSave("Security")}><Save className="mr-2 h-4 w-4" />Save Security Settings</Button>
                </div>
              </SectionCard>

              <SectionCard title="JWT Token Info" icon={Shield}>
                <div className="p-4 rounded-lg bg-muted/20 border border-border/40 font-mono text-xs text-muted-foreground space-y-1">
                  <p>Algorithm: <span className="text-foreground font-semibold">HS256</span></p>
                  <p>Access Token Lifetime: <span className="text-foreground font-semibold">60 min</span></p>
                  <p>Refresh Token Lifetime: <span className="text-foreground font-semibold">7 days</span></p>
                </div>
              </SectionCard>
            </motion.div>
          )}

          {activeSection === "system" && (
            <motion.div key="system" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
              <SectionCard title="Database & Backups" icon={Database}>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/20 border border-border/40">
                  <div>
                    <p className="text-sm font-medium text-foreground">Automatic Backups</p>
                    <p className="text-xs text-muted-foreground">Automatically back up the database on schedule</p>
                  </div>
                  <Toggle checked={autoBackup} onChange={setAutoBackup} />
                </div>
                {autoBackup && (
                  <Field label="Backup Frequency">
                    <div className="relative">
                      <select className={selectCls} value={backupFrequency} onChange={e => setBackupFrequency(e.target.value)}>
                        <option value="hourly">Hourly</option>
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    </div>
                  </Field>
                )}
                <Field label="Log Retention (days)" hint="Audit logs older than this will be archived">
                  <input type="number" className={inputCls} value={logRetentionDays} onChange={e => setLogRetentionDays(e.target.value)} min={7} max={730} />
                </Field>
                <div className="flex justify-end pt-2 gap-2">
                  <Button variant="outline" size="sm" onClick={() => toast.info("Backup initiated...")}><RefreshCw className="mr-2 h-4 w-4" />Run Backup Now</Button>
                  <Button size="sm" onClick={() => handleSave("System")}><Save className="mr-2 h-4 w-4" />Save Settings</Button>
                </div>
              </SectionCard>

              <SectionCard title="Maintenance Mode" icon={SettingsIcon}>
                <div className="flex items-center justify-between p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                  <div>
                    <p className="text-sm font-medium text-foreground">Enable Maintenance Mode</p>
                    <p className="text-xs text-muted-foreground">⚠️ This will lock out all non-admin users from the system</p>
                  </div>
                  <Toggle checked={maintenanceMode} onChange={(v) => {
                    setMaintenanceMode(v);
                    if (v) toast.warning("Maintenance mode is now ON — non-admin users are locked out");
                    else toast.success("Maintenance mode disabled");
                  }} />
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  {[
                    { label: "API Server", status: "Online", color: "text-success" },
                    { label: "Database", status: "Connected", color: "text-success" },
                    { label: "File Storage", status: "Available", color: "text-success" },
                  ].map(item => (
                    <div key={item.label} className="p-3 rounded-lg bg-muted/20 border border-border/40 text-center">
                      <CheckCircle className={cn("h-5 w-5 mx-auto mb-1", item.color)} />
                      <p className="text-xs font-medium text-foreground">{item.label}</p>
                      <p className={cn("text-[10px]", item.color)}>{item.status}</p>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </motion.div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
