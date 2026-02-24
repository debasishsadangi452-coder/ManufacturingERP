import {
  Factory,
  Package,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { ProductionChart } from "@/components/dashboard/ProductionChart";
import { RecentBatches } from "@/components/dashboard/RecentBatches";
import { InventoryStatus } from "@/components/dashboard/InventoryStatus";
import { OEEGauge } from "@/components/dashboard/OEEGauge";
import { QuickActions } from "@/components/dashboard/QuickActions";

const Index = () => {
  return (
    <MainLayout title="Dashboard" subtitle="Real-time overview of your beverage manufacturing operations">
      <div className="space-y-6">
        {/* Quick Actions */}
        <QuickActions />

        {/* Key Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Today's Production"
            value="28,450"
            change={12.5}
            changeLabel="vs yesterday"
            icon={Factory}
            variant="primary"
            delay={0}
          />
          <MetricCard
            title="Active Batches"
            value="8"
            change={-2}
            changeLabel="from target"
            icon={Clock}
            variant="info"
            delay={0.1}
          />
          <MetricCard
            title="Quality Rate"
            value="98.7%"
            change={0.3}
            changeLabel="vs last week"
            icon={CheckCircle}
            variant="success"
            delay={0.2}
          />
          <MetricCard
            title="Inventory Alerts"
            value="3"
            icon={AlertTriangle}
            variant="warning"
            delay={0.3}
          />
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <ProductionChart />
          </div>
          <div>
            <OEEGauge />
          </div>
        </div>

        {/* Bottom Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          <RecentBatches />
          <InventoryStatus />
        </div>
      </div>
    </MainLayout>
  );
};

export default Index;
