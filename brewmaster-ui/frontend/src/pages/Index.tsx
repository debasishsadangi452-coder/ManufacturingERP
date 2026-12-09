import { useQuery } from "@tanstack/react-query";
import { MainLayout } from "@/components/layout/MainLayout";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { ProductionChart } from "@/components/dashboard/ProductionChart";
import { SalesCostChart } from "@/components/dashboard/SalesCostChart";
import { TopItems } from "@/components/dashboard/TopItems";
import { RecentOrders } from "@/components/dashboard/RecentOrders";
import { InventoryTable } from "@/components/dashboard/InventoryTable";
import { OeeBreakdown } from "@/components/dashboard/OeeBreakdown";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { SalesOrderProfit } from "@/components/dashboard/SalesOrderProfit";
import { getItems, getProductionOrders, getStock, getNotifications } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

const Index = () => {
  const { user } = useAuth();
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

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', 'all'],
    queryFn: async () => (await getNotifications()).data,
    enabled: !!user,
  });

  const activeOrders = orders.filter((o: any) => o.status !== 'completed').length;
  const lowStockAlerts = stock.filter((s: any) => s.quantity < 100).length;
  const today = format(new Date(), "EEEE, dd MMMM yyyy");

  const itemName = (id: number) => items.find((i: any) => i.id === id)?.name || `Item ${id}`;

  const topItems = stock
    .slice()
    .sort((a: any, b: any) => parseFloat(b.quantity || 0) - parseFloat(a.quantity || 0))
    .slice(0, 5)
    .map((s: any) => ({
      name: itemName(s.item),
      quantity: parseFloat(s.quantity || 0),
      unit: items.find((i: any) => i.id === s.item)?.unit || 'units',
    }));

  const recentOrders = orders.slice(0, 5).map((o: any) => ({
    id: `WO-${o.id}`,
    product: itemName(o.item),
    quantity: parseFloat(o.quantity || 0),
    status: (o.status === 'completed' ? 'completed' : o.status === 'in_progress' ? 'running' : 'pending') as "completed" | "running" | "pending",
  }));

  const inventoryRows = stock.slice(0, 8).map((s: any) => {
    const qty = parseFloat(s.quantity || 0);
    return {
      name: itemName(s.item),
      quantity: qty,
      unit: items.find((i: any) => i.id === s.item)?.unit || 'units',
      status: (qty < 100 ? 'critical' : qty < 200 ? 'low' : 'ok') as "critical" | "low" | "ok",
    };
  });

  return (
    <MainLayout
      title="Operations Dashboard"
      subtitle={today}
    >
      <div className="space-y-6 pb-8">

        {/* Shortcuts */}
        <QuickActions />

        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total SKUs"
            value={items.length}
            change={5}
            changeLabel="vs last month"
            variant="primary"
          />
          <MetricCard
            title="Active Work Orders"
            value={activeOrders}
            change={-12}
            changeLabel="vs last week"
            variant="info"
          />
          <MetricCard
            title="Low Stock Alerts"
            value={lowStockAlerts}
            variant={lowStockAlerts > 0 ? "warning" : "success"}
          />
          <MetricCard title="Quality Pass Rate" value="99.4" unit="%" variant="success" />
        </div>

        {/* Chart + Top Items + OEE */}
        <div className="grid gap-6 lg:grid-cols-[2fr_1fr_1fr]">
          <ProductionChart />
          <TopItems items={topItems} />
          <OeeBreakdown />
        </div>

        {/* Sales against production cost (cost figures are for management roles) */}
        {["admin", "finance", "sales", "production"].includes(user?.role || "") && <SalesCostChart />}

        {user?.role === "admin" && <SalesOrderProfit />}

        {/* Inventory table + Recent Orders */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <InventoryTable items={inventoryRows} />
          </div>
          <div>
            <RecentOrders orders={recentOrders} />
          </div>
        </div>

        {/* Recent Activity */}
        <RecentActivity notifications={notifications} />

      </div>
    </MainLayout>
  );
};

export default Index;
