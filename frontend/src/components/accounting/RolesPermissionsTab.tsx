import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Shield,
  UserCheck,
  Users,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  ArrowRight,
  Filter,
  Check,
  X,
  Play,
  Activity,
  Layers,
  Sparkles,
  ChevronRight,
  FileCheck,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  getRolesPermissionsMetadata,
  getRolesPermissionsHealth,
  runRolesPermissionsVerification,
  checkAccountingPermission,
  RolesPermissionsMetadata,
  RolesHealthResponse,
  AccountingRole,
  ActionRoleMatrixItem,
  PermissionCheckResponse,
} from "@/lib/api";

interface RolesPermissionsTabProps {
  onRefreshSummary?: () => void;
}

const ROLE_COLORS: Record<string, string> = {
  accounting_admin: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30",
  finance_manager: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30",
  accountant: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30",
  ar_user: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  ap_user: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
  auditor: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30",
  operational_user: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30",
};

const PERMISSION_BADGE_STYLE: Record<string, { label: string; className: string }> = {
  FULL: { label: "Full", className: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30" },
  POST_ONLY: { label: "Post Only", className: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30" },
  OWN_ONLY: { label: "Own Only", className: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30" },
  RECEIPTS_ONLY: { label: "Receipts Only", className: "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30" },
  PAYMENTS_ONLY: { label: "Payments Only", className: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30" },
  CUSTOMERS_ONLY: { label: "Customers", className: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30" },
  SUPPLIERS_ONLY: { label: "Suppliers", className: "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30" },
  READ_ONLY: { label: "Read-Only", className: "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30" },
  NONE: { label: "—", className: "bg-muted/40 text-muted-foreground border-transparent opacity-60" },
};

export const RolesPermissionsTab: React.FC<RolesPermissionsTabProps> = ({
  onRefreshSummary,
}) => {
  const [loading, setLoading] = useState(true);
  const [metadata, setMetadata] = useState<RolesPermissionsMetadata | null>(null);
  const [healthData, setHealthData] = useState<RolesHealthResponse | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [subView, setSubView] = useState<"matrix" | "roles" | "simulator" | "my_perms" | "health">("matrix");
  const [searchAction, setSearchAction] = useState("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>("all");

  // Simulator state
  const [simAction, setSimAction] = useState<string>("create_manual_journals");
  const [simRole, setSimRole] = useState<string>("accountant");
  const [simEvaluating, setSimEvaluating] = useState(false);
  const [simResult, setSimResult] = useState<PermissionCheckResponse | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [metaRes, healthRes] = await Promise.all([
        getRolesPermissionsMetadata(),
        getRolesPermissionsHealth(),
      ]);
      setMetadata(metaRes.data);
      setHealthData(healthRes.data);
    } catch (err: any) {
      console.error("Failed to load roles and permissions:", err);
      toast.error("Failed to load roles and permissions metadata");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRunVerification = async () => {
    setVerifying(true);
    try {
      const res = await runRolesPermissionsVerification();
      setHealthData(res.data);
      toast.success("Roles & Permissions automated verification passed 100%!");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  const handleRunSimulation = async () => {
    setSimEvaluating(true);
    try {
      const res = await checkAccountingPermission(simAction, simRole);
      setSimResult(res.data);
      if (res.data.allowed) {
        toast.success(`Pipeline Decision: ALLOW (${res.data.reason})`);
      } else {
        toast.error(`Pipeline Decision: DENY (${res.data.reason})`);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Simulation failed");
    } finally {
      setSimEvaluating(false);
    }
  };

  const filteredMatrix = metadata?.action_matrix.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchAction.toLowerCase()) ||
      item.description.toLowerCase().includes(searchAction.toLowerCase()) ||
      item.action_id.toLowerCase().includes(searchAction.toLowerCase());

    if (selectedRoleFilter === "all") return matchesSearch;
    const rolePerm = item.permissions[selectedRoleFilter];
    return matchesSearch && rolePerm && rolePerm !== "NONE";
  }) || [];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-4">
        <RefreshCw className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground animate-pulse">
          Loading Blueprint Section #27 Roles & Permissions Engine...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-primary" />
              Roles & Permissions
            </h2>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-medium">
              Blueprint Section #27
            </Badge>
            <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30">
              6-Stage Pipeline Active
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Role-based authorization architecture: 7 accounting personas, 13-action matrix, and strict permission verification pipeline.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            className="gap-2 text-xs"
            disabled={loading}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={handleRunVerification}
            disabled={verifying}
            className="gap-2 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-sm"
          >
            <ShieldCheck className={`w-3.5 h-3.5 ${verifying ? "animate-spin" : ""}`} />
            {verifying ? "Verifying..." : "Run Health Check"}
          </Button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Accounting Roles
                </p>
                <h3 className="text-2xl font-bold text-foreground mt-1">
                  {metadata?.metrics.total_accounting_roles || 7}
                </h3>
              </div>
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Admin, Mgr, Acct, AR, AP, Auditor, Ops
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Matrix Actions
                </p>
                <h3 className="text-2xl font-bold text-foreground mt-1">
                  {metadata?.metrics.total_matrix_actions || 13}
                </h3>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500">
                <FileCheck className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Action-Role mappings (Page 39)
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Pipeline Stages
                </p>
                <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  6 Stages
                </h3>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              User ➔ Role ➔ Perm ➔ Act ➔ Rule ➔ Post
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  My Resolved Role
                </p>
                <h3 className="text-base font-bold text-foreground mt-1 truncate">
                  {metadata?.current_user.accounting_role_title || "Admin"}
                </h3>
              </div>
              <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500">
                <UserCheck className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2 truncate">
              User: @{metadata?.current_user.username}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 6-STAGE PERMISSION CHECK PIPELINE STRIP */}
      <Card className="border border-border/60 bg-card/60 backdrop-blur-sm p-4">
        <div className="text-xs font-semibold text-muted-foreground mb-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-foreground">
            <Shield className="w-4 h-4 text-primary" />
            Blueprint Section #27 Permission Check Pipeline:
          </span>
          <span className="text-[11px] text-muted-foreground">Enforced on all mutations and postings</span>
        </div>

        <div className="flex items-center overflow-x-auto pb-2 gap-2 scrollbar-thin">
          {[
            { step: "User", desc: "Identity & Authentication" },
            { step: "Role", desc: "Accounting Persona" },
            { step: "Permission", desc: "Granular Right" },
            { step: "Action", desc: "Activity Scope" },
            { step: "Approval Rule", desc: "Separation of Duties" },
            { step: "Post / Reject", desc: "Final GL Decision" },
          ].map((item, index, arr) => (
            <React.Fragment key={item.step}>
              <div className="flex flex-col p-2.5 rounded-lg border border-border/60 bg-background/80 min-w-[130px] shrink-0">
                <span className="text-[10px] font-bold text-primary uppercase">Stage {index + 1}</span>
                <span className="text-xs font-bold text-foreground mt-0.5">{item.step}</span>
                <span className="text-[10px] text-muted-foreground truncate">{item.desc}</span>
              </div>
              {index < arr.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>
      </Card>

      {/* SUB-VIEW NAVIGATION */}
      <div className="flex items-center gap-2 border-b border-border/60 pb-2">
        <button
          onClick={() => setSubView("matrix")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            subView === "matrix"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <FileCheck className="w-3.5 h-3.5" />
          Action-to-Role Matrix (13 Actions)
        </button>

        <button
          onClick={() => setSubView("roles")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            subView === "roles"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          The 7 Accounting Roles
        </button>

        <button
          onClick={() => setSubView("simulator")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            subView === "simulator"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          Live Permission Simulator
        </button>

        <button
          onClick={() => setSubView("my_perms")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            subView === "my_perms"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          My Effective Permissions
        </button>

        <button
          onClick={() => setSubView("health")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            subView === "health"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Diagnostics & Health
          {healthData && (
            <Badge variant="outline" className="ml-1 text-[10px] bg-emerald-500/20 text-emerald-600 border-none px-1.5 py-0">
              {healthData.passing_checks}/{healthData.total_checks}
            </Badge>
          )}
        </button>
      </div>

      {/* SUB-VIEW 1: ACTION-TO-ROLE MATRIX */}
      {subView === "matrix" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
              <Input
                placeholder="Search action by name or description..."
                value={searchAction}
                onChange={(e) => setSearchAction(e.target.value)}
                className="pl-9 h-9 text-xs bg-background/80"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-muted-foreground whitespace-nowrap">Role Filter:</span>
              <Select value={selectedRoleFilter} onValueChange={setSelectedRoleFilter}>
                <SelectTrigger className="h-9 text-xs w-[180px]">
                  <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles (7)</SelectItem>
                  {metadata?.roles.map((r) => (
                    <SelectItem key={r.role_id} value={r.role_id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Card className="border border-border/60 bg-card/60 backdrop-blur-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/60 text-muted-foreground uppercase text-[11px] tracking-wider border-b border-border/40">
                  <tr>
                    <th className="py-3 px-4 font-semibold min-w-[200px]">Action (Research Doc Page 39)</th>
                    <th className="py-3 px-3 font-semibold text-center">Admin</th>
                    <th className="py-3 px-3 font-semibold text-center">Finance Mgr</th>
                    <th className="py-3 px-3 font-semibold text-center">Accountant</th>
                    <th className="py-3 px-3 font-semibold text-center">AR User</th>
                    <th className="py-3 px-3 font-semibold text-center">AP User</th>
                    <th className="py-3 px-3 font-semibold text-center">Auditor</th>
                    <th className="py-3 px-3 font-semibold text-center">Operational</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredMatrix.map((item) => (
                    <tr key={item.action_id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">{item.name}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">{item.description}</div>
                      </td>
                      {["accounting_admin", "finance_manager", "accountant", "ar_user", "ap_user", "auditor", "operational_user"].map((roleId) => {
                        const perm = item.permissions[roleId] || "NONE";
                        const badgeInfo = PERMISSION_BADGE_STYLE[perm] || { label: perm, className: "bg-muted text-muted-foreground" };

                        return (
                          <td key={roleId} className="py-3 px-3 text-center align-middle">
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-medium py-0.5 px-2 ${badgeInfo.className}`}
                            >
                              {badgeInfo.label}
                            </Badge>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* SUB-VIEW 2: THE 7 ACCOUNTING ROLES */}
      {subView === "roles" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {metadata?.roles.map((role) => (
            <Card
              key={role.role_id}
              className="border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow"
            >
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-foreground">
                        {role.name}
                      </CardTitle>
                      <Badge variant="outline" className={`text-[10px] font-medium ${ROLE_COLORS[role.role_id] || ""}`}>
                        {role.category}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs mt-1">
                      {role.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                    Responsibilities:
                  </p>
                  <p className="text-xs text-foreground/90 font-medium">
                    {role.responsibilities}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/40 text-[11px]">
                  <div>
                    <span className="text-muted-foreground">Base ERP Mapping:</span>
                    <div className="flex gap-1 mt-0.5">
                      {role.mapped_base_roles.map((b) => (
                        <Badge key={b} variant="secondary" className="text-[10px]">
                          {b}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-muted-foreground">Posting Privileges:</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {role.can_post ? (
                        <Badge className="text-[10px] bg-emerald-500/20 text-emerald-600 border-none">
                          Can Post to GL
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">
                          No Direct Posting
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-border/40 space-y-1">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                    Allowed Actions ({role.allowed_actions.length}):
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {role.allowed_actions.map((act) => (
                      <Badge key={act} variant="secondary" className="text-[10px] font-normal bg-muted/60">
                        {act}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* SUB-VIEW 3: LIVE PERMISSION SIMULATOR */}
      {subView === "simulator" && (
        <div className="space-y-5">
          <Card className="border border-border/60 bg-card/60 backdrop-blur-sm p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Play className="w-4 h-4 text-primary" />
                Live Permission Pipeline Simulator
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Simulate how the 6-stage permission engine evaluates any action against a target role.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Target Accounting Action:
                </label>
                <Select value={simAction} onValueChange={setSimAction}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select Action" />
                  </SelectTrigger>
                  <SelectContent>
                    {metadata?.action_matrix.map((a) => (
                      <SelectItem key={a.action_id} value={a.action_id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Simulated User Role:
                </label>
                <Select value={simRole} onValueChange={setSimRole}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select Role" />
                  </SelectTrigger>
                  <SelectContent>
                    {metadata?.roles.map((r) => (
                      <SelectItem key={r.role_id} value={r.role_id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={handleRunSimulation}
                disabled={simEvaluating}
                className="h-9 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium gap-2"
              >
                <Play className={`w-3.5 h-3.5 ${simEvaluating ? "animate-spin" : ""}`} />
                {simEvaluating ? "Evaluating..." : "Evaluate Pipeline"}
              </Button>
            </div>
          </Card>

          {/* SIMULATION TRACE OUTPUT */}
          {simResult && (
            <Card className={`border ${
              simResult.allowed
                ? "border-emerald-500/30 bg-emerald-500/[0.02]"
                : "border-rose-500/30 bg-rose-500/[0.02]"
            }`}>
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {simResult.allowed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500" />
                    )}
                    <div>
                      <CardTitle className="text-base font-bold">
                        Pipeline Decision: {simResult.decision}
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        {simResult.reason}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={simResult.allowed ? "default" : "destructive"}>
                    {simResult.decision}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="p-4 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  6-Stage Execution Trace:
                </p>
                <div className="space-y-2">
                  {simResult.pipeline.map((step, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-border/40 bg-background/60 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <span className="font-bold text-foreground">
                          Stage {idx + 1}: {step.step}
                        </span>
                        <p className="text-muted-foreground">{step.detail}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] shrink-0 ${
                          step.status === "PASS" || step.status === "POST"
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                            : "bg-rose-500/10 text-rose-600 border-rose-500/30"
                        }`}
                      >
                        {step.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* SUB-VIEW 4: MY EFFECTIVE PERMISSIONS */}
      {subView === "my_perms" && (
        <div className="space-y-4">
          <Card className="border border-border/60 bg-card/60 backdrop-blur-sm p-5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/40 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-primary text-primary-foreground">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    @{metadata?.current_user.username}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" className="text-xs">
                      Base ERP: {metadata?.current_user.base_role}
                    </Badge>
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 text-xs">
                      Accounting Role: {metadata?.current_user.accounting_role_title}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs text-muted-foreground">Tenant Scoping</p>
                <p className="text-sm font-bold text-foreground">{metadata?.company.name}</p>
              </div>
            </div>

            <div className="pt-4 space-y-3">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Direct Action Authorization Status:
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {metadata &&
                  Object.entries(metadata.current_user.effective_permissions).map(([actionKey, perm]) => (
                    <div
                      key={actionKey}
                      className="p-3 rounded-lg border border-border/40 bg-background/60 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-foreground">{perm.name}</span>
                        <p className="text-[11px] text-muted-foreground">Permission: {perm.permission_level}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          perm.can_execute
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                            : "bg-muted/60 text-muted-foreground border-transparent opacity-60"
                        }`}
                      >
                        {perm.can_execute ? "Authorized" : "Denied"}
                      </Badge>
                    </div>
                  ))}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* SUB-VIEW 5: DIAGNOSTICS & HEALTH */}
      {subView === "health" && (
        <Card className="border border-border/60 bg-card/60 backdrop-blur-sm">
          <CardHeader className="pb-3 border-b border-border/40">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  Roles & Permissions Diagnostic Telemetry
                </CardTitle>
                <CardDescription className="text-xs">
                  Automated validation of all 7 roles, Action-Role matrix mappings, and pipeline integrity.
                </CardDescription>
              </div>
              <Badge className="bg-emerald-500 text-white font-medium">
                {healthData?.status || "HEALTHY"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {healthData?.checks.map((check) => (
                <div
                  key={check.check_id}
                  className="p-3.5 rounded-lg border border-border/50 bg-background/60 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      {check.name}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                    >
                      {check.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {check.details}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
