import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Calendar,
  Filter,
  Download,
  Loader2,
  Package,
  CheckCircle,
  Settings2,
  ChevronLeft,
  ChevronRight,
  Zap,
  Info,
  MoreVertical,
  Trash2,
  Edit2,
  Wrench,
  Clock,
  ShoppingBag,
  Activity,
  ArrowRight,
  GanttChartSquare,
  ClipboardList,
  FlaskConical,
  X,
  Factory,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  getRecipes,
  getProductionOrders,
  getItems,
  getWarehouses,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  addRecipeIngredient,
  createProductionOrder,
  startProductionOrder,
  completeProductionOrder,
  updateProductionOrder,
  getProductionLines,
  getMaintenanceTasks,
  getEquipment,
  createMaintenanceTask,
  getSalesOrders,
  getStock
} from "@/lib/api";
import { format, addHours, startOfDay, parseISO, isSameDay, addDays, subDays } from "date-fns";

export default function Production() {
  const queryClient = useQueryClient();
  const [showAddRecipeModal, setShowAddRecipeModal] = useState(false);
  const [showAddOrderModal, setShowAddOrderModal] = useState(false);
  const [showAddIngredientModal, setShowAddIngredientModal] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<any>(null);
  const [showEditRecipeModal, setShowEditRecipeModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState("schedule");
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [maintenanceForm, setMaintenanceForm] = useState({
    equipment: "",
    task_type: "corrective",
    priority: "medium",
    assignee: "",
    description: "",
  });

  const [newOrder, setNewOrder] = useState({ 
    recipe: "", 
    quantity: 5000, 
    line: "", 
    warehouse: "",
    start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm")
  });
  const [newRecipe, setNewRecipe] = useState({ 
    product: "", 
    name: "", 
    batch_size: 1000, 
    duration_hours: 4,
    instructions: "" 
  });

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedOrderToSchedule, setSelectedOrderToSchedule] = useState<any>(null);
  const [scheduleForm, setScheduleForm] = useState({
    line: "",
    start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

  const handleExport = () => {
    const rows = [
      ["Order ID", "Product", "Quantity", "Line", "Status", "Start Time", "End Time"],
      ...orders.map((o: any) => [
        o.id,
        o.product_name,
        o.quantity,
        o.line_name,
        o.status,
        o.start_time,
        o.end_time
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `production_intelligence_${new Date().toISOString().split('T')[0]}.csv`; a.click();
    toast.success("Operational Data Exported", { description: "Production logs have been serialized for reporting." });
  };

  // Queries
  const { data: recipes = [], isLoading: recipesLoading } = useQuery({
    queryKey: ['recipes'],
    queryFn: async () => (await getRecipes()).data
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['production-orders'],
    queryFn: async () => (await getProductionOrders()).data
  });

  const { data: items = [] } = useQuery({
    queryKey: ['items'],
    queryFn: async () => (await getItems()).data
  });

  const { data: salesOrders = [] } = useQuery({
    queryKey: ['sales-orders'],
    queryFn: async () => (await getSalesOrders()).data
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => (await getWarehouses()).data
  });

  const { data: lines = [], isLoading: linesLoading } = useQuery({
    queryKey: ['production-lines'],
    queryFn: async () => (await getProductionLines()).data
  });

  const { data: maintenanceTasks = [] } = useQuery({
    queryKey: ['maintenance-tasks'],
    queryFn: async () => (await getMaintenanceTasks()).data
  });

  const { data: equipment = [] } = useQuery({
    queryKey: ['equipment'],
    queryFn: async () => (await getEquipment()).data
  });

  const { data: stock = [] } = useQuery({
    queryKey: ['stock'],
    queryFn: async () => (await getStock()).data
  });

  // Mutations
  const createOrderMutation = useMutation({
    mutationFn: (data: any) => createProductionOrder(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast.success("Production Order Created");
      setShowAddOrderModal(false);
    }
  });

  const createRecipeMutation = useMutation({
    mutationFn: (data: any) => createRecipe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("New Formula Created");
      setShowAddRecipeModal(false);
      setNewRecipe({ product: "", name: "", batch_size: 1000, duration_hours: 4, instructions: "" });
    },
    onError: (error: any) => {
      toast.error("Failed to create formula", { description: error.response?.data?.detail || "Please select a product and try again." });
    }
  });

  const startOrderMutation = useMutation({
    mutationFn: (id: number) => startProductionOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast.success("Production Started", { description: "The batch is now running on the production line." });
    },
    onError: (error: any) => {
      toast.error("Failed to start", { description: error.response?.data?.error || "Check line availability." });
    }
  });

  const completeOrderMutation = useMutation({
    mutationFn: (id: number) => completeProductionOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success("Production Completed", { description: "Inventory has been updated automatically." });
    },
    onError: (error: any) => {
      const errorMsg = error.response?.data?.error || "Check if you have enough stock and ingredients.";
      toast.error("Production Failed", { description: errorMsg });
    }
  });

  const addIngredientMutation = useMutation({
    mutationFn: (data: any) => addRecipeIngredient(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Component Integrated", { description: "The raw material has been added to the formula." });
      setShowAddIngredientModal(false);
    }
  });

  const updateOrderMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => updateProductionOrder(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast.success("Batch Scheduled", { description: "Production line and time have been assigned." });
      setShowScheduleModal(false);
    }
  });

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const activeOrders = orders.filter((o: any) => o.status === 'running').length;

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400';
      case 'running': return 'bg-blue-600/10 border-blue-600/30 text-blue-600 dark:text-blue-400';
      case 'scheduled': return 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400';
      case 'delayed': return 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400';
      default: return 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500';
    }
  };

  return (
    <MainLayout title="Production" subtitle="Batch scheduling, work orders, and line performance">
      <div className="space-y-8 pb-20">

        {/* Operational Health Metrics */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "OEE Efficiency", value: "88.4%", icon: Activity, trend: "+2.4%", trendUp: true, color: "text-blue-500" },
            { label: "Active Work Orders", value: activeOrders.toString(), icon: Factory, sub: "Running across 2 lines" },
            { label: "Quality Compliance", value: "99.8%", icon: ShieldCheck, trend: "Optimal", trendColor: "text-emerald-500" },
            { label: "Next Changeover", value: "14:30", icon: Clock, sub: "Line B - Formula v2.4" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="relative group overflow-hidden border-none bg-white dark:bg-slate-900/50 shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{stat.label}</p>
                      <h3 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white uppercase">{stat.value}</h3>
                      {stat.trend ? (
                        <p className={cn("text-[10px] font-bold uppercase", stat.trendColor || (stat.trendUp ? "text-emerald-500" : "text-rose-500"))}>
                          {stat.trend} <span className="text-slate-400 font-medium">vs shift avg</span>
                        </p>
                      ) : (
                        <p className="text-[10px] font-bold text-slate-400 uppercase">{stat.sub}</p>
                      )}
                    </div>
                    <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center bg-slate-50 dark:bg-slate-950 transition-colors group-hover:bg-blue-600 group-hover:text-white", stat.color)}>
                      <stat.icon className="h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Timeline Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              <Button variant="ghost" size="icon" onClick={() => setSelectedDate(prev => subDays(prev, 1))} className="h-9 w-9 rounded-lg text-slate-500">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="px-4 py-1.5 flex flex-col items-center min-w-[140px]">
                <span className="text-[10px] font-semibold uppercase text-blue-600 tracking-tighter">Production Date</span>
                <span className="text-xs font-semibold text-slate-900 dark:text-white uppercase">{format(selectedDate, "MMM dd, yyyy")}</span>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setSelectedDate(prev => addDays(prev, 1))} 
                className="h-9 w-9 rounded-lg text-slate-500 disabled:opacity-20"
                disabled={isSameDay(selectedDate, new Date()) || selectedDate > new Date()}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              {[
                { id: 'schedule', label: 'Timeline', icon: Calendar },
                { id: 'recipes', label: 'Formulas', icon: FlaskConical },
                { id: 'lines', label: 'Capacity', icon: Factory },
              ].map((tab) => (
                <Button 
                  key={tab.id}
                  variant={activeTab === tab.id ? "default" : "ghost"} 
                  size="sm" 
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "rounded-lg px-4 h-9 text-[10px] font-bold uppercase tracking-widest transition-all",
                    activeTab === tab.id ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-400 hover:text-blue-500"
                  )}
                >
                  <tab.icon className="h-3.5 w-3.5 mr-2" />
                  {tab.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              className="h-10 px-4 rounded-xl border-blue-600/20 text-blue-600 font-black text-[9px] uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all"
              onClick={handleExport}
            >
               <Download className="mr-2 h-4 w-4" /> Export Intelligence
            </Button>
            {activeTab === 'schedule' && (
              <Button 
                variant="premium" 
                className="h-10 px-6 rounded-xl font-black text-[9px] uppercase tracking-[0.2em] shadow-xl shadow-blue-600/30"
                onClick={() => setShowAddOrderModal(true)}
              >
                <Plus className="mr-2 h-4 w-4" /> New Batch
              </Button>
            )}
            {activeTab === 'recipes' && (
              <Button 
                variant="premium" 
                className="h-10 px-6 rounded-xl font-black text-[9px] uppercase tracking-[0.2em] shadow-xl shadow-blue-600/30"
                onClick={() => setShowAddRecipeModal(true)}
              >
                <Plus className="mr-2 h-4 w-4" /> New Formula
              </Button>
            )}
          </div>
        </div>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {activeTab === "schedule" && (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="relative rounded-2xl border border-blue-50 dark:border-blue-900/10 bg-white dark:bg-slate-950 overflow-hidden shadow-sm"
            >
              <div className="overflow-x-auto scrollbar-thin pb-2">
                <div className="min-w-[2640px] relative">
                  
                  {/* Timeline Header */}
                  <div className="sticky top-0 z-30 flex bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-blue-50 dark:border-blue-900/20">
                    <div className="w-[240px] shrink-0 p-4 border-r border-blue-50 dark:border-blue-900/20 flex items-center gap-2">
                      <div className="h-6 w-6 rounded bg-blue-600/10 flex items-center justify-center">
                        <Activity className="h-3.5 w-3.5 text-blue-600" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Asset Scheduler</span>
                    </div>
                    <div className="flex-1 grid grid-cols-[repeat(24,minmax(0,1fr))]">
                      {hours.map(h => (
                        <div key={h} className="h-14 flex flex-col items-center justify-center border-r border-blue-50/30 dark:border-blue-900/5 last:border-r-0">
                          <span className="text-[10px] font-bold text-slate-500">{h.toString().padStart(2, '0')}:00</span>
                          <div className="mt-1 h-1 w-1 rounded-full bg-slate-200 dark:bg-slate-800" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Current Time Indicator Area */}
                  <div className="absolute inset-y-0 left-[240px] right-0 pointer-events-none z-20 overflow-hidden">
                    {isSameDay(selectedDate, new Date()) && (
                      <div 
                        className="absolute top-0 bottom-0 w-px bg-rose-500"
                        style={{ 
                          left: `${((new Date().getHours() + new Date().getMinutes() / 60) / 24) * 100}%`,
                          boxShadow: '0 0 8px rgba(244, 63, 94, 0.4)'
                        }}
                      >
                        <div className="absolute top-0 -left-1 h-2 w-2 rounded-full bg-rose-500" />
                      </div>
                    )}
                  </div>

                  {/* Production Lines Rows */}
                  <div className="divide-y divide-blue-50 dark:divide-blue-900/10">
                    {lines.map((line: any) => {
                      const lineOrders = orders
                        .filter((o: any) => o.line === line.id && o.start_time && isSameDay(parseISO(o.start_time), selectedDate))
                        .sort((a: any, b: any) => parseISO(a.start_time).getTime() - parseISO(b.start_time).getTime());

                      // Calculate overlapping levels
                      const levels: any[][] = [];
                      const ordersWithLevels = lineOrders.map((order: any) => {
                        let level = 0;
                        const start = parseISO(order.start_time).getTime();
                        const durationMs = (order.quantity / (line.capacity || 1000)) * 3600000;
                        const end = start + durationMs;

                        while (levels[level] && levels[level].some(other => {
                          const otherStart = parseISO(other.start_time).getTime();
                          const otherDurationMs = (other.quantity / (line.capacity || 1000)) * 3600000;
                          const otherEnd = otherStart + otherDurationMs;
                          return start < otherEnd && end > otherStart;
                        })) {
                          level++;
                        }

                        if (!levels[level]) levels[level] = [];
                        levels[level].push(order);
                        return { ...order, level };
                      });

                      const maxLevel = levels.length;

                      return (
                        <div key={line.id} className="flex group transition-colors" style={{ minHeight: `${Math.max(120, maxLevel * 80 + 40)}px` }}>
                          {/* Line Sidebar (Sticky) */}
                          <div className="sticky left-0 z-20 w-[240px] shrink-0 p-6 bg-white dark:bg-slate-950 border-r border-blue-50 dark:border-blue-900/20 flex flex-col justify-center gap-2 group-hover:bg-slate-50/50 dark:group-hover:bg-slate-900/30 transition-colors">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">{line.name}</span>
                              <div className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                line.is_active ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                              )} />
                            </div>
                            <div className="space-y-1">
                              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{line.location}</p>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="h-4 px-1.5 text-[8px] font-bold border-blue-100 dark:border-blue-900/30 text-blue-600">
                                  {line.capacity} U/HR
                                </Badge>
                                <span className="text-[8px] font-bold text-slate-300 uppercase">{line.is_active ? "Ready" : "Offline"}</span>
                              </div>
                            </div>
                          </div>

                          {/* Line Tracks */}
                          <div className="flex-1 relative bg-slate-50/30 dark:bg-slate-900/10">
                            {/* Grid Lines */}
                            <div className="absolute inset-0 grid grid-cols-[repeat(24,minmax(0,1fr))] pointer-events-none">
                              {hours.map(h => <div key={h} className="border-r border-blue-50/20 dark:border-blue-900/5 last:border-r-0" />)}
                            </div>

                            {/* Batch Blocks */}
                            {ordersWithLevels.map((order: any) => {
                              const start = parseISO(order.start_time);
                              const hoursFromStart = start.getHours() + (start.getMinutes() / 60);
                              const durationHours = order.quantity / (line.capacity || 1000);
                              const product = items.find((i: any) => i.id === order.recipe_info?.product);

                              return (
                                <motion.div
                                  key={order.id}
                                  initial={{ opacity: 0, scale: 0.9 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  className={cn(
                                    "absolute h-[64px] rounded-xl border p-3 flex flex-col justify-between cursor-pointer group/block shadow-sm hover:shadow-lg hover:z-10 transition-all",
                                    getStatusStyle(order.status)
                                  )}
                                  style={{
                                    left: `${(hoursFromStart / 24) * 100}%`,
                                    width: `${(durationHours / 24) * 100}%`,
                                    top: `${order.level * 80 + 20}px`
                                  }}
                                  onClick={() => setSelectedOrderToSchedule(order)}
                                >
                                  <div className="flex items-start justify-between gap-2 overflow-hidden">
                                    <div className="flex flex-col gap-0.5 overflow-hidden">
                                      <span className="text-[11px] font-black uppercase truncate">
                                        {items.find((i: any) => String(i.id) === String(order.recipe_info?.product))?.name || 
                                         order.product_name || 
                                         order.recipe_info?.name || 
                                         "Production Batch"}
                                      </span>
                                      <span className="text-[9px] font-bold opacity-60 uppercase tracking-tighter">ID: PRD-{order.id}</span>
                                    </div>
                                    <Badge variant="glass" className="h-5 px-2 text-[9px] font-bold border-none bg-white/20 shrink-0">
                                      {order.quantity} U
                                    </Badge>
                                  </div>
                                  <div className="flex items-center justify-between text-[9px] font-bold opacity-60">
                                    <span>{format(start, "HH:mm")}</span>
                                    <ArrowRight className="h-2 w-2" />
                                    <span>{format(addHours(start, durationHours), "HH:mm")}</span>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "recipes" && (
            <motion.div
              key="recipes-grid"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
            >
              {recipes.map((recipe: any) => {
                const product = items.find((i: any) => i.id === recipe.product);
                return (
                  <Card key={recipe.id} variant="glass" className="group overflow-hidden hover:border-blue-500/30 transition-all duration-300">
                    <CardHeader className="p-6 bg-white dark:bg-slate-900 border-b border-blue-50 dark:border-blue-900/10">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
                          <FlaskConical className="h-6 w-6" />
                        </div>
                        <div className="space-y-1">
                          <CardTitle className="text-base font-semibold tracking-tight text-slate-900 dark:text-white uppercase">{product?.name || 'UNKNOWN'}</CardTitle>
                          <CardDescription className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Formula: v{recipe.id}.0</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="space-y-3">
                        <h4 className="text-xs font-medium text-muted-foreground text-blue-600/60">Ingredients</h4>
                        <div className="rounded-xl border border-blue-50 dark:border-blue-900/10 overflow-hidden divide-y divide-blue-50 dark:divide-blue-900/10">
                          {recipe.ingredients?.map((ing: any) => (
                            <div key={ing.id} className="flex justify-between items-center p-3 text-xs bg-slate-50/50 dark:bg-slate-950/50">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                                <span className="font-bold text-slate-700 dark:text-slate-300">{ing.item_name}</span>
                              </div>
                              <span className="font-semibold text-blue-600 dark:text-blue-400">{ing.quantity} <span className="text-[10px] text-slate-400">/ UNIT</span></span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-900/50 border-t border-blue-50 dark:border-blue-900/10 gap-2">
                      <Button variant="ghost" className="flex-1 h-9 rounded-xl font-semibold text-[10px] uppercase tracking-widest text-slate-500 hover:text-blue-600">
                        <Edit2 className="h-3.5 w-3.5 mr-2" /> Modify
                      </Button>
                      <Button
                        className="flex-1 h-9 rounded-xl bg-blue-600/10 hover:bg-blue-600 text-blue-600 hover:text-white font-semibold text-[10px] uppercase tracking-widest transition-all"
                        onClick={() => {
                          setSelectedRecipe(recipe);
                          setShowAddIngredientModal(true);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5 mr-2" /> Add Component
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </motion.div>
          )}

          {activeTab === "lines" && (
            <motion.div
              key="lines-grid"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {lines.map((line: any) => (
                <Card key={line.id} variant="glass" className="p-6 space-y-6 group hover:border-blue-500/30 transition-all">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h4 className="text-lg font-bold text-slate-900 dark:text-white uppercase tracking-tight">{line.name}</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{line.location}</p>
                    </div>
                    <Badge variant={line.is_active ? "success" : "destructive"} className="uppercase font-bold text-[9px] h-5">
                      {line.is_active ? "Operational" : "Maintenance"}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-blue-50 dark:border-blue-900/10">
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Peak Capacity</p>
                      <p className="text-xl font-bold text-blue-600">{line.capacity} <span className="text-[10px] text-slate-400 font-medium">U/HR</span></p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-blue-50 dark:border-blue-900/10">
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Shift Load</p>
                      <p className="text-xl font-bold text-slate-900 dark:text-white">72%</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      <span>Mechanical Health</span>
                      <span className="text-emerald-500">Optimum</span>
                    </div>
                    <Progress value={94} className="h-1.5 [&>div]:bg-blue-600" />
                  </div>

                  <Button variant="ghost" className="w-full h-10 rounded-xl font-semibold uppercase text-[10px] tracking-widest text-slate-500 hover:bg-slate-100 transition-all">
                    <Settings2 className="h-3.5 w-3.5 mr-2" /> Unit Calibration
                  </Button>
                </Card>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Requisition Button Context in Work Orders */}
        {activeTab === 'schedule' && (
           <div className="mt-12 space-y-6">
              <div className="flex items-center justify-between">
                 <h3 className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-blue-600" />
                    Active Work Orders Registry
                 </h3>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {orders
                  .filter((o: any) => o.status !== 'completed')
                  .sort((a: any, b: any) => b.id - a.id)
                  .map((order: any) => {
                  const product = items.find((i: any) => i.id === order.recipe_info?.product);
                  const productName = product?.name || order.product_name || order.recipe_info?.name || "Production Batch";
                  return (
                    <Card key={order.id} variant="glass" className="flex flex-col border-none shadow-xl bg-white dark:bg-slate-900/50">
                      <CardHeader className="p-5 border-b border-blue-50 dark:border-blue-900/10">
                        <div className="flex justify-between items-start">
                          <Badge className={cn("text-[8px] font-black uppercase border-none", getStatusStyle(order.status))}>
                            {order.status}
                          </Badge>
                          <span className="text-[10px] font-black text-blue-600">ID: PRD-{order.id}</span>
                        </div>
                        <CardTitle className="text-base font-black uppercase tracking-tight text-slate-900 dark:text-white mt-3">
                          {productName}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-5 flex-1 space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <p className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest">Target Output</p>
                            <p className="text-xl font-semibold text-slate-900 dark:text-white">{order.quantity} <span className="text-xs text-slate-400">{product?.unit}</span></p>
                          </div>
                        </div>

                        <div className="space-y-3 pt-4 border-t border-blue-50 dark:border-blue-900/10">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Clock className="h-3.5 w-3.5 text-slate-400" />
                              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Scheduled Start</span>
                            </div>
                            <span className="text-[10px] font-semibold text-slate-900 dark:text-white uppercase">
                              {order.start_time ? format(parseISO(order.start_time), "MMM dd, HH:mm") : 'QUEUED'}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-900/50 border-t border-blue-50 dark:border-blue-900/10 gap-2">
                        {order.status === 'scheduled' && (
                          <>
                            <Button
                              variant="outline"
                              className="flex-1 h-10 rounded-xl border-blue-600/20 text-blue-600 font-semibold text-[10px] uppercase tracking-widest"
                              onClick={() => toast.success("Material Requisition Authorized", { description: "Raw materials have been allocated for PRD-" + order.id })}
                            >
                              <ClipboardList className="h-3 w-3 mr-2" /> Requisition
                            </Button>
                            <Button
                              className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] uppercase tracking-widest"
                              onClick={() => startOrderMutation.mutate(order.id)}
                            >
                              <Zap className="h-3 w-3 mr-2" /> Start Run
                            </Button>
                          </>
                        )}
                        {order.status === 'running' && (
                          <Button
                            className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[10px] uppercase tracking-widest"
                            onClick={() => completeOrderMutation.mutate(order.id)}
                          >
                            <CheckCircle className="h-3 w-3 mr-2" /> Complete Batch
                          </Button>
                        )}
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
           </div>
        )}
      </div>

      {/* Add Order Modal */}
      <AnimatePresence>
        {showAddOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-border">
                <h3 className="text-lg font-bold text-foreground">New Production Batch</h3>
                <p className="text-sm text-muted-foreground mt-1">Configure parameters for the production run</p>
              </div>
              <div className="p-8 space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Formula / Recipe</Label>
                  <Select onValueChange={(v) => setNewOrder({...newOrder, recipe: v})}>
                    <SelectTrigger className="h-10 bg-background border-border text-foreground">
                      <SelectValue placeholder="Select a recipe..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {recipes.map((r: any) => (
                        <SelectItem key={r.id} value={r.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">
                          {items.find((i: any) => String(i.id) === String(r.product))?.name || r.name || `Formula v${r.id}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Production Line</Label>
                  <Select onValueChange={(v) => setNewOrder({...newOrder, line: v})}>
                    <SelectTrigger className="h-10 bg-background border-border text-foreground">
                      <SelectValue placeholder="Select production line..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {lines.map((l: any) => (
                        <SelectItem key={l.id} value={l.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">
                          {l.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Quantity</Label>
                    <Input
                      type="number"
                      value={newOrder.quantity}
                      onChange={(e) => setNewOrder({...newOrder, quantity: parseInt(e.target.value)})}
                      className="h-10 bg-background border-border text-foreground"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Scheduled Start Time</Label>
                    <Input
                      type="datetime-local"
                      value={newOrder.start_time}
                      onChange={(e) => setNewOrder({...newOrder, start_time: e.target.value})}
                      className="h-10 bg-background border-border text-foreground"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Warehouse</Label>
                  <Select onValueChange={(v) => setNewOrder({...newOrder, warehouse: v})}>
                    <SelectTrigger className="h-10 bg-background border-border text-foreground">
                      <SelectValue placeholder="Select warehouse..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {warehouses.map((w: any) => (
                        <SelectItem key={w.id} value={w.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{w.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="p-6 border-t border-border flex gap-4">
                <Button variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setShowAddOrderModal(false)}>Cancel</Button>
                <Button
                  className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary/90 text-white"
                  onClick={() => createOrderMutation.mutate(newOrder)}
                  disabled={createOrderMutation.isPending}
                >
                  {createOrderMutation.isPending ? "Creating..." : "Create Batch"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Recipe Modal */}
      <AnimatePresence>
        {showAddRecipeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-border">
                <h3 className="text-lg font-bold text-foreground">New Formula</h3>
                <p className="text-sm text-muted-foreground mt-1">Select the finished product for this recipe</p>
              </div>
              <div className="p-8 space-y-5 max-h-[60vh] overflow-y-auto">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Formula Name / Version</Label>
                  <Input 
                    placeholder="e.g. Classic Lager v2.1" 
                    value={newRecipe.name}
                    onChange={(e) => setNewRecipe({...newRecipe, name: e.target.value})}
                    className="h-10 bg-background border-border text-foreground"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Base Product (Finished Good)</Label>
                  <Select onValueChange={(v) => setNewRecipe({...newRecipe, product: v})}>
                    <SelectTrigger className="h-10 bg-background border-border text-foreground">
                      <SelectValue placeholder="Select finished good..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {items.filter((i: any) => i.category === "finished_good").map((item: any) => (
                        <SelectItem key={item.id} value={item.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{item.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Std Batch Size (L)</Label>
                    <Input 
                      type="number"
                      value={newRecipe.batch_size}
                      onChange={(e) => setNewRecipe({...newRecipe, batch_size: parseInt(e.target.value)})}
                      className="h-10 bg-background border-border text-foreground"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Est. Duration (Hrs)</Label>
                    <Input 
                      type="number"
                      value={newRecipe.duration_hours}
                      onChange={(e) => setNewRecipe({...newRecipe, duration_hours: parseInt(e.target.value)})}
                      className="h-10 bg-background border-border text-foreground"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Manufacturing Instructions</Label>
                  <Textarea 
                    placeholder="Describe the production steps, temperature requirements, etc."
                    value={newRecipe.instructions}
                    onChange={(e) => setNewRecipe({...newRecipe, instructions: e.target.value})}
                    className="min-h-[100px] bg-background border-border text-foreground resize-none"
                  />
                </div>
              </div>
              <div className="p-6 border-t border-border flex gap-4">
                <Button variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setShowAddRecipeModal(false)}>Cancel</Button>
                <Button
                  className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary/90 text-white"
                  onClick={() => createRecipeMutation.mutate({ product: parseInt(newRecipe.product) })}
                  disabled={createRecipeMutation.isPending || !newRecipe.product}
                >
                  {createRecipeMutation.isPending ? "Creating..." : "Create Formula"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Schedule Modal */}
      <AnimatePresence>
        {selectedOrderToSchedule && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setSelectedOrderToSchedule(null)}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="px-8 py-6 border-b border-border">
                <h3 className="text-lg font-bold text-foreground">Schedule Production Order</h3>
                <p className="text-sm text-muted-foreground mt-1">Assign a production line and start time</p>
              </div>
              <div className="p-8 space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Production Line</Label>
                  <Select
                    value={scheduleForm.line}
                    onValueChange={(v) => setScheduleForm({...scheduleForm, line: v})}
                  >
                    <SelectTrigger className="h-10 bg-background border-border text-foreground">
                      <SelectValue placeholder="Select line..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {lines.map((line: any) => (
                        <SelectItem key={line.id} value={line.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{line.name} ({line.location})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Start Time</Label>
                  <Input
                    type="datetime-local"
                    value={scheduleForm.start_time}
                    onChange={(e) => setScheduleForm({...scheduleForm, start_time: e.target.value})}
                    className="h-10 bg-background border-border text-foreground"
                  />
                </div>
              </div>
              <div className="p-6 border-t border-border flex gap-4">
                <Button variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setSelectedOrderToSchedule(null)}>Cancel</Button>
                <Button
                  className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary/90 text-white"
                  onClick={() => updateOrderMutation.mutate({ id: selectedOrderToSchedule.id, data: scheduleForm })}
                  disabled={updateOrderMutation.isPending}
                >
                  {updateOrderMutation.isPending ? "Saving..." : "Save Schedule"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Add Ingredient Modal */}
      <AnimatePresence>
        {showAddIngredientModal && selectedRecipe && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-border">
                <h3 className="text-lg font-bold text-foreground">Add Ingredient</h3>
                <p className="text-sm text-muted-foreground mt-1">Select raw material and quantity per unit produced</p>
              </div>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const item = formData.get('item');
                const quantity = formData.get('quantity');
                if (item && quantity) {
                  addIngredientMutation.mutate({
                    recipe: selectedRecipe.id,
                    item: parseInt(item.toString()),
                    quantity: parseFloat(quantity.toString())
                  });
                }
              }}>
                <div className="p-8 space-y-5">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Raw Material</Label>
                    <Select name="item" required>
                      <SelectTrigger className="h-10 bg-background border-border text-foreground">
                        <SelectValue placeholder="Select material..." />
                      </SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        {items.filter((i: any) => !i.is_finished_good).map((item: any) => (
                          <SelectItem key={item.id} value={item.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{item.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Quantity per unit</Label>
                    <Input
                      name="quantity"
                      type="number"
                      step="0.0001"
                      placeholder="0.00"
                      required
                      className="h-10 bg-background border-border text-foreground"
                    />
                  </div>
                </div>
                <div className="p-6 border-t border-border flex gap-4">
                  <Button type="button" variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setShowAddIngredientModal(false)}>Cancel</Button>
                  <Button
                    type="submit"
                    className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary/90 text-white"
                    disabled={addIngredientMutation.isPending}
                  >
                    {addIngredientMutation.isPending ? "Adding..." : "Add Ingredient"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
