import React, { useState, useEffect } from "react";
import {
  Database,
  Layers,
  Network,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Search,
  ArrowRight,
  Server,
  FileCheck2,
  Table,
  Cpu,
  BadgeAlert,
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
  getDatabaseArchitectureMetadata,
  getDatabaseIntegrity,
  runDatabaseIntegrityVerification,
  DatabaseArchitectureMetadata,
  DatabaseIntegrityResponse,
  DatabaseEntityCatalogItem,
} from "@/lib/api";

interface DatabaseArchitectureTabProps {
  onRefreshSummary?: () => void;
}

export const DatabaseArchitectureTab: React.FC<DatabaseArchitectureTabProps> = ({
  onRefreshSummary,
}) => {
  const [metadata, setMetadata] = useState<DatabaseArchitectureMetadata | null>(null);
  const [integrity, setIntegrity] = useState<DatabaseIntegrityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [subTab, setSubTab] = useState<"catalog" | "erd" | "cross_domain" | "rules" | "integrity">("catalog");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [metaRes, integrityRes] = await Promise.all([
        getDatabaseArchitectureMetadata(),
        getDatabaseIntegrity(),
      ]);
      setMetadata(metaRes.data);
      setIntegrity(integrityRes.data);
    } catch (err: any) {
      console.error("Failed to load database architecture metadata:", err);
      setError(err?.response?.data?.error || "Failed to load database architecture data.");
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
      const res = await runDatabaseIntegrityVerification();
      setIntegrity(res.data);
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      console.error("Integrity check failed:", err);
    } finally {
      setVerifying(false);
    }
  };

  const filteredEntities = (metadata?.entities || []).filter((item: DatabaseEntityCatalogItem) => {
    const q = searchQuery.toLowerCase();
    return (
      item.entity.toLowerCase().includes(q) ||
      item.purpose.toLowerCase().includes(q) ||
      item.django_model.toLowerCase().includes(q) ||
      item.table_name.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading Database Architecture registry & schema metadata...</p>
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
              <p className="font-semibold text-destructive">Database Architecture Unavailable</p>
              <p className="text-sm text-muted-foreground">{error || "Could not retrieve schema information."}</p>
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
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">Database Architecture</h2>
                <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5 text-xs font-semibold">
                  Section #24
                </Badge>
                {integrity?.status === "HEALTHY" ? (
                  <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-xs font-semibold gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Integrity HEALTHY
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/10 text-xs font-semibold gap-1">
                    <XCircle className="h-3 w-3" /> Issues Detected
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Authoritative 18-entity schema registry, relational ERD flows, cross-domain mappings, and live tenant integrity diagnostics.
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
            {verifying ? "Verifying..." : "Run Integrity Diagnostic"}
          </Button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Logical Entities</span>
              <Table className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {metadata.summary.total_logical_entities} Core Models
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground">
              {metadata.summary.total_active_tables} active database tables
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Total Tenant Records</span>
              <Layers className="h-4 w-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {metadata.summary.total_accounting_records.toLocaleString()}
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
              <span>Tenant Isolation</span>
              <ShieldCheck className="h-4 w-4 text-blue-500" />
            </CardDescription>
            <CardTitle className="text-base font-semibold text-foreground">
              Strict Multi-Tenancy
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground">
              100% tables company-scoped via FK
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Integrity Checks</span>
              <FileCheck2 className="h-4 w-4 text-purple-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {integrity?.passing_checks || 0} / {integrity?.total_checks || 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground">
              {integrity?.overall_errors === 0 ? "0 anomalies detected" : `${integrity?.overall_errors} anomalies found`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-border pb-px overflow-x-auto">
        {[
          { id: "catalog", label: `Entity Catalog (${metadata.entities.length})`, icon: Table },
          { id: "erd", label: "ERD & Relational Flows", icon: Network },
          { id: "cross_domain", label: "Cross-Domain Links", icon: Cpu },
          { id: "rules", label: "Data Design Rules", icon: ShieldCheck },
          { id: "integrity", label: "Live Diagnostics", icon: CheckCircle2 },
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

      {/* SUB-TAB 1: ENTITY CATALOG */}
      {subTab === "catalog" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search entities, tables, fields..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 text-xs"
              />
            </div>
            <div className="text-xs text-muted-foreground">
              Showing {filteredEntities.length} of {metadata.entities.length} entities
            </div>
          </div>

          <div className="rounded-lg border border-border/70 overflow-hidden bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 text-muted-foreground font-semibold border-b border-border/70 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Logical Entity</th>
                    <th className="py-3 px-4">Purpose (Blueprint #24)</th>
                    <th className="py-3 px-4">Django Model & DB Table</th>
                    <th className="py-3 px-4">Key Fields</th>
                    <th className="py-3 px-4">Relationships</th>
                    <th className="py-3 px-4 text-right">Tenant Records</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredEntities.map((item, idx) => (
                    <tr key={idx} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-semibold text-foreground whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-primary">{item.entity}</span>
                          {item.is_tenant_root && (
                            <Badge variant="outline" className="text-[10px] py-0 px-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">
                              Tenant Root
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground max-w-xs">{item.purpose}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono text-foreground">{item.django_model}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">{item.table_name}</div>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="flex flex-wrap gap-1">
                          {item.key_fields.map((f, i) => (
                            <span
                              key={i}
                              className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/40"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground max-w-xs font-mono text-[11px]">
                        {item.relationships}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className="font-mono text-xs px-2 py-0.5 bg-primary/5 text-primary border-primary/20"
                        >
                          {item.count.toLocaleString()}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {filteredEntities.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground text-sm">
                        No entities found matching "{searchQuery}".
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ERD & RELATIONAL FLOWS */}
      {subTab === "erd" && (
        <div className="space-y-6">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold tracking-tight">Core Entity Relationship Flows (Blueprint #24, Page 29)</h3>
            <p className="text-xs text-muted-foreground">
              Formal transactional flow hierarchies ensuring mathematical and subledger consistency across General Ledger, AR, and AP.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {metadata.erd_flows.map((flow) => (
              <Card key={flow.id} className="border-border/60 shadow-sm overflow-hidden">
                <CardHeader className="bg-muted/30 pb-3 border-b border-border/50">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Network className="h-4 w-4 text-primary" />
                      {flow.name}
                    </CardTitle>
                    <Badge variant="outline" className="text-xs font-mono uppercase bg-background">
                      {flow.flow_type}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">{flow.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 py-2">
                    {flow.steps.map((step, idx) => (
                      <React.Fragment key={idx}>
                        <div className="flex flex-col items-center justify-center p-3 rounded-lg border border-border/70 bg-card shadow-xs min-w-[130px] text-center">
                          <span className="font-semibold text-xs text-foreground font-mono">{step.entity}</span>
                          <span className="text-[10px] text-muted-foreground mt-0.5">{step.role}</span>
                        </div>
                        {step.arrow && (
                          <div className="flex items-center text-primary font-bold px-1">
                            <ArrowRight className="h-4 w-4" />
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CROSS-DOMAIN RELATIONSHIPS */}
      {subTab === "cross_domain" && (
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold tracking-tight">Cross-Domain Relationships & Cardinalities</h3>
            <p className="text-xs text-muted-foreground">
              Formal cross-module foreign key constraints connecting operational ERP domains directly to Accounting.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {metadata.cross_domain_relationships.map((rel, idx) => (
              <Card key={idx} className="border-border/60 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <span className="text-primary font-mono">{rel.source}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-foreground font-mono">{rel.target}</span>
                    </CardTitle>
                    <Badge variant="outline" className="text-xs font-mono bg-primary/5 text-primary border-primary/20">
                      {rel.cardinality}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-muted-foreground">{rel.purpose}</p>
                  <div className="p-2 rounded bg-muted/60 font-mono text-[11px] text-foreground border border-border/40">
                    <span className="text-muted-foreground">Field: </span>
                    {rel.field_mapping}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: DATA DESIGN RULES */}
      {subTab === "rules" && (
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold tracking-tight">Architectural Safeguards & Data Design Rules</h3>
            <p className="text-xs text-muted-foreground">
              Mandatory non-negotiable rules enforcing audit immutability, mathematical balance, and database integrity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {metadata.data_design_rules.map((rule) => (
              <Card key={rule.rule_id} className="border-border/60 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-500" />
                      {rule.name}
                    </CardTitle>
                    <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-semibold">
                      {rule.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  <p>{rule.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 5: LIVE INTEGRITY DIAGNOSTICS */}
      {subTab === "integrity" && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl border border-border/60 bg-muted/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <h3 className="text-sm font-bold">Diagnostic Integrity Engine</h3>
                {integrity?.status === "HEALTHY" ? (
                  <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs">ALL CHECKS PASSED</Badge>
                ) : (
                  <Badge variant="destructive" className="text-xs">ANOMALIES DETECTED</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Last executed: {integrity?.timestamp ? new Date(integrity.timestamp).toLocaleString() : "Never"}
              </p>
            </div>
            <Button
              size="sm"
              onClick={handleRunVerification}
              disabled={verifying}
              className="gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${verifying ? "animate-spin" : ""}`} />
              {verifying ? "Executing Diagnostics..." : "Rerun Diagnostic Engine"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(integrity?.checks || []).map((chk) => {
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
                  <CardContent className="space-y-2 text-xs">
                    <p className="text-muted-foreground">{chk.details}</p>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40 font-mono">
                      <span>Records Scanned: {chk.count_checked.toLocaleString()}</span>
                      <span>Anomalies: {chk.anomalies_found}</span>
                    </div>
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

export default DatabaseArchitectureTab;
