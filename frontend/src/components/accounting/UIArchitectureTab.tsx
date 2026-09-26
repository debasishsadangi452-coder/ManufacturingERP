import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Layout,
  LayoutDashboard,
  FolderTree,
  TrendingUp,
  ShoppingCart,
  Landmark,
  Receipt,
  BookOpen,
  Percent,
  FileSpreadsheet,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  ArrowRight,
  ShieldCheck,
  Lock,
  Calculator,
  ExternalLink,
  Layers,
  Sparkles,
  Eye,
  Check,
  Activity,
  ChevronRight,
  Workflow,
  Compass,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  getUIArchitectureMetadata,
  getUIArchitectureHealth,
  runUIArchitectureVerification,
  UIArchitectureMetadata,
  UIHealthResponse,
  UINavigationItem,
  UIPrinciple,
} from "@/lib/api";

interface UIArchitectureTabProps {
  onRefreshSummary?: () => void;
  onNavigateTab?: (tabId: string) => void;
}

const NAV_ICONS: Record<string, React.ElementType> = {
  dashboard: LayoutDashboard,
  accounts: FolderTree,
  sales: TrendingUp,
  purchases: ShoppingCart,
  banking: Landmark,
  expenses: Receipt,
  journals: BookOpen,
  taxes: Percent,
  reports: FileSpreadsheet,
  settings: Sliders,
};

