import { motion } from "framer-motion";
import { Plus, FileText, AlertCircle, BarChart3, ClipboardList } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const actions = [
  { label: "New Batch", icon: Plus, path: "/production", primary: true },
  { label: "Generate Report", icon: FileText, path: "/finance" },
  { label: "Log Issue", icon: AlertCircle, path: "/maintenance" },
  { label: "View Analytics", icon: BarChart3, path: "/projection" },
  { label: "Quality Check", icon: ClipboardList, path: "/quality" },
];

export function QuickActions() {
  const navigate = useNavigate();

  const handleAction = (label: string, path: string) => {
    toast.info(`Opening ${label}...`);
    navigate(path);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.3, delay: 0.1 }}
    >
      <div className="industrial-card p-6 border-blue-100 bg-blue-50/10">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="data-label text-blue-600/60">System Operations</span>
            <h2 className="text-lg font-bold text-slate-900">Quick Access Control</h2>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {actions.map((action) => (
              <button
                key={action.label}
                onClick={() => handleAction(action.label, action.path)}
                className={cn(
                  "flex flex-col items-center justify-center gap-3 p-5 rounded-lg border transition-all duration-200 group relative overflow-hidden",
                  action.primary 
                    ? "bg-blue-600 border-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-200" 
                    : "bg-white border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-600"
                )}
              >
                <div className={cn(
                  "p-2.5 rounded-md transition-transform duration-300 group-hover:scale-110 relative z-10",
                  action.primary ? "bg-white/10" : "bg-blue-50 text-blue-600"
                )}>
                  <action.icon className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest relative z-10">{action.label}</span>
                
                {action.primary && (
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
