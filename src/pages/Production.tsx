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
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

  const [newOrder, setNewOrder] = useState({ recipe: "", quantity: 5000, line: "", warehouse: "" });

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedOrderToSchedule, setSelectedOrderToSchedule] = useState<any>(null);
  const [scheduleForm, setScheduleForm] = useState({
    line: "",
    start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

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

  const updateOrderMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => updateProductionOrder(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast.success("Batch Scheduled", { description: "Production line and time have been assigned." });
      setShowScheduleModal(false);
    }
  });

  const hours = Array.from({ length: 24 }, (_, i) => i);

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

        {/* Production Stats */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Active Batches", value: orders.filter(o => o.status === 'running').length, icon: Activity, trend: "Normal", trendColor: "text-emerald-500" },
            { label: "Line Utilization", value: "84%", icon: GanttChartSquare, trend: "+4%", trendUp: true },
            { label: "Quality Pass Rate", value: "99.2%", icon: CheckCircle, trend: "Optimal", trendColor: "text-blue-500" },
            { label: "Next Scheduled", value: "14:30", icon: Clock, sub: "Line B - Classic Cola" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="relative group overflow-hidden hover:border-blue-500/50 transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground text-slate-400">{stat.label}</p>
                      <h3 className="kpi-value text-slate-900 dark:text-white">{stat.value}</h3>
                      {stat.trend && (
                        <p className={cn("text-[10px] font-bold uppercase", stat.trendColor || (stat.trendUp ? "text-emerald-500" : "text-rose-500"))}>
                          {stat.trend} <span className="text-slate-400">vs target</span>
                        </p>
                      )}
                      {stat.sub && <p className="text-[10px] font-bold text-slate-400 uppercase truncate">{stat.sub}</p>}
                    </div>
                    <div className="h-12 w-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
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
              <Button variant="ghost" size="icon" onClick={() => setSelectedDate(prev => addDays(prev, 1))} className="h-9 w-9 rounded-lg text-slate-500">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              <TabsList className="bg-transparent border-none p-0 h-auto gap-1">
                {[
                  { id: "schedule", label: "Timeline", icon: GanttChartSquare },
                  { id: "orders", label: "Batches", icon: ClipboardList },
                  { id: "recipes", label: "Formulas", icon: FlaskConical },
                ].map((tab) => (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    className="rounded-lg px-4 h-9 text-[11px] font-semibold uppercase tracking-wider data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-blue-600 data-[state=active]:shadow-sm transition-all"
                  >
                    <tab.icon className="h-3.5 w-3.5 mr-2" />
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              className="h-9 px-4 rounded border border-border text-sm font-medium"
            >
              <Zap className="mr-2 h-4 w-4 text-amber-500" /> AI Optimize
            </Button>
            <Button
              className="h-9 px-4 rounded bg-primary hover:bg-primary/90 text-white text-sm font-medium"
              onClick={() => setShowAddOrderModal(true)}
            >
              <Plus className="mr-2 h-4 w-4" /> New Batch
            </Button>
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
            >
              <Card variant="glass" className="overflow-hidden border-none shadow-none">
                <CardContent className="p-0 overflow-x-auto">
                  <div className="min-w-[1400px]">
                    {/* Time Scale */}
                    <div className="grid grid-cols-[200px_repeat(24,1fr)] bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/20">
                      <div className="p-4 flex items-center gap-2 border-r border-blue-50 dark:border-blue-900/20">
                        <Activity className="h-4 w-4 text-blue-600" />
                        <span className="text-xs font-medium text-muted-foreground text-slate-500">Production Line</span>
                      </div>
                      {hours.map(h => (
                        <div key={h} className="p-4 text-center border-r border-blue-50/30 dark:border-blue-900/10 last:border-r-0">
                          <span className="text-[10px] font-semibold text-slate-400">{h.toString().padStart(2, '0')}:00</span>
                        </div>
                      ))}
                    </div>

                    {/* Production Lines */}
                    {lines.map((line: any) => (
                      <div key={line.id} className="grid grid-cols-[200px_repeat(24,1fr)] min-h-[100px] border-b border-blue-50 dark:border-blue-900/10 group">
                        <div className="p-6 border-r border-blue-50 dark:border-blue-900/20 bg-white/30 dark:bg-slate-950/30 flex flex-col justify-center gap-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{line.name}</span>
                            <Badge variant={line.is_active ? "glass" : "destructive"} className="h-4 px-1 text-[8px] font-semibold">{line.is_active ? "LIVE" : "DOWN"}</Badge>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{line.location}</p>
                            <p className="text-[9px] font-semibold text-blue-600 dark:text-blue-400 uppercase">{line.capacity} U/HR</p>
                          </div>
                        </div>

                        <div className="relative col-span-24 flex items-center p-2">
                          {/* Subtle Grid Lines */}
                          <div className="absolute inset-0 grid grid-cols-24 pointer-events-none">
                            {hours.map(h => <div key={h} className="border-r border-slate-100 dark:border-slate-800/30 last:border-0" />)}
                          </div>

                          {/* Batch Blocks */}
                          {orders.filter((o: any) => o.line === line.id && o.start_time && isSameDay(parseISO(o.start_time), selectedDate)).map((order: any) => {
                            const start = parseISO(order.start_time);
                            const startHour = start.getHours() + (start.getMinutes() / 60);
                            const duration = order.quantity / (line.capacity || 100);

                            return (
                              <motion.div
                                key={order.id}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className={cn(
                                  "absolute h-14 rounded-xl border-2 flex flex-col justify-center px-4 shadow-sm group/batch transition-all hover:shadow-xl hover:-translate-y-1 z-10",
                                  getStatusStyle(order.status)
                                )}
                                style={{
                                  left: `${(startHour / 24) * 100}%`,
                                  width: `${(duration / 24) * 100}%`,
                                  minWidth: '80px'
                                }}
                              >
                                <div className="flex items-center gap-2 mb-1 overflow-hidden">
                                  <Package className="h-3 w-3 shrink-0" />
                                  <span className="text-[10px] font-semibold uppercase tracking-tighter truncate">{order.recipe_name}</span>
                                </div>
                                <div className="flex justify-between items-center text-[9px] font-semibold uppercase">
                                  <span>{format(start, "HH:mm")}</span>
                                  <span className="opacity-60">{order.quantity} U</span>
                                </div>

                                {/* Progress bar for running batches */}
                                {order.status === 'running' && (
                                  <div className="absolute bottom-0 left-0 w-full h-1 bg-white/20 overflow-hidden rounded-b-lg">
                                    <motion.div
                                      className="h-full bg-white"
                                      initial={{ width: "0%" }}
                                      animate={{ width: "65%" }}
                                      transition={{ duration: 2, repeat: Infinity, repeatType: "reverse" }}
                                    />
                                  </div>
                                )}
                              </motion.div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeTab === "orders" && (
            <motion.div
              key="orders-grid"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
            >
              {orders.map((order: any, idx) => {
                const recipe = recipes.find((r: any) => r.id === order.recipe);
                const product = items.find((i: any) => i.id === recipe?.product);

                return (
                  <Card key={order.id} variant="glass" className="group overflow-hidden hover:border-blue-500/30 transition-all duration-300">
                    <CardHeader className="p-6 bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <CardTitle className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white uppercase truncate max-w-[200px]">
                            {product?.name || 'Processing...'}
                          </CardTitle>
                          <CardDescription className="text-[10px] font-bold text-blue-600/60 uppercase tracking-widest">BATCH ID: ORD-{order.id}</CardDescription>
                        </div>
                        <div className={cn("px-2.5 py-1 rounded-full text-xs text-muted-foreground", getStatusStyle(order.status))}>
                          {order.status}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <p className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest">Yield Target</p>
                          <p className="text-xl font-semibold text-slate-900 dark:text-white">{order.quantity} <span className="text-xs text-slate-400">{product?.unit}</span></p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest">Est. Duration</p>
                          <p className="text-xl font-semibold text-slate-900 dark:text-white">4.5 <span className="text-xs text-slate-400">HRS</span></p>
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
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Activity className="h-3.5 w-3.5 text-slate-400" />
                            <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Production Line</span>
                          </div>
                          <span className="text-[10px] font-semibold text-slate-900 dark:text-white uppercase">
                            {lines.find(l => l.id === order.line)?.name || 'UNASSIGNED'}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-900/50 border-t border-blue-50 dark:border-blue-900/10 gap-2">
                      {order.status === 'scheduled' && (
                        <Button
                          className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] uppercase tracking-widest"
                          onClick={() => startOrderMutation.mutate(order.id)}
                        >
                          <Zap className="h-3 w-3 mr-2" /> Start Run
                        </Button>
                      )}
                      {order.status === 'running' && (
                        <Button
                          className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[10px] uppercase tracking-widest"
                          onClick={() => completeOrderMutation.mutate(order.id)}
                        >
                          <CheckCircle className="h-3 w-3 mr-2" /> Complete Batch
                        </Button>
                      )}
                      <Button variant="ghost" className="h-10 w-10 rounded-xl text-slate-400 hover:text-blue-600">
                        <Info className="h-4 w-4" />
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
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
                          setNewOrder({ ...newOrder, recipe: recipe.id.toString(), quantity: 5000 });
                          setShowAddOrderModal(true);
                        }}
                      >
                        Create Order
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modals - Same Premium Pattern */}
      <AnimatePresence>
        {showAddOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-lg">
              <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl">
                <div className="flex justify-between items-center mb-8">
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">New Work Order</h3>
                    <p className="text-[10px] font-bold text-blue-600/60 uppercase tracking-widest">Create a new production batch</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setShowAddOrderModal(false)} className="rounded-full h-8 w-8 text-slate-400"><X className="h-4 w-4" /></Button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground text-slate-500">Target Formula</Label>
                    <Select value={newOrder.recipe} onValueChange={(v) => setNewOrder({ ...newOrder, recipe: v })}>
                      <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold">
                        <SelectValue placeholder="Select Recipe" />
                      </SelectTrigger>
                      <SelectContent>
                        {recipes.map((r: any) => (
                          <SelectItem key={r.id} value={r.id.toString()} className="text-xs font-bold uppercase">{items.find((i: any) => i.id === r.product)?.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Target Quantity</Label>
                      <Input
                        type="number"
                        className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold"
                        value={newOrder.quantity}
                        onChange={(e) => setNewOrder({ ...newOrder, quantity: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Production Line</Label>
                      <Select value={newOrder.line} onValueChange={(v) => setNewOrder({ ...newOrder, line: v })}>
                        <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold">
                          <SelectValue placeholder="Select Line" />
                        </SelectTrigger>
                        <SelectContent>
                          {lines.map((l: any) => (
                            <SelectItem key={l.id} value={l.id.toString()} className="text-xs font-bold uppercase">{l.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="pt-4 flex gap-4">
                    <Button variant="ghost" className="flex-1 h-12 rounded-xl font-semibold uppercase text-xs text-slate-500" onClick={() => setShowAddOrderModal(false)}>Cancel</Button>
                    <Button
                      className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-xs shadow-lg shadow-blue-200"
                      disabled={!newOrder.recipe || createOrderMutation.isPending}
                      onClick={() => createOrderMutation.mutate({ recipe: parseInt(newOrder.recipe), quantity: newOrder.quantity, line: newOrder.line ? parseInt(newOrder.line) : undefined })}
                    >
                      {createOrderMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Order"}
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
