import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  Bell,
  ShoppingCart,
  TrendingUp,
  Zap,
  Settings,
  CheckCircle,
  AlertTriangle,
  Package,
  Truck,
  Wrench,
  BarChart3,
  Clock,
  RefreshCcw,
  Eye,
  X,
  Power,
  PowerOff,
  ArrowRight,
  Sparkles,
  Bot,
  Activity,
  Target,
  LineChart,
  ThermometerSun,
  DollarSign,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAI } from "@/contexts/AIContext";
import { toast } from "sonner";

export default function AIAutomation() {
  const {
    notifications,
    autoOrders,
    aiEnabled,
    autoOrderEnabled,
    toggleAI,
    toggleAutoOrder,
    markAsRead,
    markAllAsRead,
    clearNotification,
    confirmAutoOrder,
    cancelAutoOrder,
  } = useAI();

  const [activeTab, setActiveTab] = useState<"overview" | "notifications" | "orders" | "predictions" | "decisions">("overview");

  const notificationTypeConfig = {
    critical: { icon: AlertTriangle, color: "text-destructive bg-destructive/10" },
    warning: { icon: AlertTriangle, color: "text-warning bg-warning/10" },
    info: { icon: Bell, color: "text-info bg-info/10" },
    success: { icon: CheckCircle, color: "text-success bg-success/10" },
    "auto-order": { icon: ShoppingCart, color: "text-primary bg-primary/10" },
  };

  const orderStatusConfig = {
    pending: { label: "Pending Approval", color: "bg-warning/20 text-warning" },
    confirmed: { label: "Confirmed", color: "bg-success/20 text-success" },
    shipped: { label: "Shipped", color: "bg-info/20 text-info" },
    delivered: { label: "Delivered", color: "bg-success/20 text-success" },
  };

  const aiModules = [
    { id: "inventory", name: "Inventory Monitoring", icon: Package, status: "active", accuracy: 96, actions: 24 },
    { id: "demand", name: "Demand Forecasting", icon: TrendingUp, status: "active", accuracy: 89, actions: 12 },
    { id: "maintenance", name: "Predictive Maintenance", icon: Wrench, status: "active", accuracy: 94, actions: 8 },
    { id: "quality", name: "Quality Prediction", icon: Target, status: "active", accuracy: 92, actions: 5 },
    { id: "logistics", name: "Route Optimization", icon: Truck, status: "learning", accuracy: 78, actions: 3 },
    { id: "pricing", name: "Dynamic Pricing", icon: DollarSign, status: "inactive", accuracy: 0, actions: 0 },
  ];

  const predictions = [
    { id: 1, type: "demand", title: "Orange Juice Demand Spike", prediction: "+15% next week", confidence: 87, impact: "high" },
    { id: 2, type: "maintenance", title: "Line 2 Pump Maintenance", prediction: "Failure in ~5 days", confidence: 92, impact: "critical" },
    { id: 3, type: "inventory", title: "Sugar Stock Depletion", prediction: "7 days until reorder", confidence: 95, impact: "medium" },
    { id: 4, type: "weather", title: "Weather Impact", prediction: "Hot weather = +20% demand", confidence: 78, impact: "high" },
    { id: 5, type: "quality", title: "Batch Quality Risk", prediction: "Batch B-2024-089 at risk", confidence: 84, impact: "medium" },
  ];

  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <MainLayout title="AI & Automation" subtitle="Intelligent monitoring, predictions, and automated actions">
      <div className="space-y-6">
        {/* AI Status Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card variant="glass" className={cn(
            "p-6 border-2",
            aiEnabled ? "border-primary/30 bg-primary/5" : "border-muted"
          )}>
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
                <div className={cn(
                  "rounded-2xl p-4 shrink-0",
                  aiEnabled ? "bg-primary/20" : "bg-muted"
                )}>
                  <Brain className={cn(
                    "h-8 w-8",
                    aiEnabled ? "text-primary" : "text-muted-foreground"
                  )} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground flex items-center justify-center sm:justify-start gap-2">
                    NoodleMaster AI
                    {aiEnabled && (
                      <Badge variant="success" className="animate-pulse">
                        <Activity className="mr-1 h-3 w-3" />
                        Active
                      </Badge>
                    )}
                  </h3>
                  <p className="text-muted-foreground max-w-md">
                    {aiEnabled
                      ? "Monitoring flour stock, predicting ramen demand, and optimizing production lines"
                      : "AI monitoring is currently disabled"}
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6 bg-secondary/20 p-4 rounded-xl lg:bg-transparent lg:p-0">
                <div className="flex items-center justify-between lg:justify-start gap-3">
                  <span className="text-sm font-medium text-foreground">AI Monitoring</span>
                  <Switch checked={aiEnabled} onCheckedChange={toggleAI} />
                </div>
                <div className="flex items-center justify-between lg:justify-start gap-3">
                  <span className="text-sm font-medium text-foreground">Auto-Order</span>
                  <Switch checked={autoOrderEnabled} onCheckedChange={toggleAutoOrder} disabled={!aiEnabled} />
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "AI Predictions Today", value: 47, icon: Sparkles, color: "text-primary bg-primary/10" },
            { label: "Auto-Orders Placed", value: autoOrders.filter(o => o.triggeredBy === "ai").length, icon: ShoppingCart, color: "text-success bg-success/10" },
            { label: "Cost Savings", value: "$12,450", icon: DollarSign, color: "text-info bg-info/10" },
            { label: "Unread Alerts", value: notifications.filter(n => !n.read).length, icon: Bell, color: "text-warning bg-warning/10" },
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
        <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
          {[
            { id: "overview", label: "AI Modules", icon: Brain },
            { id: "notifications", label: `Alerts (${notifications.filter(n => !n.read).length})`, icon: Bell },
            { id: "orders", label: "Auto-Orders", icon: ShoppingCart },
            { id: "predictions", label: "Predictions", icon: TrendingUp },
            { id: "decisions", label: "AI Decisions", icon: Zap },
          ].map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className="gap-2 shrink-0"
            >
              <tab.icon className="h-4 w-4" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
            </Button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* AI Modules Tab */}
          {activeTab === "overview" && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            >
              {aiModules.map((module, index) => (
                <motion.div
                  key={module.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card variant="glass" className="p-4">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "rounded-xl p-3",
                          module.status === "active" ? "bg-primary/10 text-primary" :
                            module.status === "learning" ? "bg-warning/10 text-warning" :
                              "bg-muted text-muted-foreground"
                        )}>
                          <module.icon className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground">{module.name}</h4>
                          <Badge
                            variant={
                              module.status === "active" ? "success" :
                                module.status === "learning" ? "warning" : "glass"
                            }
                            className="text-xs mt-1"
                          >
                            {module.status === "active" ? "Active" :
                              module.status === "learning" ? "Learning" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                      <Switch
                        checked={module.status !== "inactive"}
                        onCheckedChange={() => {
                          toast.info(`${module.name} ${module.status === "inactive" ? "enabled" : "settings updated"}`);
                        }}
                      />
                    </div>

                    {module.status !== "inactive" && (
                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-muted-foreground">Accuracy</span>
                            <span className="text-foreground">{module.accuracy}%</span>
                          </div>
                          <Progress
                            value={module.accuracy}
                            className={cn(
                              "h-2",
                              module.accuracy >= 90 && "[&>div]:bg-success",
                              module.accuracy >= 70 && module.accuracy < 90 && "[&>div]:bg-warning"
                            )}
                          />
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Actions taken today</span>
                          <span className="text-foreground font-medium">{module.actions}</span>
                        </div>
                      </div>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full mt-4"
                      onClick={() => toast.info(`Opening ${module.name} settings`)}
                    >
                      <Settings className="mr-2 h-4 w-4" />
                      Configure
                    </Button>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Notifications Tab */}
          {activeTab === "notifications" && (
            <motion.div
              key="notifications"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">AI Notifications</h3>
                <Button variant="outline" size="sm" onClick={markAllAsRead}>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Mark All Read
                </Button>
              </div>

              <div className="space-y-3">
                {notifications.map((notification, index) => {
                  const TypeIcon = notificationTypeConfig[notification.type].icon;
                  return (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card
                        variant="glass"
                        className={cn(
                          "p-4 transition-all cursor-pointer hover:border-primary/30",
                          !notification.read && "border-l-4 border-l-primary"
                        )}
                        onClick={() => markAsRead(notification.id)}
                      >
                        <div className="flex items-start gap-4">
                          <div className={cn(
                            "rounded-xl p-2 shrink-0",
                            notificationTypeConfig[notification.type].color
                          )}>
                            <TypeIcon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="font-semibold text-foreground">{notification.title}</h4>
                                <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-xs text-muted-foreground">
                                  {formatTimeAgo(notification.timestamp)}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    clearNotification(notification.id);
                                  }}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                            {notification.type === "auto-order" && notification.orderId && (
                              <div className="flex items-center gap-2 mt-3">
                                <Badge variant="glass">{notification.orderId}</Badge>
                                <span className="text-sm text-muted-foreground">
                                  {notification.quantity?.toLocaleString()} units
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}

                {notifications.length === 0 && (
                  <Card variant="glass" className="p-8 text-center">
                    <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No notifications yet</p>
                  </Card>
                )}
              </div>
            </motion.div>
          )}

          {/* Auto-Orders Tab */}
          {activeTab === "orders" && (
            <motion.div
              key="orders"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">AI-Triggered Orders</h3>
                <div className="flex items-center gap-2">
                  <Badge variant={autoOrderEnabled ? "success" : "glass"}>
                    {autoOrderEnabled ? "Auto-Order Active" : "Auto-Order Disabled"}
                  </Badge>
                </div>
              </div>

              <Card variant="glass">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Item</th>
                          <th>Quantity</th>
                          <th>Vendor</th>
                          <th>Est. Cost</th>
                          <th>Triggered By</th>
                          <th>Status</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {autoOrders.map((order, index) => (
                          <motion.tr
                            key={order.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                          >
                            <td>
                              <span className="font-medium text-foreground">{order.id}</span>
                            </td>
                            <td>
                              <div>
                                <span className="text-foreground">{order.itemName}</span>
                                <span className="block text-xs text-muted-foreground">{order.itemId}</span>
                              </div>
                            </td>
                            <td className="text-foreground">{order.quantity.toLocaleString()}</td>
                            <td className="text-muted-foreground">{order.vendor}</td>
                            <td className="text-foreground font-medium">${order.estimatedCost.toLocaleString()}</td>
                            <td>
                              <Badge variant={order.triggeredBy === "ai" ? "glass" : "info"}>
                                {order.triggeredBy === "ai" ? (
                                  <><Bot className="mr-1 h-3 w-3" /> AI</>
                                ) : (
                                  "Manual"
                                )}
                              </Badge>
                            </td>
                            <td>
                              <Badge className={orderStatusConfig[order.status].color}>
                                {orderStatusConfig[order.status].label}
                              </Badge>
                            </td>
                            <td className="text-right">
                              {order.status === "pending" && (
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    variant="success"
                                    size="sm"
                                    onClick={() => confirmAutoOrder(order.id)}
                                  >
                                    <CheckCircle className="mr-1 h-3 w-3" />
                                    Confirm
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => cancelAutoOrder(order.id)}
                                  >
                                    <X className="mr-1 h-3 w-3" />
                                    Cancel
                                  </Button>
                                </div>
                              )}
                              {order.status !== "pending" && (
                                <Button variant="ghost" size="sm">
                                  <Eye className="mr-1 h-3 w-3" />
                                  View
                                </Button>
                              )}
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Auto-Order Rules */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Auto-Order Rules</h4>
                <div className="space-y-3">
                  {[
                    { rule: "Order when stock falls below 25%", enabled: true },
                    { rule: "Order when stock falls below safety threshold", enabled: true },
                    { rule: "Predictive ordering based on demand forecast", enabled: true },
                    { rule: "Require approval for orders > $5,000", enabled: true },
                    { rule: "Emergency orders bypass approval", enabled: false },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                      <span className="text-sm text-foreground">{item.rule}</span>
                      <Switch checked={item.enabled} onCheckedChange={() => toast.info("Rule updated")} />
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          )}

          {/* Predictions Tab */}
          {activeTab === "predictions" && (
            <motion.div
              key="predictions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">AI Predictions</h3>
                <Button variant="outline" size="sm" onClick={() => toast.info("Refreshing predictions...")}>
                  <RefreshCcw className="mr-2 h-4 w-4" />
                  Refresh
                </Button>
              </div>

              <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
                {[
                  { id: 1, type: "demand", title: "Instant Ramen Demand Spike", prediction: "+15% next week", confidence: 87, impact: "high" },
                  { id: 2, type: "maintenance", title: "Line 2 Roller Maintenance", prediction: "Failure in ~5 days", confidence: 92, impact: "critical" },
                  { id: 3, type: "inventory", title: "Wheat Flour Depletion", prediction: "7 days until reorder", confidence: 95, impact: "medium" },
                  { id: 4, type: "weather", title: "Weather Impact", prediction: "Cold weather = +20% demand", confidence: 78, impact: "high" },
                  { id: 5, type: "quality", title: "Batch Quality Risk", prediction: "Batch B-2024-089 at risk", confidence: 84, impact: "medium" },
                ].map((prediction, index) => (
                  <motion.div
                    key={prediction.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card variant="glass" className={cn(
                      "p-4 border-l-4",
                      prediction.impact === "critical" ? "border-l-destructive" :
                        prediction.impact === "high" ? "border-l-warning" : "border-l-info"
                    )}>
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold text-foreground">{prediction.title}</h4>
                          <Badge
                            variant={
                              prediction.impact === "critical" ? "destructive" :
                                prediction.impact === "high" ? "warning" : "info"
                            }
                            className="text-xs mt-1"
                          >
                            {prediction.impact.charAt(0).toUpperCase() + prediction.impact.slice(1)} Impact
                          </Badge>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Confidence</p>
                          <p className="text-lg font-bold text-foreground">{prediction.confidence}%</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/30 mb-3">
                        <Sparkles className="h-4 w-4 text-primary" />
                        <span className="text-sm text-foreground">{prediction.prediction}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="flex-1">
                          View Details
                        </Button>
                        <Button variant="default" size="sm" className="flex-1">
                          Take Action
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {/* AI Insights Summary */}
              <Card variant="glass" className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="rounded-xl p-3 bg-primary/10">
                    <LineChart className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">Weekly AI Insights</h4>
                    <p className="text-sm text-muted-foreground">Based on analysis of 1.2M data points</p>
                  </div>
                </div>
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
                  <div className="p-4 rounded-lg bg-success/10 border border-success/20">
                    <p className="text-2xl font-bold text-success">$12,450</p>
                    <p className="text-sm text-muted-foreground">Cost savings this week</p>
                  </div>
                  <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
                    <p className="text-2xl font-bold text-primary">94%</p>
                    <p className="text-sm text-muted-foreground">Prediction accuracy</p>
                  </div>
                  <div className="p-4 rounded-lg bg-info/10 border border-info/20">
                    <p className="text-2xl font-bold text-info">47</p>
                    <p className="text-sm text-muted-foreground">Automated actions</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}

          {/* AI Decisions Tab */}
          {activeTab === "decisions" && (
            <motion.div
              key="decisions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">Intelligent Decision Recommendations</h3>
                <Badge variant="premium">
                  <Sparkles className="mr-1 h-3 w-3" /> Autonomous Mode Available
                </Badge>
              </div>

              <div className="grid gap-6">
                {[
                  {
                    title: "Inventory Optimization: Wheat Flour safety stock",
                    description: "AI predicts a 20% surge in demand for instant ramen due to local events. Recommend increasing Wheat Flour safety stock to avoid stockouts.",
                    impact: "Prevented 15% revenue loss",
                    confidence: 94,
                    action: "Adjust Safety Stock",
                    icon: Package,
                    color: "text-primary bg-primary/10"
                  },
                  {
                    title: "Energy Efficiency: Line 3 power state",
                    description: "Line 3 has a 4-hour gap between batches. AI recommends switching to 'Eco-Idle' mode to save $450 in energy costs.",
                    impact: "$450 cost saving",
                    confidence: 98,
                    action: "Switch to Eco-Idle",
                    icon: Zap,
                    color: "text-warning bg-warning/10"
                  },
                  {
                    title: "Logistics: Route Re-optimization",
                    description: "Carrier 'LogisticsPro' is reporting delays on Route 47. AI recommends switching pending deliveries to 'FastTrack Inc' to maintain ETL.",
                    impact: "On-time delivery guarantee",
                    confidence: 89,
                    action: "Reroute Shipments",
                    icon: Truck,
                    color: "text-info bg-info/10"
                  }
                ].map((decision, i) => (
                  <Card key={i} variant="glass" className="p-4 sm:p-6 border-l-4 border-l-primary">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                      <div className={cn("rounded-2xl p-4 shrink-0", decision.color)}>
                        <decision.icon className="h-6 w-6" />
                      </div>
                      <div className="flex-1 text-center sm:text-left">
                        <div className="flex flex-col sm:flex-row items-center justify-between mb-2 gap-2">
                          <h4 className="font-bold text-lg text-foreground">{decision.title}</h4>
                          <span className="text-sm font-medium text-muted-foreground shrink-0">Confidence: {decision.confidence}%</span>
                        </div>
                        <p className="text-muted-foreground mb-4">{decision.description}</p>
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                          <Badge variant="glass" className="text-success border-success/20">
                            <CheckCircle className="mr-1 h-3 w-3" /> {decision.impact}
                          </Badge>
                          <div className="flex gap-2 w-full sm:w-auto">
                            <Button variant="ghost" size="sm" className="flex-1 sm:flex-none">Ignore</Button>
                            <Button variant="default" size="sm" className="flex-1 sm:flex-none" onClick={() => toast.success("Decision Implemented", { description: "AI recommendation has been applied successfully." })}>
                              {decision.action}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <Card className="bg-primary/5 border-primary/20 p-6">
                <div className="flex flex-col lg:flex-row items-center gap-4 text-center lg:text-left">
                  <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                    <Bot className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground">Enable Autonomous Decision Making?</h4>
                    <p className="text-sm text-muted-foreground">Allow NoodleMaster AI to automatically implement recommendations with confidence scores &gt; 95%.</p>
                  </div>
                  <Button variant="premium" className="w-full lg:w-auto lg:ml-auto">Enable Autonomous Mode</Button>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}
