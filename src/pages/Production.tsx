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
  Share2,
  Info,
  MoreVertical,
  Trash2,
  Edit2,
  Wrench,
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
import { Clock, ShoppingBag } from "lucide-react";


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
  const createRecipeMutation = useMutation({
    mutationFn: (data: { product: number }) => createRecipe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Recipe Created");
      setShowAddRecipeModal(false);
    }
  });

  const deleteRecipeMutation = useMutation({
    mutationFn: deleteRecipe,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Recipe deleted");
    }
  });

  const updateRecipeMutation = useMutation({
    mutationFn: ({ id, data }: { id: number, data: any }) => updateRecipe(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Recipe updated");
      setShowEditRecipeModal(false);
    }
  });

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
      const errorMsg = error.response?.data?.error || error.response?.data?.errors?.[0] || "Check if you have enough stock and ingredients.";
      toast.error("Production Failed", { description: errorMsg });
    }
  });

  const updateOrderMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => updateProductionOrder(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast.success("Batch Scheduled", { description: "Production line and time have been assigned." });
      setShowScheduleModal(false);
      setSelectedOrderToSchedule(null);
    },
    onError: (error: any) => {
      toast.error("Scheduling Failed", { description: error.response?.data?.error || "Could not schedule batch." });
    }
  });

  const addIngredientMutation = useMutation({
    mutationFn: (data: any) => addRecipeIngredient(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Ingredient Added");
      setShowAddIngredientModal(false);
    },
    onError: (error: any) => {
       toast.error("Failed to add ingredient", { description: error.response?.data?.detail || "Something went wrong" });
    }
  });

  const createMaintenanceMutation = useMutation({
    mutationFn: createMaintenanceTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] });
      toast.success("Maintenance Request Sent", {
        description: "The technical team has been notified."
      });
      setShowMaintenanceModal(false);
      setMaintenanceForm({
        equipment: "",
        task_type: "corrective",
        priority: "medium",
        assignee: "",
        description: "",
      });
    },
    onError: (error: any) => {
      toast.error("Request Failed", {
        description: error.response?.data?.detail || "Please ensure all fields are filled correctly."
      });
    }
  });

  // Form States
  const [newRecipe, setNewRecipe] = useState({ product: "" });
  const [newOrder, setNewOrder] = useState({ 
    recipe: "", 
    quantity: 0, 
    warehouse: "", 
    line: "",
    start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    duration: 2 
  });
  const [newIngredient, setNewIngredient] = useState({ item: "", quantity: 0 });
  
  // Auto-calculate duration based on quantity and line capacity
  useEffect(() => {
    if (newOrder.quantity > 0 && newOrder.line) {
      const selectedLine = lines.find((l: any) => l.id.toString() === newOrder.line);
      if (selectedLine && selectedLine.capacity > 0) {
        // Round up to nearest hour for scheduling
        const calculatedDuration = Math.ceil(newOrder.quantity / selectedLine.capacity);
        setNewOrder(prev => ({ ...prev, duration: calculatedDuration }));
      }
    }
  }, [newOrder.quantity, newOrder.line, lines]);

  const finishedGoods = items.filter((i: any) => 
    i.category?.toLowerCase() === 'finished_good' || 
    i.category?.toLowerCase() === 'finished good' ||
    i.is_finished_good
  );

  const hours = Array.from({ length: 24 }, (_, i) => i);
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-success/20 border-success text-success';
      case 'running': return 'bg-info/20 border-info text-info';
      case 'scheduled': return 'bg-warning/20 border-warning text-warning';
      case 'delayed': return 'bg-destructive/20 border-destructive text-destructive';
      default: return 'bg-muted/20 border-muted text-muted';
    }
  };

  return (
    <MainLayout title="Production Planning" subtitle="Schedule and monitor production batches">
      <div className="space-y-6 max-w-[1600px] mx-auto">
        {/* Header Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon-sm" onClick={() => setSelectedDate(prev => subDays(prev, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2 px-4 py-2 bg-card/50 border border-border/50 rounded-xl">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">{format(selectedDate, "EEEE, MMMM dd, yyyy")}</span>
            </div>
            <Button variant="outline" size="icon-sm" onClick={() => setSelectedDate(prev => addDays(prev, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" /> Filter
            </Button>
            <Button variant="outline" size="sm">
              <Download className="mr-2 h-4 w-4" /> Export
            </Button>
            <Button variant="outline" size="sm" className="hidden md:flex">
              <Zap className="mr-2 h-4 w-4 text-warning" /> AI Optimize
            </Button>
            <Button variant="premium" size="sm" onClick={() => setShowAddOrderModal(true)}>
              <Plus className="mr-2 h-4 w-4" /> New Batch
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6 p-1 bg-muted/30">
            <TabsTrigger value="schedule">Timeline View</TabsTrigger>
            <TabsTrigger value="orders">Orders List</TabsTrigger>
            <TabsTrigger value="recipes">Recipes</TabsTrigger>
            <TabsTrigger value="fulfillment" className="gap-2">
                <ShoppingBag className="h-4 w-4" /> 
                Fulfillment {salesOrders.filter((o: any) => o.status === 'pending').length > 0 && (
                    <Badge variant="warning" className="h-5 w-5 p-0 flex items-center justify-center rounded-full ml-1">
                        {salesOrders.filter((o: any) => o.status === 'pending').length}
                    </Badge>
                )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="schedule" className="space-y-6">
            <Card variant="glass" className="overflow-hidden border-border/50">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Production Schedule</CardTitle>
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-warning" /> <span>Scheduled</span></div>
                    <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-info" /> <span>Running</span></div>
                    <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-success" /> <span>Completed</span></div>
                    <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-destructive" /> <span>Delayed</span></div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <div className="min-w-[1590px]">
                  {/* Timeline Header */}
                  <div className="grid grid-cols-[150px_repeat(24,60px)] border-b border-border/30 bg-muted/10">
                    <div className="p-3 text-xs font-semibold text-muted-foreground border-r border-border/30">Lines</div>
                    {hours.map(h => (
                      <div key={h} className="p-3 text-[10px] font-medium text-center text-muted-foreground border-r border-border/10 last:border-r-0">
                        {h.toString().padStart(2, '0')}:00
                      </div>
                    ))}
                  </div>

                  {/* Production Lines */}
                  {lines.map((line: any) => (
                    <div key={line.id} className="grid grid-cols-[150px_repeat(24,60px)] border-b border-border/30 group last:border-0 hover:bg-muted/5 transition-colors">
                      <div className="p-4 border-r border-border/30 flex flex-col justify-center gap-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">{line.name}</span>
                          <div className="flex items-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon-sm" 
                              className="h-5 w-5 text-muted-foreground hover:text-destructive"
                              onClick={() => {
                                const lineEquipment = equipment.find((e: any) => e.line === line.id);
                                setMaintenanceForm({
                                  ...maintenanceForm,
                                  equipment: lineEquipment ? lineEquipment.id.toString() : "",
                                  description: `Issue reported on ${line.name}`
                                });
                                setShowMaintenanceModal(true);
                              }}
                              title="Request Maintenance"
                            >
                              <Wrench className="h-3 w-3" />
                            </Button>
                            {!line.is_active && <Badge variant="destructive" className="text-[8px] px-1 h-3">OFF</Badge>}
                          </div>
                        </div>
                        <div className="flex flex-col text-[10px] text-muted-foreground leading-tight">
                          <span>{line.location}</span>
                          <span className="text-primary/70">{line.capacity} units/hr</span>
                        </div>
                      </div>
                      
                      <div className="relative col-[span_24/span_24] h-20 flex items-center">
                        {/* Background Grid */}
                        <div className="absolute inset-0 grid grid-cols-[repeat(24,1fr)]">
                          {hours.map(h => <div key={h} className="border-r border-border/10 last:border-0" />)}
                        </div>

                        {/* Batch Blocks */}
                        {orders.filter((o: any) => o.line === line.id && o.start_time).map((order: any) => {
                          const startTime = parseISO(order.start_time);
                          const calculatedDuration = order.quantity / (line.capacity || 100);
                          const endTime = order.end_time ? parseISO(order.end_time) : addHours(startTime, calculatedDuration);
                          
                          // Calculate overlap with the selected date
                          const dayStart = startOfDay(selectedDate);
                          const dayEnd = addDays(dayStart, 1);
                          
                          const overlapStart = new Date(Math.max(startTime.getTime(), dayStart.getTime()));
                          const overlapEnd = new Date(Math.min(endTime.getTime(), dayEnd.getTime()));

                          // If no intersection with current day, don't show
                          if (overlapStart >= overlapEnd) return null;

                          const startHour = (overlapStart.getTime() - dayStart.getTime()) / (1000 * 60 * 60);
                          const displayDuration = (overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60);

                          return (
                            <motion.div
                              key={order.id}
                              initial={{ opacity: 0, y: 5 }}
                              animate={{ opacity: 1, y: 0 }}
                              title={`${order.recipe_name} (${format(startTime, "MMM dd HH:mm")} - ${format(endTime, "MMM dd HH:mm")})`}
                              className={cn(
                                "absolute h-12 rounded-xl border p-2 flex flex-col justify-center cursor-pointer shadow-sm z-10 hover:shadow-md transition-all group/batch",
                                getStatusColor(order.status)
                              )}
                              style={{
                                left: `${(startHour / 24) * 100}%`,
                                width: `${Math.max((displayDuration / 24) * 100, 1)}%`, // Minimum width for visibility
                              }}
                            >
                              <div className="flex items-center gap-1 mb-0.5 overflow-hidden">
                                <div className="h-1 w-1 rounded-full bg-current shrink-0" />
                                <span className="text-[10px] font-bold truncate leading-none">{order.recipe_name}</span>
                              </div>
                              <div className="flex justify-between items-center w-full">
                                <span className="text-[8px] opacity-70 truncate leading-none">{format(startTime, "HH:mm")}</span>
                                <span className="text-[8px] font-bold leading-none">{order.quantity}u</span>
                              </div>
                            </motion.div>
                          );
                        })}

                        {/* Maintenance Blocks */}
                        {maintenanceTasks.filter((t: any) => t.line_id === line.id && ['scheduled', 'in-progress'].includes(t.status)).map((task: any) => {
                          const startTime = parseISO(task.scheduled_date || task.started_at);
                          // Assume maintenance takes at least 2 hours if not specified
                          const endTime = task.completed_at ? parseISO(task.completed_at) : addHours(startTime, 2);
                          
                          const dayStart = startOfDay(selectedDate);
                          const dayEnd = addDays(dayStart, 1);
                          
                          const overlapStart = new Date(Math.max(startTime.getTime(), dayStart.getTime()));
                          const overlapEnd = new Date(Math.min(endTime.getTime(), dayEnd.getTime()));

                          if (overlapStart >= overlapEnd) return null;

                          const startHour = (overlapStart.getTime() - dayStart.getTime()) / (1000 * 60 * 60);
                          const displayDuration = (overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60);

                          return (
                            <motion.div
                              key={`maint-${task.id}`}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="absolute h-8 rounded bg-destructive/10 border border-destructive/30 text-destructive p-1 flex items-center gap-1 z-20 overflow-hidden"
                              style={{
                                left: `${(startHour / 24) * 100}%`,
                                width: `${Math.max((displayDuration / 24) * 100, 1)}%`,
                                top: '4px'
                              }}
                              title={`Maintenance: ${task.task_type} (${format(startTime, "HH:mm")} - ${format(endTime, "HH:mm")})`}
                            >
                              <Wrench className="h-3 w-3 shrink-0" />
                              <span className="text-[7px] font-black leading-none truncate">MAINTENANCE</span>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Schedule Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card variant="glass" className="p-4">
                <p className="text-xs text-muted-foreground font-medium mb-1">Scheduled Batches</p>
                <div className="flex items-end gap-2">
                  <span className="text-2xl font-bold">{orders.length}</span>
                  <span className="text-xs text-success font-medium mb-1">+2 from yesterday</span>
                </div>
              </Card>
              <Card variant="glass" className="p-4">
                <p className="text-xs text-muted-foreground font-medium mb-1">Line Utilization</p>
                {(() => {
                  const todaysOrders = orders.filter((o: any) => o.start_time && isSameDay(parseISO(o.start_time), selectedDate));
                  const totalHoursUsed = todaysOrders.reduce((acc: number, o: any) => {
                    const start = parseISO(o.start_time);
                    const lineObj = lines.find((l: any) => l.id === o.line);
                    const durationInMs = o.end_time 
                      ? (parseISO(o.end_time).getTime() - start.getTime()) 
                      : (o.quantity / (lineObj?.capacity || 100)) * 60 * 60 * 1000;
                    return acc + (durationInMs / (1000 * 60 * 60));
                  }, 0);
                  const utilPercent = lines.length > 0 ? Math.min(Math.round((totalHoursUsed / (lines.length * 24)) * 100), 100) : 0;
                  
                  return (
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-end">
                        <span className="text-2xl font-bold">{utilPercent}%</span>
                        <span className="text-[10px] text-muted-foreground pb-1">Target: 85%</span>
                      </div>
                      <Progress value={utilPercent} className="h-1.5" />
                    </div>
                  );
                })()}
              </Card>
              <Card variant="glass" className="p-4">
                <p className="text-xs text-muted-foreground font-medium mb-1">On-Time Rate</p>
                <div className="flex items-end gap-2">
                  <span className="text-2xl font-bold">94%</span>
                  <div className="flex items-center text-[10px] text-success font-medium mb-1">
                    <ChevronLeft className="h-3 w-3 rotate-90" /> 1.2%
                  </div>
                </div>
              </Card>
              <Card variant="glass" className="p-4">
                <p className="text-xs text-muted-foreground font-medium mb-1">Changeovers Today</p>
                <div className="flex items-end gap-2">
                  <span className="text-2xl font-bold">6</span>
                  <span className="text-xs text-muted-foreground font-medium mb-1">Avg 45m</span>
                </div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="orders" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Production Orders List</h3>
              <Button variant="premium" size="sm" onClick={() => setShowAddOrderModal(true)}>
                <Plus className="mr-2 h-4 w-4" /> New Order
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {ordersLoading ? (
                <div className="col-span-full py-20 text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                </div>
              ) : orders.map((order: any) => {
                const recipe = recipes.find((r: any) => r.id === order.recipe);
                const product = items.find((i: any) => i.id === recipe?.product);
                const warehouse = warehouses.find((w: any) => w.id === order.warehouse);
                
                return (
                  <motion.div key={order.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                    <Card variant="glass" className="h-full overflow-hidden border-border/50">
                      <div className={cn(
                        "h-1.5 w-full",
                        order.status === 'completed' ? "bg-success" : "bg-warning"
                      )} />
                      <CardHeader className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg">{product?.name || 'Loading...'}</CardTitle>
                            <CardDescription>Batch #ORD-{order.id}</CardDescription>
                          </div>
                          <Badge variant={order.status === 'completed' ? 'success' : 'warning'}>
                            {order.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 space-y-4">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Target Qty:</span>
                          <span className="font-bold">{order.quantity} {product?.unit}</span>
                        </div>
                         <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Warehouse:</span>
                          <span>{warehouse?.name || 'Unassigned'}</span>
                        </div>
                        <div className="flex justify-between text-sm border-t border-border/10 pt-2 mt-2">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>
                              {order.start_time ? format(parseISO(order.start_time), "MMM dd, HH:mm") : 'Not scheduled'}
                            </span>
                          </div>
                          {order.status === 'running' && (
                            <Badge variant="info" className="text-[10px] h-4 animate-pulse">Running</Badge>
                          )}
                        </div>
                        
                        
                        {order.status !== 'completed' && (
                          <div className="flex gap-2 mt-2">
                             {order.status === 'scheduled' && order.start_time && order.line ? (
                               <Button
                                 className="flex-1"
                                 variant="default"
                                 size="sm"
                                 onClick={() => startOrderMutation.mutate(order.id)}
                                 disabled={startOrderMutation.isPending && startOrderMutation.variables === order.id}
                               >
                                 {startOrderMutation.isPending && startOrderMutation.variables === order.id ? (
                                   <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                 ) : (
                                   <Clock className="h-4 w-4 mr-2" />
                                 )}
                                 Start Work
                               </Button>
                             ) : (!order.start_time || !order.line) && (
                               <Button
                                 className="flex-1"
                                 variant="default"
                                 size="sm"
                                 onClick={() => {
                                   setSelectedOrderToSchedule(order);
                                   setScheduleForm({
                                     line: "",
                                     start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm")
                                   });
                                   setShowScheduleModal(true);
                                 }}
                               >
                                 <Calendar className="h-4 w-4 mr-2" /> Schedule
                               </Button>
                             )}
                             <Button 
                               className="flex-1" 
                               variant={order.status === 'running' ? "premium" : "secondary"}
                               size="sm"
                               onClick={() => completeOrderMutation.mutate(order.id)}
                               disabled={completeOrderMutation.isPending && completeOrderMutation.variables === order.id}
                             >
                               {completeOrderMutation.isPending && completeOrderMutation.variables === order.id ? (
                                 <Loader2 className="h-4 w-4 animate-spin mr-2" />
                               ) : (
                                 <CheckCircle className="h-4 w-4 mr-2" />
                               )}
                               {order.status === 'running' ? 'End Work' : 'Complete'}
                             </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="recipes" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Standard Formulations</h3>
              <Button variant="outline" onClick={() => setShowAddRecipeModal(true)}>
                <Plus className="mr-2 h-4 w-4" /> Define Recipe
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recipesLoading ? (
                 <div className="col-span-full py-20 text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                </div>
              ) : recipes.map((recipe: any) => {
                const product = items.find((i: any) => i.id === recipe.product);
                return (
                  <Card key={recipe.id} variant="glass" className="border-border/50">
                    <CardHeader className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <Settings2 className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{product?.name || 'Unknown'}</CardTitle>
                          <CardDescription>Recipe ID: {recipe.id}</CardDescription>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            setSelectedRecipe(recipe);
                            setNewRecipe({ product: recipe.product.toString() });
                            setShowEditRecipeModal(true);
                          }}>
                            <Edit2 className="h-4 w-4 mr-2" /> Edit Recipe
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => deleteRecipeMutation.mutate(recipe.id)}>
                            <Trash2 className="h-4 w-4 mr-2" /> Delete Recipe
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </CardHeader>
                    <CardContent className="p-4 pt-0 space-y-3">
                      {recipe.ingredients && recipe.ingredients.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Ingredients</p>
                          <div className="rounded-lg border border-border/10 overflow-hidden">
                            {recipe.ingredients.map((ing: any) => (
                              <div key={ing.id} className="flex justify-between items-center p-2 text-xs bg-muted/5 border-b border-border/5 last:border-0">
                                <span className="text-foreground">{ing.item_name}</span>
                                <span className="font-mono font-bold text-primary">{ing.quantity}/unit</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <Button 
                        variant="ghost" 
                        className="w-full text-xs border border-dashed border-border/20 hover:border-primary/50" 
                        size="sm"
                        onClick={() => {
                          setSelectedRecipe(recipe);
                          setShowAddIngredientModal(true);
                        }}
                      >
                        <Plus className="h-3 w-3 mr-2" /> Add Ingredients
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="fulfillment" className="space-y-6">
            <Card variant="glass">
              <CardHeader>
                <CardTitle>Material Shortfalls</CardTitle>
                <CardDescription>Aggregate materials needed to fulfill pending sales orders.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Total Demand</th>
                      <th>In Stock</th>
                      <th>Shortfall</th>
                      <th>Recipe Match</th>
                      <th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      // 1. Calculate demand from pending sales orders
                      const demand: Record<number, { name: string, qty: number }> = {};
                      salesOrders.filter((o: any) => o.status === 'pending').forEach((o: any) => {
                        o.items.forEach((item: any) => {
                          if (!demand[item.item]) {
                            demand[item.item] = { name: item.item_name, qty: 0 };
                          }
                          demand[item.item].qty += item.quantity;
                        });
                      });

                      // 2. Identify shortfalls
                      const shortfalls = Object.keys(demand).map(idStr => {
                        const itemId = parseInt(idStr);
                        const dem = demand[itemId];
                        
                        // calculate total stock in the factory
                        const totalStock = stock
                          .filter((s: any) => s.item === itemId)
                          .reduce((sum: number, s: any) => sum + s.quantity, 0);

                        const deficit = dem.qty - totalStock;
                        return {
                          itemId,
                          name: dem.name,
                          demand: dem.qty,
                          stock: totalStock,
                          shortfall: deficit > 0 ? deficit : 0
                        };
                      }).filter(x => x.shortfall > 0);

                      if (shortfalls.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} className="text-center py-20 opacity-40">
                              <CheckCircle className="h-12 w-12 mx-auto mb-4" />
                              <p>No manufacturing shortfalls for pending sales orders.</p>
                            </td>
                          </tr>
                        );
                      }

                      return shortfalls.map((sf, idx) => {
                        const recipe = recipes.find((r: any) => r.product === sf.itemId);
                        return (
                          <tr key={idx}>
                            <td className="font-bold">{sf.name}</td>
                            <td>{sf.demand} units</td>
                            <td>{sf.stock} units</td>
                            <td className="font-bold text-destructive">{sf.shortfall} units</td>
                            <td>
                              {recipe ? (
                                <Badge variant="success" className="text-[10px] h-4">Recipe Found</Badge>
                              ) : (
                                <Badge variant="destructive" className="text-[10px] h-4">No Recipe</Badge>
                              )}
                            </td>
                            <td className="text-right">
                              <Button 
                                variant="default" 
                                size="sm" 
                                className="bg-primary/80 hover:bg-primary"
                                disabled={!recipe}
                                onClick={() => {
                                  if (recipe) {
                                    setNewOrder({
                                      ...newOrder,
                                      recipe: recipe.id.toString(),
                                      quantity: sf.shortfall
                                    });
                                    setShowAddOrderModal(true);
                                  } else {
                                    toast.error("No recipe found for this item");
                                  }
                                }}
                              >
                                Plan Batch ({sf.shortfall})
                              </Button>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Schedule Batch Modal */}
      <AnimatePresence>
        {showScheduleModal && selectedOrderToSchedule && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md p-6">
              <Card variant="glass">
                <CardHeader>
                  <CardTitle>Schedule Batch #ORD-{selectedOrderToSchedule.id}</CardTitle>
                  <CardDescription>Assign a production line and start time</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Assign Production Line</Label>
                    <Select onValueChange={(val) => setScheduleForm(prev => ({ ...prev, line: val }))} value={scheduleForm.line}>
                      <SelectTrigger><SelectValue placeholder="Select Line" /></SelectTrigger>
                      <SelectContent>
                        {lines.map((l: any) => (
                          <SelectItem key={l.id} value={l.id.toString()}>
                            {l.name} ({l.capacity}/hr)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Target Start Time</Label>
                    <Input 
                      type="datetime-local" 
                      value={scheduleForm.start_time}
                      onChange={(e) => setScheduleForm(prev => ({...prev, start_time: e.target.value}))}
                    />
                  </div>
                  <div className="flex gap-2 pt-4">
                    <Button variant="outline" className="flex-1" onClick={() => setShowScheduleModal(false)}>Cancel</Button>
                    <Button 
                      className="flex-1"
                      disabled={!scheduleForm.line || updateOrderMutation.isPending}
                      onClick={() => updateOrderMutation.mutate({
                        id: selectedOrderToSchedule.id,
                        data: {
                          line: parseInt(scheduleForm.line),
                          start_time: scheduleForm.start_time,
                          status: "running"
                        }
                      })}
                    >
                      {updateOrderMutation.isPending ? <Loader2 className="animate-spin h-4 w-4 mr-2"/> : null}
                      Save Schedule
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Order Modal */}
      <AnimatePresence>
        {showAddOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md p-6">
                <Card variant="glass">
                  <CardHeader>
                    <CardTitle>Plan New Production</CardTitle>
                    <CardDescription>Select a recipe and set the quantity</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                         <Label>Recipe (Product)</Label>
                         <Select onValueChange={(v) => setNewOrder({...newOrder, recipe: v})}>
                           <SelectTrigger><SelectValue placeholder="Choose recipe" /></SelectTrigger>
                           <SelectContent>
                              {recipes.map((r: any) => (
                                <SelectItem key={r.id} value={r.id.toString()}>{r.product_name}</SelectItem>
                              ))}
                           </SelectContent>
                         </Select>
                      </div>
                      <div className="space-y-2">
                         <Label>Production Line</Label>
                         <Select onValueChange={(v) => setNewOrder({...newOrder, line: v})}>
                           <SelectTrigger><SelectValue placeholder="Select Line" /></SelectTrigger>
                           <SelectContent>
                              {lines.map((l: any) => (
                                <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>
                              ))}
                           </SelectContent>
                         </Select>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                         <Label>Quantity</Label>
                         <Input type="number" onChange={(e) => setNewOrder({...newOrder, quantity: parseInt(e.target.value)})} />
                      </div>
                      <div className="space-y-2">
                         <Label>Warehouse</Label>
                         <Select onValueChange={(v) => setNewOrder({...newOrder, warehouse: v})}>
                           <SelectTrigger><SelectValue placeholder="Storage loc" /></SelectTrigger>
                           <SelectContent>
                              {warehouses.map((w: any) => (
                                <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>
                              ))}
                           </SelectContent>
                         </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                         <Label>Start Time</Label>
                         <Input 
                          type="datetime-local" 
                          value={newOrder.start_time}
                          onChange={(e) => setNewOrder({...newOrder, start_time: e.target.value})} 
                        />
                      </div>
                      <div className="space-y-2">
                         <Label>Est. Duration (hrs)</Label>
                         <Input 
                          type="number" 
                          value={newOrder.duration}
                          onChange={(e) => setNewOrder({...newOrder, duration: parseInt(e.target.value)})} 
                        />
                      </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowAddOrderModal(false)}>Cancel</Button>
                      <Button className="flex-1" onClick={() => {
                        const start = new Date(newOrder.start_time);
                        const end = addHours(start, newOrder.duration);

                        // Frontend validation for maintenance overlap
                        const hasMaintenanceConflict = maintenanceTasks.some((t: any) => {
                          if (t.line_id !== parseInt(newOrder.line)) return false;
                          if (!['scheduled', 'in-progress', 'requested'].includes(t.status)) return false;
                          
                          const mStart = new Date(t.scheduled_date || t.started_at);
                          const mEnd = t.completed_at ? new Date(t.completed_at) : addHours(mStart, 2); // Assume 2h
                          
                          return (start < mEnd && mStart < end);
                        });

                        if (hasMaintenanceConflict) {
                          toast.error("Maintenance Conflict", { 
                            description: "There is technical maintenance scheduled for this line during your batch time." 
                          });
                          return;
                        }

                        createOrderMutation.mutate({
                          recipe: parseInt(newOrder.recipe),
                          quantity: newOrder.quantity,
                          warehouse: parseInt(newOrder.warehouse),
                          line: parseInt(newOrder.line),
                          start_time: start.toISOString(),
                          end_time: end.toISOString()
                        });
                      }} disabled={createOrderMutation.isPending}>
                        {createOrderMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        Schedule Batch
                      </Button>
                    </div>
                  </CardContent>
                </Card>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Recipe Modal */}
      <AnimatePresence>
        {showAddRecipeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md p-6">
                <Card variant="glass">
                  <CardHeader>
                    <CardTitle>New Recipe</CardTitle>
                    <CardDescription>Select the finished product for this recipe</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                       <Label>Finished Product</Label>
                       <Select onValueChange={(v) => setNewRecipe({...newRecipe, product: v})}>
                         <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                         <SelectContent>
                            {finishedGoods.map((p: any) => (
                              <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                            ))}
                         </SelectContent>
                       </Select>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowAddRecipeModal(false)}>Cancel</Button>
                      <Button className="flex-1" onClick={() => createRecipeMutation.mutate({
                        product: parseInt(newRecipe.product)
                      })} disabled={createRecipeMutation.isPending}>
                        {createRecipeMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        Create Recipe
                      </Button>
                    </div>
                  </CardContent>
                </Card>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Add Ingredient Modal */}
      <AnimatePresence>
        {showAddIngredientModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md p-6">
                <Card variant="glass">
                  <CardHeader>
                    <CardTitle>Add Ingredient</CardTitle>
                    <CardDescription>
                      Defining contents for recipe #{selectedRecipe?.id}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                       <Label>Material / Item</Label>
                       <Select onValueChange={(v) => setNewIngredient({...newIngredient, item: v})}>
                         <SelectTrigger><SelectValue placeholder="Select material" /></SelectTrigger>
                         <SelectContent>
                            {items.filter((i: any) => 
                              !(i.category?.toLowerCase() === 'finished_good' || i.category?.toLowerCase() === 'finished good' || i.is_finished_good)
                            ).map((i: any) => (
                              <SelectItem key={i.id} value={i.id.toString()}>{i.name} ({i.unit})</SelectItem>
                            ))}
                         </SelectContent>
                       </Select>
                    </div>
                    <div className="space-y-2">
                       <Label>Quantity per Unit</Label>
                       <Input 
                        type="number" 
                        placeholder="e.g. 0.5" 
                        step="0.01"
                        onChange={(e) => setNewIngredient({...newIngredient, quantity: parseFloat(e.target.value)})} 
                       />
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowAddIngredientModal(false)}>Cancel</Button>
                      <Button className="flex-1" onClick={() => addIngredientMutation.mutate({
                        recipe: selectedRecipe.id,
                        item: parseInt(newIngredient.item),
                        quantity: newIngredient.quantity
                      })} disabled={addIngredientMutation.isPending}>
                        {addIngredientMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        Add to Recipe
                      </Button>
                    </div>
                  </CardContent>
                </Card>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Request Maintenance Modal */}
      <AnimatePresence>
        {showMaintenanceModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md p-6">
                <Card variant="glass">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                       <Wrench className="h-5 w-5 text-destructive" strokeWidth={2.5} />
                       Request Maintenance
                    </CardTitle>
                    <CardDescription>Report a technical issue with this production line</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                       <Label>Equipment</Label>
                       <Select 
                        value={maintenanceForm.equipment}
                        onValueChange={(v) => setMaintenanceForm({...maintenanceForm, equipment: v})}
                       >
                         <SelectTrigger><SelectValue placeholder="Select Equipment" /></SelectTrigger>
                         <SelectContent>
                            {equipment.map((e: any) => (
                              <SelectItem key={e.id} value={e.id.toString()}>{e.name} ({e.line_name})</SelectItem>
                            ))}
                         </SelectContent>
                       </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Priority</Label>
                        <Select 
                          value={maintenanceForm.priority}
                          onValueChange={(v) => setMaintenanceForm({...maintenanceForm, priority: v})}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Type</Label>
                        <Select 
                          value={maintenanceForm.task_type}
                          onValueChange={(v) => setMaintenanceForm({...maintenanceForm, task_type: v})}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="preventive">Preventive</SelectItem>
                            <SelectItem value="corrective">Corrective</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                       <Label>Issue Description</Label>
                       <Input 
                        placeholder="e.g. Unusual noise from internal motors" 
                        value={maintenanceForm.description}
                        onChange={(e) => setMaintenanceForm({...maintenanceForm, description: e.target.value})}
                       />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowMaintenanceModal(false)}>Cancel</Button>
                      <Button 
                        variant="destructive"
                        className="flex-1" 
                        onClick={() => createMaintenanceMutation.mutate(maintenanceForm)} 
                        disabled={createMaintenanceMutation.isPending || !maintenanceForm.equipment}
                      >
                        {createMaintenanceMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        Send Request
                      </Button>
                    </div>
                  </CardContent>
                </Card>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}

