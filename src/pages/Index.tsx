import {
  Factory,
  Package,
  ShoppingCart,
  AlertTriangle,
  CheckCircle2,
  Truck,
  Activity,
  Clock,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { MainLayout } from "@/components/layout/MainLayout";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { ProductionChart } from "@/components/dashboard/ProductionChart";
import { RecentBatches } from "@/components/dashboard/RecentBatches";
import { InventoryStatus } from "@/components/dashboard/InventoryStatus";
import { OEEGauge } from "@/components/dashboard/OEEGauge";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { WorkflowFeed } from "@/components/dashboard/WorkflowFeed";
import { getItems, getProductionOrders, getStock } from "@/lib/api";
import { format } from "date-fns";

const Index = () => {
  const { data: items = [] } = useQuery({
    queryKey: ['items'],
    queryFn: async () => (await getItems()).data
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['production-orders'],
    queryFn: async () => (await getProductionOrders()).data
  });

  const { data: stock = [] } = useQuery({
    queryKey: ['stock'],
    queryFn: async () => (await getStock()).data
  });

  const activeOrders = orders.filter((o: any) => o.status !== 'completed').length;
  const lowStockAlerts = stock.filter((s: any) => s.quantity < 100).length;
  const today = format(new Date(), "EEEE, dd MMMM yyyy");

  return (
    <MainLayout
      title="Operations Dashboard"
      subtitle={today}
    >
      <div className="space-y-7 pb-8">

        {/* System Status Bar */}
        <div className="flex items-center gap-3 px-5 py-3 bg-white dark:bg-card border border-border rounded-lg text-sm text-muted-foreground shadow-sm">
          <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            All systems operational
          </div>
          <span className="text-border">·</span>
          <span>Last sync: just now</span>
          <span className="text-border">·</span>
          <span>Plant: <strong className="text-foreground">FreshFizz Bangalore</strong></span>
          <span className="text-border">·</span>
          <Clock className="h-3.5 w-3.5" />
          <span className="font-medium">{format(new Date(), "HH:mm")}</span>
        </div>

        {/* Quick Actions */}
        <div className="grid gap-6 lg:grid-cols-4">
          <div className="lg:col-span-3">
            <QuickActions />
          </div>
          <div className="lg:col-span-1">
            <WorkflowFeed />
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            title="Total SKUs"
            value={items.length}
            change={5}
            changeLabel="vs last month"
            icon={Package}
            variant="primary"
          />
          <MetricCard
            title="Active Work Orders"
            value={activeOrders}
            change={-12}
            changeLabel="vs last week"
            icon={Factory}
            variant="info"
          />
          <MetricCard
            title="Low Stock Alerts"
            value={lowStockAlerts}
            icon={AlertTriangle}
            variant={lowStockAlerts > 0 ? "warning" : "success"}
          />
        </div>

        {/* Secondary KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="On-Time Delivery" value="92.1" unit="%" icon={Truck} variant="success" />
          <MetricCard title="Quality Pass Rate" value="99.4" unit="%" icon={CheckCircle2} variant="success" />
          <MetricCard title="Plant Utilization" value="84.2" unit="%" icon={Activity} variant="info" />
          <MetricCard title="Procurement Orders" value="12" icon={ShoppingCart} variant="primary" />
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left — Charts */}
          <div className="lg:col-span-2 space-y-6">
            <ProductionChart />
            <RecentBatches batches={orders.slice(0, 5).map((o: any) => ({
              id: `WO-${o.id}`,
              product: items.find((i: any) => i.id === o.item)?.name || `Item ${o.item}`,
              quantity: parseFloat(o.quantity || 0),
              progress: o.status === 'completed' ? 100 : o.status === 'in_progress' ? 45 : 0,
              status: o.status === 'completed' ? 'completed' : o.status === 'in_progress' ? 'running' : 'pending',
              line: `Line ${o.line || 1}`
            }))} />
          </div>

          {/* Right — Gauges + Status */}
          <div className="space-y-6">
            <OEEGauge />

            {/* Snapshot table */}
            <div className="bg-white dark:bg-card border border-border rounded-lg shadow-sm">
              <div className="px-5 py-4 border-b border-border">
                <p className="text-base font-semibold text-foreground">Performance Snapshot</p>
              </div>
              <div className="divide-y divide-border">
                {[
                  { label: "Carbonation Efficiency", value: "98.1%", status: "ok" },
                  { label: "Filling Line Speed", value: "23,400 bph", status: "ok" },
                  { label: "Reject Rate", value: "0.6%", status: "ok" },
                  { label: "Avg. Changeover Time", value: "42 min", status: "warn" },
                  { label: "Energy Consumption", value: "1.24 kWh/u", status: "ok" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between px-5 py-3">
                    <span className="text-sm text-muted-foreground">{row.label}</span>
                    <span className={`text-sm font-semibold tabular-nums ${row.status === "warn" ? "text-amber-600" : "text-foreground"}`}>
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <InventoryStatus items={stock.slice(0, 5).map((s: any) => {
              const item = items.find((i: any) => i.id === s.item);
              return {
                name: item?.name || `Item ${s.item}`,
                current: parseFloat(s.quantity || 0),
                minimum: 100,
                unit: item?.unit || 'units',
                status: s.quantity < 100 ? 'critical' : s.quantity < 200 ? 'low' : 'ok'
              };
            })} />
          </div>
        </div>

      </div>
    </MainLayout>
  );
};

export default Index;