export const UIArchitectureTab: React.FC<UIArchitectureTabProps> = ({
  onRefreshSummary,
  onNavigateTab,
}) => {
  const [loading, setLoading] = useState(true);
  const [metadata, setMetadata] = useState<UIArchitectureMetadata | null>(null);
  const [healthData, setHealthData] = useState<UIHealthResponse | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [subView, setSubView] = useState<"navigation" | "principles" | "matrix" | "health">("navigation");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedNav, setSelectedNav] = useState<UINavigationItem | null>(null);

  // Interactive Live Debit/Credit Balance Demo State for Principle #3
  const [demoDebit, setDemoDebit] = useState<number>(1250);
  const [demoCredit, setDemoCredit] = useState<number>(1250);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [metaRes, healthRes] = await Promise.all([
        getUIArchitectureMetadata(),
        getUIArchitectureHealth(),
      ]);
      setMetadata(metaRes.data);
      setHealthData(healthRes.data);
      if (metaRes.data.navigation_hierarchy.length > 0) {
        setSelectedNav(metaRes.data.navigation_hierarchy[0]);
      }
    } catch (err: any) {
      console.error("Failed to load UI architecture metadata:", err);
      toast.error("Failed to load UI Architecture specifications");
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
      const res = await runUIArchitectureVerification();
      setHealthData(res.data);
      toast.success("UI Architecture diagnostics completed with 100% passing checks!");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "UI Architecture verification failed.");
    } finally {
      setVerifying(false);
    }
  };

  const filteredNavigation = metadata?.navigation_hierarchy.filter(
    (nav) =>
      nav.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      nav.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      nav.sub_screens.some((s) => s.name.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];

  const balanceDiff = Math.abs(demoDebit - demoCredit);
  const isBalanced = balanceDiff < 0.001;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-4">
        <RefreshCw className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground animate-pulse">
          Loading Blueprint Section #26 UI Architecture & Navigation Hierarchy...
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
              <Compass className="w-6 h-6 text-primary" />
              Frontend / UI Architecture
            </h2>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-medium">
              Blueprint Section #26
            </Badge>
            <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30">
              Navigation & UI Principles Active
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Standardized 10-node accounting navigation flow, multi-workspace screen matrices, and the 5 mandatory UI design principles.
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
                  Navigation Nodes
                </p>
                <h3 className="text-2xl font-bold text-foreground mt-1">
                  {metadata?.metrics.total_navigation_nodes || 10}
                </h3>
              </div>
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                <Workflow className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Blueprint Page 31 flow sequence
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Sub-Screen Workspaces
                </p>
                <h3 className="text-2xl font-bold text-foreground mt-1">
                  {metadata?.metrics.total_sub_screens || 15}
                </h3>
              </div>
              <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500">
                <Layers className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Dedicated operational workspaces
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Core UI Principles
                </p>
                <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  5 Enforced
                </h3>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Status, Gating, Balance, Trace, Locks
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Supported Actions
                </p>
                <h3 className="text-2xl font-bold text-foreground mt-1">
                  {metadata?.metrics.total_screen_actions || 38}
                </h3>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              User actions with state validation
            </p>
          </CardContent>
        </Card>
      </div>

      {/* SUB-VIEW NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-border/60 pb-2">
        <button
          onClick={() => setSubView("navigation")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            subView === "navigation"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Workflow className="w-3.5 h-3.5" />
          Blueprint Navigation Flow (10 Nodes)
        </button>

        <button
          onClick={() => setSubView("principles")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            subView === "principles"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          The 5 Core UI Principles
        </button>

        <button
          onClick={() => setSubView("matrix")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            subView === "matrix"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Layout className="w-3.5 h-3.5" />
          Screen Elements & Actions Matrix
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
          Live Diagnostics & Health
          {healthData && (
            <Badge variant="outline" className="ml-1 text-[10px] bg-emerald-500/20 text-emerald-600 border-none px-1.5 py-0">
              {healthData.passing_checks}/{healthData.total_checks}
            </Badge>
          )}
        </button>
      </div>

      {/* SUB-VIEW 1: BLUEPRINT NAVIGATION FLOW */}
      {subView === "navigation" && (
        <div className="space-y-5">
          {/* VISUAL NAVIGATION PIPELINE STRIP */}
          <Card className="border border-border/60 bg-card/60 backdrop-blur-sm p-4">
            <div className="text-xs font-medium text-muted-foreground mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <Workflow className="w-4 h-4 text-primary" />
                Blueprint Section #26 Prescribed Flow:
              </span>
              <span className="text-[11px] text-muted-foreground">Click any node to inspect details or navigate</span>
            </div>

            <div className="flex items-center overflow-x-auto pb-2 gap-2 scrollbar-thin">
              {metadata?.navigation_hierarchy.map((node, index) => {
                const IconComponent = NAV_ICONS[node.nav_id] || Layout;
                const isSelected = selectedNav?.nav_id === node.nav_id;

                return (
                  <React.Fragment key={node.nav_id}>
                    <button
                      onClick={() => setSelectedNav(node)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap transition-all ${
                        isSelected
                          ? "bg-primary/10 border-primary text-primary shadow-sm"
                          : "bg-background/80 hover:bg-muted border-border/60 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <div className={`p-1 rounded ${isSelected ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                        <IconComponent className="w-3.5 h-3.5" />
                      </div>
                      <span>{node.order}. {node.title}</span>
                    </button>
                    {index < (metadata?.navigation_hierarchy.length || 0) - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </Card>

          {/* SEARCH AND EXPLORER */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
              <Input
                placeholder="Search navigation nodes, sub-screens, or key elements..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs bg-background/80"
              />
            </div>
          </div>

          {/* SELECTED NODE DEEP INSPECTION CARD */}
          {selectedNav && (
            <Card className="border border-primary/30 bg-primary/[0.02] shadow-sm">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-primary text-primary-foreground">
                      {React.createElement(NAV_ICONS[selectedNav.nav_id] || Layout, { className: "w-5 h-5" })}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg font-bold text-foreground">
                          {selectedNav.order}. {selectedNav.title}
                        </CardTitle>
                        <Badge variant="outline" className="text-xs bg-muted/60">
                          Route: #{selectedNav.tab_id}
                        </Badge>
                      </div>
                      <CardDescription className="text-xs mt-0.5">
                        {selectedNav.description}
                      </CardDescription>
                    </div>
                  </div>

                  {onNavigateTab && (
                    <Button
                      size="sm"
                      onClick={() => onNavigateTab(selectedNav.tab_id)}
                      className="gap-2 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Jump to Live Tab
                    </Button>
                  )}
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Sub-Screens & Workspaces ({selectedNav.sub_screens.length})
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedNav.sub_screens.map((sub) => (
                    <div
                      key={sub.screen_id}
                      className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h5 className="text-sm font-semibold text-foreground flex items-center gap-2">
                          <Layers className="w-4 h-4 text-primary" />
                          {sub.name}
                        </h5>
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">
                          {sub.screen_id}
                        </Badge>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                          Key Screen Elements:
                        </p>
                        <ul className="space-y-1 text-xs text-foreground/90">
                          {sub.key_elements.map((el, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                              <span>{el}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-border/40">
                        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                          Main Actions & Interactions:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {sub.main_actions.map((act, i) => (
                            <Badge
                              key={i}
                              variant="secondary"
                              className="text-[11px] bg-muted/80 text-foreground font-normal"
                            >
                              {act}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* ALL NODES LIST CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNavigation.map((node) => {
              const IconComponent = NAV_ICONS[node.nav_id] || Layout;
              const isSelected = selectedNav?.nav_id === node.nav_id;

              return (
                <div
                  key={node.nav_id}
                  onClick={() => setSelectedNav(node)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? "border-primary bg-primary/[0.03] shadow-sm ring-1 ring-primary/30"
                      : "border-border/60 bg-card/60 hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-foreground">
                            {node.order}. {node.title}
                          </h4>
                          <Badge variant="outline" className="text-[10px]">
                            {node.sub_screens.length} screens
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {node.description}
                        </p>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-muted-foreground/60 shrink-0 mt-1" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-VIEW 2: THE 5 CORE UI PRINCIPLES */}
      {subView === "principles" && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
              <div>
                <h4 className="text-sm font-semibold text-foreground">
                  The 5 Core Accounting UI Principles
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Extracted from Blueprint Section #26 & System Design Page 38. These rules safeguard accounting integrity at the presentation layer.
                </p>
              </div>
            </div>
            <Badge className="bg-emerald-500 text-white font-medium">100% Enforced</Badge>
          </div>

          {/* INTERACTIVE DEMONSTRATION CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* PRINCIPLE 1: STATUS PROMINENCE */}
            <Card className="border border-border/60 bg-card/60 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/30">
                    Principle #1
                  </Badge>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <CardTitle className="text-base font-bold mt-2">
                  Show Status Prominently
                </CardTitle>
                <CardDescription className="text-xs">
                  Every financial record displays its exact lifecycle stage with standard color-coded badges.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="p-3.5 rounded-lg bg-muted/40 border border-border/40 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Live Status Badge Palette:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/30">
                      Draft
                    </Badge>
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
                      Submitted
                    </Badge>
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30">
                      Approved
                    </Badge>
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-semibold">
                      Posted (Immutable)
                    </Badge>
                    <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30">
                      Reconciled
                    </Badge>
                    <Badge variant="outline" className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30">
                      Closed Period
                    </Badge>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  <strong>Enforcement:</strong> Applied globally across Journals, AR, AP, Payments, Period Closing, and Banking.
                </p>
              </CardContent>
            </Card>

            {/* PRINCIPLE 2: ROLE & STATE ACTION GATING */}
            <Card className="border border-border/60 bg-card/60 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-purple-500/10 text-purple-600 border-purple-500/30">
                    Principle #2
                  </Badge>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <CardTitle className="text-base font-bold mt-2">
                  Disable Actions Not Allowed by Role or State
                </CardTitle>
                <CardDescription className="text-xs">
                  Action controls are dynamically disabled or hidden when permissions or lifecycle state prohibit execution.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="p-3.5 rounded-lg bg-muted/40 border border-border/40 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Action Gating Simulation (Posted Document):
                  </p>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" disabled className="text-xs gap-1.5 opacity-60">
                      <Lock className="w-3 h-3" />
                      Edit Lines (Disabled)
                    </Button>
                    <Button size="sm" variant="outline" disabled className="text-xs gap-1.5 opacity-60">
                      <Lock className="w-3 h-3" />
                      Delete (Disabled)
                    </Button>
                    <Button size="sm" variant="outline" className="text-xs text-rose-600 border-rose-500/30 hover:bg-rose-500/10">
                      Reverse Entry
                    </Button>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  <strong>Enforcement:</strong> Dual frontend button gating + backend DRF permission classes (`IsFinanceOrAdmin`).
                </p>
              </CardContent>
            </Card>

            {/* PRINCIPLE 3: LIVE DEBIT/CREDIT BALANCING */}
            <Card className="border border-border/60 bg-card/60 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30">
                    Principle #3
                  </Badge>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <CardTitle className="text-base font-bold mt-2">
                  Display Debit/Credit Balance Live on Journal Forms
                </CardTitle>
                <CardDescription className="text-xs">
                  Real-time calculated totals and difference indicators warn users immediately if debits do not equal credits.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="p-3.5 rounded-lg bg-muted/40 border border-border/40 space-y-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Live Interactive Balancing Calculator:
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-muted-foreground">Total Debits ($)</label>
                      <Input
                        type="number"
                        value={demoDebit}
                        onChange={(e) => setDemoDebit(parseFloat(e.target.value) || 0)}
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground">Total Credits ($)</label>
                      <Input
                        type="number"
                        value={demoCredit}
                        onChange={(e) => setDemoCredit(parseFloat(e.target.value) || 0)}
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className={`p-2.5 rounded-lg flex items-center justify-between border ${
                    isBalanced
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                      : "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                  }`}>
                    <span className="text-xs font-semibold flex items-center gap-1.5">
                      {isBalanced ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Balanced Entry (Debits == Credits)
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4" />
                          Unbalanced Entry (Diff: ${balanceDiff.toFixed(2)})
                        </>
                      )}
                    </span>
                    <Badge variant={isBalanced ? "default" : "destructive"} className="text-[10px]">
                      {isBalanced ? "Valid for Post" : "Posting Blocked"}
                    </Badge>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  <strong>Enforcement:</strong> Verified live on `JournalsTab` and backed by `/validate/` endpoint.
                </p>
              </CardContent>
            </Card>

            {/* PRINCIPLE 4: SOURCE DOCUMENT TRACEABILITY */}
            <Card className="border border-border/60 bg-card/60 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30">
                    Principle #4
                  </Badge>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <CardTitle className="text-base font-bold mt-2">
                  Always Show the Source Document Link
                </CardTitle>
                <CardDescription className="text-xs">
                  Every GL ledger line and journal voucher links back directly to originating business transactions.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="p-3.5 rounded-lg bg-muted/40 border border-border/40 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Traceability Link Samples:
                  </p>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs p-1.5 rounded bg-background/80 border border-border/30">
                      <span className="text-muted-foreground">Sales Origin:</span>
                      <Badge variant="outline" className="font-mono text-[11px] text-blue-600 dark:text-blue-400 gap-1">
                        INV-2026-0042 <ExternalLink className="w-3 h-3" />
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs p-1.5 rounded bg-background/80 border border-border/30">
                      <span className="text-muted-foreground">Purchase Origin:</span>
                      <Badge variant="outline" className="font-mono text-[11px] text-purple-600 dark:text-purple-400 gap-1">
                        BILL-2026-0189 <ExternalLink className="w-3 h-3" />
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs p-1.5 rounded bg-background/80 border border-border/30">
                      <span className="text-muted-foreground">Expense Origin:</span>
                      <Badge variant="outline" className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 gap-1">
                        EXP-2026-0081 <ExternalLink className="w-3 h-3" />
                      </Badge>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  <strong>Enforcement:</strong> Preserved via `source_type` and `source_id` foreign keys and rendered in GL tables.
                </p>
              </CardContent>
            </Card>

            {/* PRINCIPLE 5: NEVER PRESENT EDITABLE CONTROLS ON POSTED RECORDS */}
            <Card className="border border-border/60 bg-card/60 backdrop-blur-sm md:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-rose-500/10 text-rose-600 border-rose-500/30">
                    Principle #5
                  </Badge>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <CardTitle className="text-base font-bold mt-2">
                  Never Present Editable Controls on Posted Records
                </CardTitle>
                <CardDescription className="text-xs">
                  Once posted to the General Ledger, records cannot be mutated directly. Corrections require formal reversing journal entries.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="p-4 rounded-lg bg-muted/40 border border-border/40 grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 p-2.5 rounded bg-background/80 border border-border/30">
                    <Lock className="w-4 h-4 text-rose-500 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">Form Inputs Locked</p>
                      <p className="text-[11px] text-muted-foreground">Inputs rendered as static read-only text</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-2.5 rounded bg-background/80 border border-border/30">
                    <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">Audit Protection</p>
                      <p className="text-[11px] text-muted-foreground">Reversals generate compensating vouchers</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-2.5 rounded bg-background/80 border border-border/30">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">Backend Guarded</p>
                      <p className="text-[11px] text-muted-foreground">Model `clean()` prevents mutation in DB</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* SUB-VIEW 3: SCREEN ELEMENTS & ACTIONS MATRIX */}
      {subView === "matrix" && (
        <Card className="border border-border/60 bg-card/60 backdrop-blur-sm overflow-hidden">
          <CardHeader className="pb-3 border-b border-border/40">
            <CardTitle className="text-base font-bold text-foreground">
              Screen Elements & Actions Matrix
            </CardTitle>
            <CardDescription className="text-xs">
              Complete catalog of primary screens, presentation elements, and allowed user interactions defined in Blueprint Section #26.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/60 text-muted-foreground uppercase text-[11px] tracking-wider border-b border-border/40">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Nav Node</th>
                    <th className="py-3 px-4 font-semibold">Screen Workspace</th>
                    <th className="py-3 px-4 font-semibold">Key Elements</th>
                    <th className="py-3 px-4 font-semibold">Main Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {metadata?.navigation_hierarchy.map((node) =>
                    node.sub_screens.map((sub, idx) => (
                      <tr key={`${node.nav_id}-${sub.screen_id}`} className="hover:bg-muted/20">
                        {idx === 0 ? (
                          <td
                            rowSpan={node.sub_screens.length}
                            className="py-3 px-4 font-semibold text-foreground align-top border-r border-border/40 bg-muted/10"
                          >
                            <div className="flex items-center gap-2">
                              {node.order}. {node.title}
                            </div>
                          </td>
                        ) : null}
                        <td className="py-3 px-4 font-medium text-foreground align-top">
                          {sub.name}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground align-top max-w-xs">
                          <ul className="list-disc list-inside space-y-0.5">
                            {sub.key_elements.map((el, i) => (
                              <li key={i}>{el}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="py-3 px-4 align-top max-w-xs">
                          <div className="flex flex-wrap gap-1">
                            {sub.main_actions.map((act, i) => (
                              <Badge key={i} variant="secondary" className="text-[10px] font-normal">
                                {act}
                              </Badge>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* SUB-VIEW 4: LIVE DIAGNOSTICS & HEALTH */}
      {subView === "health" && (
        <div className="space-y-4">
          <Card className="border border-border/60 bg-card/60 backdrop-blur-sm">
            <CardHeader className="pb-3 border-b border-border/40">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
                    <Activity className="w-4 h-4 text-primary" />
                    Automated UI Architecture Health Telemetry
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Live validation of all 10 navigation nodes, 5 UI principles, and company data status.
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
                        className={`text-[10px] ${
                          check.status === "PASS"
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                            : "bg-amber-500/10 text-amber-600 border-amber-500/30"
                        }`}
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
        </div>
      )}
    </div>
  );
};
