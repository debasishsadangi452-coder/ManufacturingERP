import React, { useState, useEffect } from "react";
import {
  Network,
  Layers,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Search,
  ArrowRight,
  Server,
  FileCode,
  Terminal,
  Lock,
  Workflow,
  Sparkles,
  KeyRound,
  Database,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  getAPIArchitectureMetadata,
  getAPIArchitectureHealth,
  runAPIArchitectureVerification,
  APIArchitectureMetadata,
  APIHealthResponse,
  APICategory,
  APIEndpointItem,
} from "@/lib/api";

interface APIArchitectureTabProps {
  onRefreshSummary?: () => void;
}

export const APIArchitectureTab: React.FC<APIArchitectureTabProps> = ({
  onRefreshSummary,
}) => {
  const [metadata, setMetadata] = useState<APIArchitectureMetadata | null>(null);
  const [health, setHealth] = useState<APIHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [subTab, setSubTab] = useState<"categories" | "layering" | "concerns" | "health">("categories");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [metaRes, healthRes] = await Promise.all([
        getAPIArchitectureMetadata(),
        getAPIArchitectureHealth(),
      ]);
      setMetadata(metaRes.data);
      setHealth(healthRes.data);
    } catch (err: any) {
      console.error("Failed to load API architecture metadata:", err);
      setError(err?.response?.data?.error || "Failed to load API architecture data.");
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
      const res = await runAPIArchitectureVerification();
      setHealth(res.data);
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      console.error("Verification failed:", err);
    } finally {
      setVerifying(false);
    }
  };

  // Flattened endpoints with category tagging
  const allEndpoints = (metadata?.categories || []).flatMap((cat: APICategory) =>
    cat.endpoints.map((ep: APIEndpointItem) => ({
      ...ep,
      category_id: cat.category_id,
      category_name: cat.name,
    }))
  );

  const filteredEndpoints = allEndpoints.filter((ep) => {
    const matchesCategory = selectedCategory === "all" || ep.category_id === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      ep.url.toLowerCase().includes(q) ||
      ep.purpose.toLowerCase().includes(q) ||
      ep.method.toLowerCase().includes(q) ||
      ep.service_layer.toLowerCase().includes(q) ||
      ep.category_name.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const getMethodBadgeClass = (method: string) => {
    if (method.includes("GET")) return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20";
    if (method.includes("POST")) return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
    if (method.includes("PATCH") || method.includes("PUT")) return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
    if (method.includes("DELETE")) return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
    return "bg-muted text-muted-foreground border-border";
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading API Architecture registry & specifications...</p>
      </div>
    );
  }

  if (error || !metadata) {
    return (
      <Card className="border-destructive/40 bg-destructive/5 m-4">
        <CardContent className="pt-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-destructive" />
            <div>
              <p className="font-semibold text-destructive">API Architecture Unavailable</p>
              <p className="text-sm text-muted-foreground">{error || "Could not retrieve API information."}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Network className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">API Architecture</h2>
                <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5 text-xs font-semibold">
                  Section #25
                </Badge>
                {health?.status === "HEALTHY" ? (
                  <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-xs font-semibold gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Architecture HEALTHY
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/10 text-xs font-semibold gap-1">
                    <XCircle className="h-3 w-3" /> Diagnostics Failed
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Authoritative 11-category endpoint registry, layered service architecture, transaction atomicity, and role-based API health diagnostics.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={loading || verifying}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={handleRunVerification}
            disabled={verifying}
            className="gap-1.5"
          >
            <ShieldCheck className={`h-4 w-4 ${verifying ? "animate-spin" : ""}`} />
            {verifying ? "Running Diagnostics..." : "Run API Diagnostics"}
          </Button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Endpoint Domains</span>
              <Workflow className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {metadata.summary.total_categories} Categories
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground">
              Across all accounting modules
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Documented Endpoints</span>
              <FileCode className="h-4 w-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {metadata.summary.total_documented_endpoints} Routes
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground">
              Scoped to {metadata.tenant.company_name}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Architecture Pattern</span>
              <Layers className="h-4 w-4 text-blue-500" />
            </CardDescription>
            <CardTitle className="text-base font-semibold text-foreground">
              Layered Service REST
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground">
              View → Serializer → Service → Model
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Architectural Health</span>
              <ShieldCheck className="h-4 w-4 text-purple-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {health?.passing_checks || 0} / {health?.total_checks || 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground">
              {health?.overall_errors === 0 ? "All concerns verified" : `${health?.overall_errors} concerns flagged`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-border pb-px overflow-x-auto">
        {[
          { id: "categories", label: `Endpoint Registry (${allEndpoints.length})`, icon: Network },
          { id: "layering", label: "Layered Architecture", icon: Layers },
          { id: "concerns", label: "Architectural Concerns (8)", icon: ShieldCheck },
          { id: "health", label: "Live Diagnostics", icon: CheckCircle2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium transition-all relative border-b-2 -mb-px whitespace-nowrap ${
                isActive
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: ENDPOINT REGISTRY */}
      {subTab === "categories" && (
        <div className="space-y-4">
          {/* Category Filter Pills & Search */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
                className="h-7 text-xs px-3"
              >
                All Domains ({allEndpoints.length})
              </Button>
              {metadata.categories.map((cat) => (
                <Button
                  key={cat.category_id}
                  variant={selectedCategory === cat.category_id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(cat.category_id)}
                  className="h-7 text-xs px-2.5 whitespace-nowrap"
                >
                  {cat.name} ({cat.endpoints.length})
                </Button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search endpoint path, method, service..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 text-xs"
                />
              </div>
              <div className="text-xs text-muted-foreground">
                Showing {filteredEndpoints.length} of {allEndpoints.length} endpoints
              </div>
            </div>
          </div>

          {/* Endpoints Table */}
          <div className="rounded-lg border border-border/70 overflow-hidden bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 text-muted-foreground font-semibold border-b border-border/70 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Method & Path</th>
                    <th className="py-3 px-4">Domain Category</th>
                    <th className="py-3 px-4">Functional Purpose</th>
                    <th className="py-3 px-4">Permissions</th>
                    <th className="py-3 px-4">Service Layer Handler</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredEndpoints.map((ep, idx) => (
                    <tr key={idx} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={`font-mono text-[10px] font-bold py-0.5 px-1.5 ${getMethodBadgeClass(ep.method)}`}>
                            {ep.method}
                          </Badge>
                          <span className="text-foreground font-semibold">{ep.url}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge variant="outline" className="text-[11px] bg-muted/60 text-muted-foreground">
                          {ep.category_name}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground max-w-xs">{ep.purpose}</td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                        <span className="text-primary font-semibold">{ep.permissions}</span>
                      </td>
                      <td className="py-3 px-4 max-w-xs font-mono text-[11px] text-muted-foreground">
                        {ep.service_layer}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-semibold">
                          {ep.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {filteredEndpoints.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground text-sm">
                        No endpoints match the filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: LAYERED ARCHITECTURE */}
      {subTab === "layering" && (
        <div className="space-y-6">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold tracking-tight">Layered Backend Architecture (Figure 24, Page 37)</h3>
            <p className="text-xs text-muted-foreground">
              {metadata.layered_architecture.principle}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {metadata.layered_architecture.layers.map((layer) => (
              <Card key={layer.layer_number} className="border-border/60 shadow-sm overflow-hidden">
                <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold font-mono">
                        {layer.layer_number}
                      </div>
                      {layer.name}
                    </CardTitle>
                    <Badge variant="outline" className="text-xs font-mono uppercase bg-background">
                      Layer #{layer.layer_number}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-foreground uppercase tracking-wider text-[11px]">
                      Responsibilities
                    </p>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {layer.responsibilities.map((r, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-foreground uppercase tracking-wider text-[11px]">
                      Core Modules & Components
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {layer.components.map((c, i) => (
                        <span
                          key={i}
                          className="font-mono text-[11px] px-2 py-1 rounded bg-muted text-foreground border border-border/50"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: ARCHITECTURAL CONCERNS */}
      {subTab === "concerns" && (
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold tracking-tight">8 Core Architectural Concerns (Blueprint Research Page 37)</h3>
            <p className="text-xs text-muted-foreground">
              Universal patterns governing security, transaction isolation, validation, and error reporting across every endpoint.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {metadata.concerns.map((concern) => (
              <Card key={concern.concern_id} className="border-border/60 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-500" />
                      {concern.name}
                    </CardTitle>
                    <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-semibold">
                      {concern.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-muted-foreground">{concern.description}</p>
                  <div className="p-2 rounded bg-muted/60 font-mono text-[11px] text-foreground border border-border/40">
                    <span className="text-muted-foreground">Implementation: </span>
                    {concern.implementation}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: LIVE DIAGNOSTICS */}
      {subTab === "health" && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl border border-border/60 bg-muted/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <h3 className="text-sm font-bold">API Architectural Health Verification</h3>
                {health?.status === "HEALTHY" ? (
                  <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs">ALL 8 CONCERNS PASSED</Badge>
                ) : (
                  <Badge variant="destructive" className="text-xs">ISSUES DETECTED</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Last executed: {health?.timestamp ? new Date(health.timestamp).toLocaleString() : "Never"}
              </p>
            </div>
            <Button
              size="sm"
              onClick={handleRunVerification}
              disabled={verifying}
              className="gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${verifying ? "animate-spin" : ""}`} />
              {verifying ? "Executing Health Checks..." : "Rerun API Health Check"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(health?.checks || []).map((chk) => {
              const isPass = chk.status === "PASS";
              const isWarn = chk.status === "WARN";
              return (
                <Card
                  key={chk.check_id}
                  className={`border shadow-sm transition-all ${
                    isPass
                      ? "border-border/60"
                      : isWarn
                      ? "border-amber-500/40 bg-amber-500/5"
                      : "border-destructive/40 bg-destructive/5"
                  }`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        {isPass ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : isWarn ? (
                          <AlertTriangle className="h-4 w-4 text-amber-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-destructive" />
                        )}
                        {chk.name}
                      </CardTitle>
                      <Badge
                        variant="outline"
                        className={`text-xs font-semibold ${
                          isPass
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                            : isWarn
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                            : "bg-destructive/10 text-destructive border-destructive/20"
                        }`}
                      >
                        {chk.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    <p>{chk.details}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default APIArchitectureTab;
