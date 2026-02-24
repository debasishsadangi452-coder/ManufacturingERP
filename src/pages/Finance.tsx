import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  PieChart,
  BarChart3,
  FileText,
  Calendar,
  Download,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle,
  AlertTriangle,
  Clock,
  Target,
  Wallet,
  CreditCard,
  Receipt,
  Building2,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function Finance() {
  const [activeTab, setActiveTab] = useState<"overview" | "cogs" | "budget" | "compliance">("overview");
  const [selectedPeriod, setSelectedPeriod] = useState("month");

  const financialStats = {
    revenue: 1250000,
    expenses: 890000,
    profit: 360000,
    margin: 28.8,
  };

  const cogsBreakdown = [
    { category: "Raw Materials", amount: 425000, percent: 48, trend: 2.3 },
    { category: "Packaging", amount: 178000, percent: 20, trend: -1.5 },
    { category: "Labor", amount: 156000, percent: 18, trend: 0.8 },
    { category: "Utilities", amount: 89000, percent: 10, trend: 5.2 },
    { category: "Other", amount: 42000, percent: 4, trend: -0.3 },
  ];

  const budgetItems = [
    { department: "Production", budget: 500000, spent: 467000, remaining: 33000 },
    { department: "Maintenance", budget: 150000, spent: 128000, remaining: 22000 },
    { department: "Quality Control", budget: 80000, spent: 72000, remaining: 8000 },
    { department: "Logistics", budget: 120000, spent: 115000, remaining: 5000 },
    { department: "Marketing", budget: 75000, spent: 45000, remaining: 30000 },
  ];

  const complianceItems = [
    { name: "FDA Registration", status: "compliant", dueDate: "Jun 2025", lastAudit: "Jun 2024" },
    { name: "FSMA Compliance", status: "compliant", dueDate: "Mar 2025", lastAudit: "Sep 2024" },
    { name: "HACCP Certification", status: "compliant", dueDate: "Aug 2025", lastAudit: "Aug 2024" },
    { name: "State Health License", status: "pending", dueDate: "Dec 2024", lastAudit: "Dec 2023" },
    { name: "EPA Wastewater Permit", status: "compliant", dueDate: "Apr 2025", lastAudit: "Oct 2024" },
    { name: "OSHA Safety Audit", status: "scheduled", dueDate: "Jan 2025", lastAudit: "Jan 2024" },
  ];

  const recentTransactions = [
    { id: "TXN-001", type: "expense", description: "Raw material purchase - Sugar", amount: 8500, date: "Dec 8, 2024", vendor: "SweetSource Inc." },
    { id: "TXN-002", type: "income", description: "Sales - Metro Supermarkets", amount: 45000, date: "Dec 7, 2024", vendor: "Metro Supermarkets" },
    { id: "TXN-003", type: "expense", description: "Equipment maintenance", amount: 3200, date: "Dec 7, 2024", vendor: "TechService Pro" },
    { id: "TXN-004", type: "income", description: "Sales - FreshMart Chain", amount: 28500, date: "Dec 6, 2024", vendor: "FreshMart Chain" },
    { id: "TXN-005", type: "expense", description: "Packaging materials", amount: 12800, date: "Dec 6, 2024", vendor: "PackagingPro Inc." },
  ];

  const wasteAnalysis = [
    { type: "Production Waste", amount: 12500, percent: 1.4, target: 1.0 },
    { type: "Packaging Defects", amount: 8200, percent: 0.9, target: 0.5 },
    { type: "Quality Rejects", amount: 6800, percent: 0.8, target: 0.5 },
    { type: "Expired Inventory", amount: 4500, percent: 0.5, target: 0.3 },
  ];

  return (
    <MainLayout title="Finance & Compliance" subtitle="Financial reporting, budgets, and regulatory compliance">
      <div className="space-y-6">
        {/* Financial Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Revenue", value: `$${(financialStats.revenue / 1000).toFixed(0)}K`, icon: DollarSign, trend: 12.5, trendUp: true, color: "text-success bg-success/10" },
            { label: "Total Expenses", value: `$${(financialStats.expenses / 1000).toFixed(0)}K`, icon: CreditCard, trend: 8.2, trendUp: true, color: "text-warning bg-warning/10" },
            { label: "Net Profit", value: `$${(financialStats.profit / 1000).toFixed(0)}K`, icon: Wallet, trend: 15.8, trendUp: true, color: "text-primary bg-primary/10" },
            { label: "Profit Margin", value: `${financialStats.margin}%`, icon: Target, trend: 2.3, trendUp: true, color: "text-info bg-info/10" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className={cn("rounded-xl p-3", stat.color)}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                  <div className={cn(
                    "flex items-center gap-1 text-sm",
                    stat.trendUp ? "text-success" : "text-destructive"
                  )}>
                    {stat.trendUp ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                    {stat.trend}%
                  </div>
                </div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Period Selector & Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 border-b border-border pb-2">
            {[
              { id: "overview", label: "Overview", icon: BarChart3 },
              { id: "cogs", label: "COGS Analysis", icon: PieChart },
              { id: "budget", label: "Budget", icon: Wallet },
              { id: "compliance", label: "Compliance", icon: FileText },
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
          <div className="flex items-center gap-2">
            {["week", "month", "quarter", "year"].map((period) => (
              <Button
                key={period}
                variant={selectedPeriod === period ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setSelectedPeriod(period)}
              >
                {period.charAt(0).toUpperCase() + period.slice(1)}
              </Button>
            ))}
            <Button variant="outline" size="sm">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid gap-4 lg:grid-cols-2"
            >
              {/* Revenue Chart */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Revenue vs Expenses</h4>
                <div className="h-48 flex items-end justify-between gap-3">
                  {["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => {
                    const revenue = [85, 92, 78, 95, 88, 100];
                    const expenses = [60, 65, 55, 68, 62, 70];
                    return (
                      <div key={month} className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full flex gap-1 items-end" style={{ height: "160px" }}>
                          <div 
                            className="flex-1 bg-primary/60 rounded-t-sm"
                            style={{ height: `${revenue[i]}%` }}
                          />
                          <div 
                            className="flex-1 bg-warning/60 rounded-t-sm"
                            style={{ height: `${expenses[i]}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">{month}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-center gap-6 mt-4">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-sm bg-primary/60" />
                    <span className="text-xs text-muted-foreground">Revenue</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-sm bg-warning/60" />
                    <span className="text-xs text-muted-foreground">Expenses</span>
                  </div>
                </div>
              </Card>

              {/* Recent Transactions */}
              <Card variant="glass" className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-foreground">Recent Transactions</h4>
                  <Button variant="ghost" size="sm">View All</Button>
                </div>
                <div className="space-y-3">
                  {recentTransactions.map((txn) => (
                    <div key={txn.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "rounded-lg p-2",
                          txn.type === "income" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                        )}>
                          {txn.type === "income" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{txn.description}</p>
                          <p className="text-xs text-muted-foreground">{txn.vendor}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={cn(
                          "text-sm font-semibold",
                          txn.type === "income" ? "text-success" : "text-foreground"
                        )}>
                          {txn.type === "income" ? "+" : "-"}${txn.amount.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">{txn.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          )}

          {/* COGS Tab */}
          {activeTab === "cogs" && (
            <motion.div
              key="cogs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid gap-4 lg:grid-cols-2"
            >
              {/* COGS Breakdown */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Cost of Goods Sold Breakdown</h4>
                <div className="space-y-4">
                  {cogsBreakdown.map((item) => (
                    <div key={item.category}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-foreground">{item.category}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">${item.amount.toLocaleString()}</span>
                          <span className={cn(
                            "text-xs flex items-center gap-0.5",
                            item.trend > 0 ? "text-destructive" : "text-success"
                          )}>
                            {item.trend > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                            {Math.abs(item.trend)}%
                          </span>
                        </div>
                      </div>
                      <Progress value={item.percent} className="h-2" />
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-4 border-t border-border">
                  <div className="flex justify-between text-lg font-semibold">
                    <span className="text-foreground">Total COGS</span>
                    <span className="text-foreground">$890,000</span>
                  </div>
                </div>
              </Card>

              {/* Waste Analysis */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Waste & Rejection Analysis</h4>
                <div className="space-y-4">
                  {wasteAnalysis.map((item) => (
                    <div key={item.type} className="p-3 rounded-lg bg-muted/30">
                      <div className="flex justify-between mb-2">
                        <span className="text-sm text-foreground">{item.type}</span>
                        <span className="text-sm font-medium text-foreground">${item.amount.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress 
                          value={(item.percent / (item.target * 2)) * 100} 
                          className={cn(
                            "h-2 flex-1",
                            item.percent > item.target && "[&>div]:bg-destructive"
                          )}
                        />
                        <span className={cn(
                          "text-xs font-medium",
                          item.percent > item.target ? "text-destructive" : "text-success"
                        )}>
                          {item.percent}% / {item.target}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    <span className="text-sm font-medium text-destructive">Total Waste Cost</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">$32,000</p>
                  <p className="text-xs text-muted-foreground">3.6% of total production cost</p>
                </div>
              </Card>
            </motion.div>
          )}

          {/* Budget Tab */}
          {activeTab === "budget" && (
            <motion.div
              key="budget"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <Card variant="glass" className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-foreground">Department Budgets</h4>
                  <Button variant="outline" size="sm">
                    <Calendar className="mr-2 h-4 w-4" />
                    Q4 2024
                  </Button>
                </div>
                <div className="space-y-4">
                  {budgetItems.map((item) => {
                    const percentUsed = (item.spent / item.budget) * 100;
                    const isOverBudget = percentUsed > 90;
                    return (
                      <div key={item.department} className="p-4 rounded-lg bg-muted/30">
                        <div className="flex justify-between mb-2">
                          <span className="font-medium text-foreground">{item.department}</span>
                          <div className="text-right">
                            <span className="text-sm text-muted-foreground">
                              ${item.spent.toLocaleString()} / ${item.budget.toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Progress 
                            value={percentUsed} 
                            className={cn(
                              "h-3 flex-1",
                              isOverBudget && "[&>div]:bg-destructive"
                            )}
                          />
                          <span className={cn(
                            "text-sm font-medium w-12 text-right",
                            isOverBudget ? "text-destructive" : "text-foreground"
                          )}>
                            {percentUsed.toFixed(0)}%
                          </span>
                        </div>
                        <div className="flex justify-between mt-2 text-xs">
                          <span className={cn(
                            isOverBudget ? "text-destructive" : "text-success"
                          )}>
                            ${item.remaining.toLocaleString()} remaining
                          </span>
                          {isOverBudget && (
                            <Badge variant="destructive" className="text-xs">Near Limit</Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </motion.div>
          )}

          {/* Compliance Tab */}
          {activeTab === "compliance" && (
            <motion.div
              key="compliance"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid gap-4 lg:grid-cols-2"
            >
              {/* Compliance Status */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Regulatory Compliance Status</h4>
                <div className="space-y-3">
                  {complianceItems.map((item) => (
                    <div key={item.name} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                      <div className="flex items-center gap-3">
                        {item.status === "compliant" && <CheckCircle className="h-5 w-5 text-success" />}
                        {item.status === "pending" && <Clock className="h-5 w-5 text-warning" />}
                        {item.status === "scheduled" && <Calendar className="h-5 w-5 text-info" />}
                        <div>
                          <p className="text-sm font-medium text-foreground">{item.name}</p>
                          <p className="text-xs text-muted-foreground">Last audit: {item.lastAudit}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant={
                            item.status === "compliant" ? "success" :
                            item.status === "pending" ? "warning" : "info"
                          }
                        >
                          {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">Due: {item.dueDate}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Documentation Status */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Safety Documentation</h4>
                <div className="space-y-3">
                  {[
                    { name: "Product Labeling Guidelines", status: "current", lastUpdate: "Nov 2024" },
                    { name: "Allergen Control Plan", status: "current", lastUpdate: "Oct 2024" },
                    { name: "Recall Readiness Plan", status: "current", lastUpdate: "Sep 2024" },
                    { name: "Sanitation Procedures", status: "update-needed", lastUpdate: "Jun 2024" },
                    { name: "Employee Safety Manual", status: "current", lastUpdate: "Aug 2024" },
                  ].map((doc) => (
                    <div key={doc.name} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                      <div className="flex items-center gap-3">
                        <FileText className={cn(
                          "h-5 w-5",
                          doc.status === "current" ? "text-success" : "text-warning"
                        )} />
                        <div>
                          <p className="text-sm font-medium text-foreground">{doc.name}</p>
                          <p className="text-xs text-muted-foreground">Updated: {doc.lastUpdate}</p>
                        </div>
                      </div>
                      <Button 
                        variant={doc.status === "current" ? "ghost" : "warning"} 
                        size="sm"
                        onClick={() => toast.info(`Opening ${doc.name}`)}
                      >
                        {doc.status === "current" ? "View" : "Update"}
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Upcoming Audits */}
              <Card variant="glass" className="p-6 lg:col-span-2">
                <h4 className="font-semibold text-foreground mb-4">Upcoming Audits & Renewals</h4>
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    { name: "State Health License", date: "Dec 15, 2024", type: "Renewal", urgent: true },
                    { name: "OSHA Safety Audit", date: "Jan 10, 2025", type: "Audit", urgent: false },
                    { name: "FDA Inspection", date: "Feb 20, 2025", type: "Inspection", urgent: false },
                  ].map((event) => (
                    <div 
                      key={event.name} 
                      className={cn(
                        "p-4 rounded-lg border",
                        event.urgent ? "bg-warning/10 border-warning/30" : "bg-muted/30 border-border"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        {event.urgent && <AlertTriangle className="h-4 w-4 text-warning" />}
                        <Badge variant={event.urgent ? "warning" : "glass"}>{event.type}</Badge>
                      </div>
                      <p className="font-medium text-foreground">{event.name}</p>
                      <p className="text-sm text-muted-foreground mt-1">{event.date}</p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full mt-3"
                        onClick={() => toast.info(`Preparing for ${event.name}`)}
                      >
                        Prepare
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}
