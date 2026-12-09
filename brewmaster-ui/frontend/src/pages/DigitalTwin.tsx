import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart3,
  DollarSign,
  Factory,
  Package,
  Activity,
  ShoppingCart,
  Users,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getDigitalTwin } from "@/lib/api";
import { cn } from "@/lib/utils";

const money = (v: string | number | null | undefined) =>
  `$${Number(v ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

export default function DigitalTwin() {
  const { data, isLoading, refetch, isFetching, dataUpdatedAt } = useQuery({
    queryKey: ["digital-twin"],
    queryFn: async () => (await getDigitalTwin()).data,
    refetchInterval: 60_000,
  });

  const machinesAtRisk = data?.machine_health?.machines_at_risk ?? 0;
  const delayed = data?.production?.delayed ?? 0;
  const lowStock = data?.inventory?.low_stock_items ?? 0;

  return (
    <MainLayout
      title="Digital Twin"
      subtitle="The whole factory on one screen — live"
      isLoading={isLoading}
    >
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-muted-foreground">
          {dataUpdatedAt
            ? `Last updated ${new Date(dataUpdatedAt).toLocaleTimeString()} · refreshes every minute`
            : "Loading factory snapshot…"}
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {data && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          {/* KPI row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <MetricCard
              title="Revenue (last 30 days)"
              value={money(data.sales?.revenue_last_30d)}
              icon={BarChart3}
              variant="primary"
            />
            <MetricCard
              title={`Net Profit${data.profit?.period ? ` — ${data.profit.period}` : ""}`}
              value={data.profit?.net_profit != null ? money(data.profit.net_profit) : "No closed period"}
              icon={DollarSign}
              variant="success"
            />
            <MetricCard
              title="Batches Running"
              value={data.production?.running ?? 0}
              icon={Factory}
              variant="info"
            />
            <MetricCard
              title="Machine Health (avg)"
              value={data.machine_health?.average_health != null ? `${data.machine_health.average_health}%` : "—"}
              icon={Activity}
              variant={machinesAtRisk > 0 ? "danger" : "success"}
            />
          </div>

          {/* Department panels */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">
            <Panel icon={Factory} title="Production">
              <Row label="Running" value={data.production?.running} />
              <Row label="Scheduled" value={data.production?.scheduled} />
              <Row label="Delayed" value={delayed} alert={delayed > 0} />
              <Row
                label="Lines active"
                value={`${data.production?.lines_running ?? 0} / ${data.production?.lines_total ?? 0}`}
              />
            </Panel>

            <Panel icon={Package} title="Inventory">
              <Row label="Items tracked" value={data.inventory?.total_items} />
              <Row label="Below reorder level" value={lowStock} alert={lowStock > 0} />
            </Panel>

            <Panel icon={Activity} title="Machine Health">
              <Row label="Total machines" value={data.machine_health?.total_machines} />
              <Row label="At risk" value={machinesAtRisk} alert={machinesAtRisk > 0} />
              <Row label="Average health" value={`${data.machine_health?.average_health ?? "—"}%`} />
            </Panel>

            <Panel icon={ShoppingCart} title="Procurement">
              <Row label="Open purchase orders" value={data.procurement?.open_purchase_orders} />
              <Row label="Committed spend" value={money(data.procurement?.open_po_value)} />
            </Panel>

            <Panel icon={BarChart3} title="Sales & Orders">
              <Row label="Open customer orders" value={data.sales?.open_orders} />
              <Row label="Revenue (30d)" value={money(data.sales?.revenue_last_30d)} />
            </Panel>

            <Panel icon={Users} title="Workforce">
              <Row label="Present today" value={data.workforce?.present_today} />
              <Row label="Active employees" value={data.workforce?.active_employees} />
            </Panel>
          </div>
        </motion.div>
      )}
    </MainLayout>
  );
}

function Panel({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2.5 mb-3">
        <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="font-semibold text-foreground">{title}</h3>
      </div>
      <div className="space-y-2">{children}</div>
    </Card>
  );
}

function Row({
  label,
  value,
  alert = false,
}: {
  label: string;
  value: React.ReactNode;
  alert?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1.5 font-medium text-foreground">
        {alert && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
        {value ?? "—"}
        {alert && <span className="text-xs font-normal text-amber-600">attention</span>}
      </span>
    </div>
  );
}
