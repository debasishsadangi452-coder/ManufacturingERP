import { motion } from "framer-motion";
import { Plus, FileText, AlertCircle, BarChart3, Truck, ClipboardList } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const actions = [
  { label: "New Batch", icon: Plus, variant: "premium" as const },
  { label: "Generate Report", icon: FileText, variant: "secondary" as const },
  { label: "Log Issue", icon: AlertCircle, variant: "secondary" as const },
  { label: "View Analytics", icon: BarChart3, variant: "secondary" as const },
  { label: "Quality Check", icon: ClipboardList, variant: "secondary" as const },
];

export function QuickActions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.3, delay: 0.1 }}
    >
      <div className="industrial-card p-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="data-label text-slate-400">Control Panel</span>
            <h2 className="text-lg font-bold text-slate-900">Quick Operations</h2>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {actions.map((action, index) => (
              <button
                key={action.label}
                className={cn(
                  "flex flex-col items-center justify-center gap-3 p-4 rounded-md border transition-all duration-200 group",
                  action.variant === "premium" 
                    ? "bg-slate-900 border-slate-900 text-white hover:bg-slate-800" 
                    : "bg-white border-slate-200 text-slate-600 hover:border-slate-400 hover:text-slate-900"
                )}
              >
                <div className={cn(
                  "p-2 rounded-md transition-transform duration-300 group-hover:scale-110",
                  action.variant === "premium" ? "bg-white/10" : "bg-slate-50"
                )}>
                  <action.icon className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest">{action.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
