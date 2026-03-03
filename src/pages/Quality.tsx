import { useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Filter,
  Plus,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  FileText,
  Beaker,
  Shield,
  ClipboardCheck,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface QualityTest {
  id: string;
  batchId: string;
  product: string;
  testType: string;
  parameter: string;
  result: string;
  target: string;
  status: "pass" | "fail" | "pending";
  testedBy: string;
  testedAt: string;
}

interface ComplianceCheck {
  id: string;
  standard: string;
  category: string;
  status: "compliant" | "non-compliant" | "pending-review";
  lastAudit: string;
  nextAudit: string;
  score: number;
}

const qualityTests: QualityTest[] = [
  { id: "1", batchId: "BTH-001", product: "Instant Ramen (Chicken)", testType: "Physical", parameter: "Moisture Content", result: "11.2%", target: "10-12%", status: "pass", testedBy: "Sarah M.", testedAt: "10:30 AM" },
  { id: "2", batchId: "BTH-001", product: "Instant Ramen (Chicken)", testType: "Physical", parameter: "Texture (Firmness)", result: "4.2 N", target: "4.0-4.5 N", status: "pass", testedBy: "Sarah M.", testedAt: "10:35 AM" },
  { id: "3", batchId: "BTH-002", product: "Yakisoba Noodles 1kg", testType: "Microbiological", parameter: "Total Plate Count", result: "45 CFU/g", target: "<100 CFU/g", status: "pass", testedBy: "John D.", testedAt: "11:00 AM" },
  { id: "4", batchId: "BTH-003", product: "Udon Noodles (Fresh)", testType: "Chemical", parameter: "Salt Content", result: "1.8%", target: "1.2-1.5%", status: "fail", testedBy: "Mike R.", testedAt: "11:15 AM" },
  { id: "5", batchId: "BTH-004", product: "Buckwheat Soba", testType: "Physical", parameter: "Ash Content", result: "Pending", target: "<1.5%", status: "pending", testedBy: "-", testedAt: "-" },
];

const complianceChecks: ComplianceCheck[] = [
  { id: "1", standard: "HACCP", category: "Food Safety", status: "compliant", lastAudit: "2024-01-15", nextAudit: "2024-07-15", score: 98 },
  { id: "2", standard: "GMP", category: "Manufacturing", status: "compliant", lastAudit: "2024-02-01", nextAudit: "2024-08-01", score: 95 },
  { id: "3", standard: "FSMA", category: "Food Safety", status: "pending-review", lastAudit: "2023-12-10", nextAudit: "2024-06-10", score: 92 },
  { id: "4", standard: "ISO 22000", category: "Quality Management", status: "compliant", lastAudit: "2024-01-20", nextAudit: "2025-01-20", score: 96 },
  { id: "5", standard: "FDA 21 CFR", category: "Regulatory", status: "non-compliant", lastAudit: "2024-02-15", nextAudit: "2024-03-15", score: 78 },
];

const statusConfig = {
  pass: { label: "Pass", variant: "success" as const, icon: CheckCircle },
  fail: { label: "Fail", variant: "destructive" as const, icon: XCircle },
  pending: { label: "Pending", variant: "secondary" as const, icon: Clock },
  compliant: { label: "Compliant", variant: "success" as const },
  "non-compliant": { label: "Non-Compliant", variant: "destructive" as const },
  "pending-review": { label: "Pending Review", variant: "warning" as const },
};

export default function Quality() {
  const [searchQuery, setSearchQuery] = useState("");

  const stats = {
    testsToday: 24,
    passRate: 94.5,
    pendingTests: 3,
    failedTests: 1,
  };

  return (
    <MainLayout title="Quality Control" subtitle="Monitor quality tests and compliance standards">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Tests Today", value: stats.testsToday, icon: Beaker, variant: "default" as const },
            { label: "Pass Rate", value: `${stats.passRate}%`, icon: CheckCircle, variant: "success" as const },
            { label: "Pending Tests", value: stats.pendingTests, icon: Clock, variant: "warning" as const },
            { label: "Failed Tests", value: stats.failedTests, icon: XCircle, variant: "destructive" as const },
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
                  <div className={cn(
                    "rounded-xl p-3",
                    stat.variant === "default" && "bg-muted/50 text-muted-foreground",
                    stat.variant === "success" && "bg-success/10 text-success",
                    stat.variant === "warning" && "bg-warning/10 text-warning",
                    stat.variant === "destructive" && "bg-destructive/10 text-destructive",
                  )}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="tests" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <TabsList className="bg-card/50">
              <TabsTrigger value="tests" className="gap-2">
                <Beaker className="h-4 w-4" />
                Quality Tests
              </TabsTrigger>
              <TabsTrigger value="compliance" className="gap-2">
                <Shield className="h-4 w-4" />
                Compliance
              </TabsTrigger>
              <TabsTrigger value="traceability" className="gap-2">
                <ClipboardCheck className="h-4 w-4" />
                Traceability
              </TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-3">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-card/50"
                />
              </div>
              <Button variant="premium" size="sm">
                <Plus className="mr-2 h-4 w-4" />
                New Test
              </Button>
            </div>
          </div>

          <TabsContent value="tests">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card variant="glass">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">Recent Quality Tests</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Batch / Product</th>
                          <th>Test Type</th>
                          <th>Parameter</th>
                          <th>Result</th>
                          <th>Target</th>
                          <th>Status</th>
                          <th>Tested By</th>
                        </tr>
                      </thead>
                      <tbody>
                        {qualityTests.map((test, index) => {
                          const StatusIcon = statusConfig[test.status].icon;
                          return (
                            <motion.tr
                              key={test.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                            >
                              <td>
                                <div className="flex flex-col">
                                  <span className="font-medium text-foreground">{test.product}</span>
                                  <span className="text-xs text-muted-foreground">{test.batchId}</span>
                                </div>
                              </td>
                              <td>
                                <Badge variant="glass">{test.testType}</Badge>
                              </td>
                              <td>
                                <span className="text-sm text-foreground">{test.parameter}</span>
                              </td>
                              <td>
                                <span className={cn(
                                  "text-sm font-medium",
                                  test.status === "pass" && "text-success",
                                  test.status === "fail" && "text-destructive",
                                  test.status === "pending" && "text-muted-foreground"
                                )}>
                                  {test.result}
                                </span>
                              </td>
                              <td>
                                <span className="text-sm text-muted-foreground">{test.target}</span>
                              </td>
                              <td>
                                <Badge variant={statusConfig[test.status].variant}>
                                  <StatusIcon className="mr-1 h-3 w-3" />
                                  {statusConfig[test.status].label}
                                </Badge>
                              </td>
                              <td>
                                <div className="flex flex-col">
                                  <span className="text-sm text-foreground">{test.testedBy}</span>
                                  <span className="text-xs text-muted-foreground">{test.testedAt}</span>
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
          </TabsContent>

          <TabsContent value="compliance">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card variant="glass">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">Compliance Standards</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {complianceChecks.map((check, index) => (
                      <motion.div
                        key={check.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.1 }}
                        className="rounded-xl border border-border/50 bg-card/50 p-4"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-foreground">{check.standard}</h3>
                            <p className="text-sm text-muted-foreground">{check.category}</p>
                          </div>
                          <Badge variant={statusConfig[check.status].variant}>
                            {statusConfig[check.status].label}
                          </Badge>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span className="text-muted-foreground">Compliance Score</span>
                              <span className={cn(
                                "font-semibold",
                                check.score >= 90 && "text-success",
                                check.score >= 80 && check.score < 90 && "text-warning",
                                check.score < 80 && "text-destructive"
                              )}>
                                {check.score}%
                              </span>
                            </div>
                            <Progress
                              value={check.score}
                              className={cn(
                                "h-2",
                                check.score >= 90 && "[&>div]:bg-success",
                                check.score >= 80 && check.score < 90 && "[&>div]:bg-warning",
                                check.score < 80 && "[&>div]:bg-destructive"
                              )}
                            />
                          </div>
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Last: {check.lastAudit}</span>
                            <span>Next: {check.nextAudit}</span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="traceability">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card variant="glass" className="p-12 text-center">
                <ClipboardCheck className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Batch Traceability</h3>
                <p className="text-muted-foreground mb-4">Track the complete journey of any batch from raw materials to finished product</p>
                <Button variant="premium">
                  <Search className="mr-2 h-4 w-4" />
                  Search Batch
                </Button>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
