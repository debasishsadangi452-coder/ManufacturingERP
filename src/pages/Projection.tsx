import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, BarChart3, ClipboardCheck, Factory, Loader2, Wrench } from "lucide-react";

import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getProjectionDashboard } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function Projection() {
  const { data, isLoading } = useQuery({
    queryKey: ["projection-dashboard"],
    queryFn: async () => (await getProjectionDashboard()).data,
  });

  return (
    <MainLayout
      title="Projection"
      subtitle="Demo backend projections for manufacturing, maintenance, and quality control"
    >
      <div className="space-y-6">
        <Card className="overflow-hidden border-border/50 bg-[linear-gradient(135deg,rgba(12,74,110,0.14),rgba(21,128,61,0.08),rgba(249,115,22,0.12))]">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Projection Dashboard
                </CardTitle>
                <CardDescription>
                  Showing dummy data from the backend for demo purposes. This page will later use live operational data.
                </CardDescription>
              </div>
              <Badge variant="outline" className="border-primary/30 bg-background/70">
                Backend Demo Feed
              </Badge>
            </div>
          </CardHeader>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              label: "Manufacturing Total",
              value: data?.summary?.manufacturing_total ?? 0,
              icon: Factory,
              tone: "text-primary",
            },
            {
              label: "Avg Maintenance Risk",
              value: data?.summary?.avg_maintenance_risk ?? 0,
              icon: Wrench,
              tone: "text-warning",
            },
            {
              label: "Avg Quality Pass Rate",
              value: `${data?.summary?.avg_quality_pass_rate ?? 0}%`,
              icon: ClipboardCheck,
              tone: "text-success",
            },
          ].map((item) => (
            <Card key={item.label} variant="glass" className="border-border/50">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                  <p className="mt-1 text-3xl font-semibold">{item.value}</p>
                </div>
                <item.icon className={cn("h-6 w-6", item.tone)} />
              </CardContent>
            </Card>
          ))}
        </div>

        {isLoading ? (
          <Card variant="glass">
            <CardContent className="flex min-h-[260px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            <Card variant="glass" className="border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Factory className="h-5 w-5 text-primary" />
                  Manufacturing Forecast All Finished Products
                </CardTitle>
                <CardDescription>Dummy forecast values for Cola 200, Cola 500, and Cola 1L.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data?.manufacturing_forecast || []}>
                      <defs>
                        <linearGradient id="cola200" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#16a34a" stopOpacity={0.04} />
                        </linearGradient>
                        <linearGradient id="cola500" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f97316" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#f97316" stopOpacity={0.04} />
                        </linearGradient>
                        <linearGradient id="cola1l" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.04} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Area type="monotone" dataKey="Cola 200" stroke="#16a34a" fill="url(#cola200)" strokeWidth={2.4} />
                      <Area type="monotone" dataKey="Cola 500" stroke="#f97316" fill="url(#cola500)" strokeWidth={2.4} />
                      <Area type="monotone" dataKey="Cola 1L" stroke="#0ea5e9" fill="url(#cola1l)" strokeWidth={2.4} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 xl:grid-cols-2">
              <Card variant="glass" className="border-border/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Wrench className="h-5 w-5 text-warning" />
                    Machine Maintenance
                  </CardTitle>
                  <CardDescription>Dummy backend maintenance risk and machine schedule data.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[320px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data?.maintenance_forecast || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="risk_score" fill="#f97316" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="scheduled_machines" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card variant="glass" className="border-border/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Activity className="h-5 w-5 text-success" />
                    Quality Control
                  </CardTitle>
                  <CardDescription>Dummy backend quality pass rate and flagged batches.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[320px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data?.quality_control_forecast || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                        <XAxis dataKey="date" />
                        <YAxis yAxisId="left" />
                        <YAxis yAxisId="right" orientation="right" />
                        <Tooltip />
                        <Legend />
                        <Line yAxisId="left" type="monotone" dataKey="pass_rate" stroke="#16a34a" strokeWidth={3} dot={{ r: 4 }} />
                        <Line yAxisId="right" type="monotone" dataKey="flagged_batches" stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
