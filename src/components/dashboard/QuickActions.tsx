import { motion } from "framer-motion";
import { Plus, FileText, AlertCircle, BarChart3, Truck, ClipboardList } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const actions = [
  { label: "New Batch", icon: Plus, variant: "premium" as const },
  { label: "Generate Report", icon: FileText, variant: "secondary" as const },
  { label: "Log Issue", icon: AlertCircle, variant: "secondary" as const },
  { label: "View Analytics", icon: BarChart3, variant: "secondary" as const },
  { label: "Schedule Delivery", icon: Truck, variant: "secondary" as const },
  { label: "Quality Check", icon: ClipboardList, variant: "secondary" as const },
];

export function QuickActions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
    >
      <Card variant="glass">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {actions.map((action, index) => (
              <motion.div
                key={action.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
              >
                <Button
                  variant={action.variant}
                  className="w-full h-auto flex-col gap-2 py-4"
                >
                  <action.icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{action.label}</span>
                </Button>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
