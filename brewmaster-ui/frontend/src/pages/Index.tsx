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
import api, { getItems, getProductionOrders, getStock, getNotifications } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useFactorySelection } from "@/hooks/useFactorySelection";
import { format } from "date-fns";

interface FactoryDashboardData {
  skus: number;
  open_work_orders: number;
  low_stock: number;
  line_ids: number[];
  stock: { item_id: number; name: string; quantity: number; low: boolean }[];
}

type DashboardStockRow = {
  name: string;
  quantity: number;
  unit: string;
  status: "critical" | "low" | "ok";
};

const Index = () => {
  const { user } = useAuth();
  const { factory, isResolving } = useFactorySelection();
  const factoryId = factory?.id;
  const isFactoryView = factoryId !== undefined || isResolving;
  const { data: factoryData, isError: factoryError } = useQuery({
    queryKey: ["sl-site", factoryId],
    queryFn: async () => (await api.get<FactoryDashboardData>(`/api/solinst/sites/${factoryId}/`)).data,
    enabled: factoryId !== undefined,
  });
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
    queryFn: async () => (await getStock()).data,
    enabled: !isFactoryView,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', 'all'],
    queryFn: async () => (await getNotifications()).data,
    enabled: !!user && !isFactoryView,
  });

  const dashboardOrders = isFactoryView
    ? orders.filter((order: any) => factoryData?.line_ids?.includes(order.line))
    : orders;
  const activeOrders = isFactoryView
    ? factoryData?.open_work_orders
    : orders.filter((order: any) => order.status !== 'completed').length;
  const lowStockAlerts = isFactoryView
    ? factoryData?.low_stock
    : stock.filter((row: any) => row.quantity < 100).length;
  const today = format(new Date(), "EEEE, dd MMMM yyyy");

  const itemName = (id: number) => items.find((i: any) => i.id === id)?.name || `Item ${id}`;
  const itemUnit = (id: number) => items.find((i: any) => i.id === id)?.unit || 'units';
  const dashboardStock: DashboardStockRow[] = isFactoryView
    ? (factoryData?.stock ?? []).map((row) => ({
        name: row.name,
        quantity: row.quantity,
        unit: itemUnit(row.item_id),
        status: row.low ? 'low' : 'ok',
      }))
    : stock.map((row: any) => {
        const quantity = parseFloat(row.quantity || 0);
        return {
          name: itemName(row.item),
          quantity,
          unit: itemUnit(row.item),
          status: quantity < 100 ? 'critical' : quantity < 200 ? 'low' : 'ok',
        };
      });

  const topItems = dashboardStock
    .slice()
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const recentOrders = dashboardOrders.slice(0, 5).map((o: any) => ({
    id: `WO-${o.id}`,
    product: o.recipe_name || itemName(o.item),
    quantity: parseFloat(o.quantity || 0),
    status: (o.status === 'completed' ? 'completed' : ['running', 'in_progress'].includes(o.status) ? 'running' : 'pending') as "completed" | "running" | "pending",
  }));

  return (
    <MainLayout
      title="Operations Dashboard"
      subtitle={today}
      isLoading={isFactoryView && !factoryData && !factoryError}
    >
      <div className="space-y-6 pb-8">

        {/* Shortcuts */}
        <QuickActions />

        {/* KPI Row */}
        {factoryError && <p role="alert" className="text-sm text-destructive">Could not load data for {factory?.name}.</p>}
        <div className={`grid gap-4 sm:grid-cols-2 ${isFactoryView ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
          <MetricCard
            title="Total SKUs"
            value={isFactoryView ? (factoryData?.skus ?? "—") : items.length}
            change={isFactoryView ? undefined : 5}
            changeLabel="vs last month"
            variant="primary"
          />
          <MetricCard
            title="Active Work Orders"
            value={activeOrders ?? "—"}
            change={isFactoryView ? undefined : -12}
            changeLabel="vs last week"
            variant="info"
          />
          <MetricCard
            title="Low Stock Alerts"
            value={lowStockAlerts ?? "—"}
            variant={(lowStockAlerts ?? 0) > 0 ? "warning" : "success"}
          />
          {!isFactoryView && <MetricCard title="Quality Pass Rate" value="99.4" unit="%" variant="success" />}
        </div>

        {/* Chart + Top Items + OEE */}
        <div className={`grid gap-6 ${isFactoryView ? "" : "lg:grid-cols-[2fr_1fr_1fr]"}`}>
          {!isFactoryView && <ProductionChart />}
          <TopItems items={topItems} />
          {!isFactoryView && <OeeBreakdown />}
        </div>

        {/* Sales against production cost (cost figures are for management roles) */}
        {isFactoryView && <h2 className="text-sm font-semibold">Company-wide financials</h2>}
        {["admin", "finance", "sales", "production"].includes(user?.role || "") && <SalesCostChart />}

        {user?.role === "admin" && <SalesOrderProfit />}

        {/* Inventory table + Recent Orders */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <InventoryTable items={dashboardStock.slice(0, 8)} />
          </div>
          <div>
            <RecentOrders orders={recentOrders} />
          </div>
        </div>

        {/* Recent Activity */}
        {!isFactoryView && <RecentActivity notifications={notifications} />}

      </div>
    </MainLayout>
  );
};

export default Index;
