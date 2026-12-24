import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import api from "@/lib/api";
import { MainLayout } from "@/components/layout/MainLayout";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { BuildCalibration } from "@/components/solinst/BuildCalibration";
import { ServicePortal } from "@/components/solinst/ServicePortal";
import { openCalibration } from "@/components/solinst/workflows";
import { toast } from "sonner";

async function openReport(id: number) {
  const win = window.open("", "_blank");
  try {
    const res = await api.get(`/api/solinst/instruments/${id}/report/`, { responseType: "text" });
    const url = URL.createObjectURL(new Blob([res.data], { type: "text/html" }));
    if (win) win.location.href = url;
    else window.location.href = url;
  } catch {
    win?.close();
  }
}

const get = async (path: string, params?: Record<string, string>) => (await api.get(`/api/solinst/${path}`, { params })).data;
const CAL: Record<string, string> = { valid: "default", due_soon: "secondary", overdue: "destructive", failed: "destructive", uncalibrated: "outline" };

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const min = Math.min(...points), max = Math.max(...points), span = max - min || 1;
  const d = points.map((p, i) => `${i ? "L" : "M"}${(i / (points.length - 1)) * 300},${50 - ((p - min) / span) * 46}`).join(" ");
  return <svg viewBox="0 0 300 52" className="h-14 w-full"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary" /></svg>;
}

export default function Instruments() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const canBuild = ["admin", "production", "quality"].includes(user?.role ?? "");
  const canService = ["admin", "sales", "quality", "production", "store"].includes(user?.role ?? "");
  const firstTab = params.get("tab") === "build" && canBuild ? "build"
    : params.get("tab") === "service" && canService ? "service" : "units";
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const list = useQuery({ queryKey: ["sl-instruments", search], queryFn: () => get("instruments/", { search }) });
  const due = useQuery({ queryKey: ["sl-due"], queryFn: () => get("calibration-due/") });
  const one = useQuery({ queryKey: ["sl-instrument", open], queryFn: () => get(`instruments/${open}/`), enabled: open != null });
  const d = one.data;

  return (
    <MainLayout title="Instruments" subtitle="Serial traceability, calibration and field monitoring">
      <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
        <Tabs defaultValue={firstTab}>
          <TabsList>
            <TabsTrigger value="units">Serialised instruments</TabsTrigger>
            <TabsTrigger value="due">Calibration due ({due.data?.length ?? 0})</TabsTrigger>
            {canBuild && <TabsTrigger value="build">Build &amp; calibration</TabsTrigger>}
            {canService && <TabsTrigger value="service">Service portal</TabsTrigger>}
          </TabsList>

          <TabsContent value="units" className="space-y-4">
            <Input placeholder="Search by serial or customer" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
            <Card><CardContent className="overflow-x-auto pt-6">
              <Table>
                <TableHeader><TableRow><TableHead>Serial</TableHead><TableHead>Product</TableHead><TableHead>Built at</TableHead><TableHead>Customer</TableHead><TableHead>Firmware</TableHead><TableHead>Calibration</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(list.data?.results ?? []).map((r: any) => (
                    <TableRow key={r.id} className="cursor-pointer" onClick={() => setOpen(r.id)}>
                      <TableCell className="font-mono text-xs">{r.serial}</TableCell><TableCell>{r.item}</TableCell><TableCell>{r.site}</TableCell>
                      <TableCell>{r.customer}</TableCell><TableCell>{r.firmware}</TableCell>
                      <TableCell><Badge variant={(CAL[r.calibration] as any) ?? "outline"}>{r.calibration.replace("_", " ")}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent></Card>

            {d && (
              <Card>
                <CardHeader><CardTitle className="text-base">{d.serial}: {d.item}</CardTitle>
                  <p className="text-xs text-muted-foreground">Built {d.built_on} at {d.built_at.code} {d.built_at.name} · firmware {d.firmware || "n/a"} · component batch {d.batch || "n/a"} · {d.location || "no station"}</p>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div>
                    <p className="mb-1 font-medium">Calibration certificates</p>
                    {d.certificates.map((c: any) => <p key={c.id}>
                      <button type="button" className="text-primary underline" onClick={() => openCalibration(c.id)
                        .catch(() => toast.error("Could not open certificate"))}>{c.cert_number}</button>
                      {" · "}{c.calibrated_on}, due {c.due_on}, <Badge variant={c.result === "pass" ? "default" : "destructive"}>{c.result}</Badge>
                    </p>)}
                  </div>
                  {d.same_batch_units.length > 0 && (
                    <div><p className="mb-1 font-medium">Recall scope: {d.same_batch_units.length} other unit(s) from batch {d.batch}</p>
                      <p className="text-xs text-muted-foreground">{d.same_batch_units.map((u: any) => u.serial).join(", ")}</p></div>
                  )}
                  {d.readings.length > 0 && (
                    <div>
                      <p className="mb-1 flex items-center gap-3 font-medium">Field monitoring
                        <Button size="sm" variant="outline" onClick={() => openReport(open as number)}>Printable report</Button></p>
                      <p>{d.monitoring.summary}</p>
                      <Sparkline points={d.readings.map((r: any) => r.level)} />
                      {d.anomalies.anomalies.map((a: any) => <p key={a.taken_at} className="text-destructive">Anomaly: {a.kind} of {a.level_m} m at {new Date(a.taken_at).toLocaleString()} (z {a.z})</p>)}
                      {d.anomalies.possible_faults.map((f: string) => <p key={f} className="text-destructive">{f}</p>)}
                      <p className="text-xs text-muted-foreground">Projection: {d.forecast.map((f: any) => `${f.level_m} m`).join(" → ")}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="due">
            <Card><CardContent className="overflow-x-auto pt-6">
              <Table>
                <TableHeader><TableRow><TableHead>Serial</TableHead><TableHead>Product</TableHead><TableHead>Site</TableHead><TableHead>Customer</TableHead><TableHead>State</TableHead><TableHead>Due</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(due.data ?? []).map((r: any) => (
                    <TableRow key={r.serial}><TableCell className="font-mono text-xs">{r.serial}</TableCell><TableCell>{r.item}</TableCell><TableCell>{r.site}</TableCell><TableCell>{r.customer}</TableCell>
                      <TableCell><Badge variant={(CAL[r.state] as any) ?? "outline"}>{r.state.replace("_", " ")}</Badge></TableCell>
                      <TableCell>{r.due_on ?? "-"}{r.days != null && ` (${r.days} d)`}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent></Card>
          </TabsContent>
          {canBuild && <TabsContent value="build"><BuildCalibration initialOrder={params.get("order") ?? ""} /></TabsContent>}
          {canService && <TabsContent value="service"><ServicePortal /></TabsContent>}
        </Tabs>
      </div>
    </MainLayout>
  );
}
