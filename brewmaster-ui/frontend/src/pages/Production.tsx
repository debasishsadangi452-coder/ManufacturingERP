import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import BomManager from "@/components/BomManager";
import {
  Plus,
  Calendar,
  Download,
  Loader2,
  Package,
  CheckCircle,
  Settings2,
  ChevronLeft,
  ChevronRight,
  Zap,
  Clock,
  Activity,
  ArrowRight,
  ClipboardList,
  FlaskConical,
  X,
  Factory,
  ShieldCheck,
  AlertTriangle,
  History,
  Layers,
  GitBranch,
  Boxes,
  RefreshCw,
  ShoppingCart,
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
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { CostSummaryCards, LineCostPanel, useLineCosts } from "@/components/production/LineCosts";
import {
  getRecipes,
  getProductionOrders,
  getItems,
  getWarehouses,
  createRecipe,
  addRecipeIngredient,
  createProductionOrder,
  startProductionOrder,
  completeProductionOrder,
  updateProductionOrder,
  getProductionLines,
  createProductionLine,
  getMaintenanceTasks,
  getEquipment,
  getSalesOrders,
  getStock,
  getProductionRequests,
  getInventoryRequests,
  updateRecipe,
  getRecipeMaterialCheck,
  getProductionPlans,
  convertProductionPlan,
  startSemiFinishedProduction,
  getProductionPlanMRP,
  createPurchaseRequisitionFromMRP,
  getPurchaseRequisitions,
} from "@/lib/api";
import { format, addHours, startOfDay, parseISO, isSameDay, addDays, subDays } from "date-fns";
import { ShopFloorContent } from "./ShopFloor";
import { Wrench } from "lucide-react";

// Recipe quantities come off the API as raw floats (unit conversion leaves
// values like 9071.847398400001). Trim to at most one decimal and group
// thousands so the figures are readable on the shop floor.
// Schedule timeline: one continuous, horizontally scrollable 30-day window.
const SCHEDULE_DAYS = 30;
const PX_PER_HOUR = 14;
const DAY_PX = 24 * PX_PER_HOUR;

const formatQty = (value: number | string | null | undefined) => {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString(undefined, { maximumFractionDigits: 1 });
};

const getInventoryRequestProgress = (request: any) => {
  if (request.status === "supplied" || request.purchase_order_status === "received") {
    return { label: "Received", className: "bg-emerald-50 text-emerald-700 border-emerald-300" };
  }
  if (request.status === "cancelled") {
    return { label: "Cancelled", className: "bg-slate-100 text-slate-600 border-slate-300" };
  }
  if (request.purchase_order_status === "ordered") {
    return { label: "Ordered", className: "bg-indigo-50 text-indigo-700 border-indigo-300" };
  }
  if (request.status === "procuring") {
    return { label: "Processed", className: "bg-amber-50 text-amber-700 border-amber-300" };
  }
  return { label: "Requested", className: "bg-blue-50 text-blue-700 border-blue-300" };
};

export default function Production() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const canModify = user?.role === 'admin' || user?.role === 'production';
  const canViewPlans = canModify || user?.role === 'sales' || user?.role === 'store';
  const canViewMaterialRequests = canModify || user?.role === 'store';

  const [showAddRecipeModal, setShowAddRecipeModal] = useState(false);
  const [showAddOrderModal, setShowAddOrderModal] = useState(false);
  const [showAddIngredientModal, setShowAddIngredientModal] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  // 30-day schedule window (a week back, ~3 weeks ahead). Scrolling updates
  // selectedDate; the arrows / Today / a new order set jumpTarget to scroll there.
  const [windowStart, setWindowStart] = useState(() => subDays(startOfDay(new Date()), 7));
  const [jumpTarget, setJumpTarget] = useState<Date | null>(null);
  const [scheduleEl, setScheduleEl] = useState<HTMLDivElement | null>(null);
  // Production users land on Production Plan Orders — the inbox where plans sent
  // from Sales arrive for them to pick up.
  const [activeTab, setActiveTab] = useState("plans");
  const [showCompletedOrders, setShowCompletedOrders] = useState(false);

  const [newOrder, setNewOrder] = useState({
    recipe: "",
    quantity: 5000,
    line: "",
    warehouse: "",
    start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm")
  });
  const [newRecipe, setNewRecipe] = useState({ product: "" });

  const [selectedOrderToSchedule, setSelectedOrderToSchedule] = useState<any>(null);
  const [startingOrderId, setStartingOrderId] = useState<number | null>(null);
  const [completingOrderId, setCompletingOrderId] = useState<number | null>(null);
  const [showAddLineModal, setShowAddLineModal] = useState(false);
  const [newLine, setNewLine] = useState({ name: "", location: "Main Facility", capacity: "1000" });
  const [scheduleForm, setScheduleForm] = useState({
    line: "",
    start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

  const [selectedPlanForMrp, setSelectedPlanForMrp] = useState<any>(null);
  const [mrpData, setMrpData] = useState<any>(null);
  const [mrpError, setMrpError] = useState<string | null>(null);
  const [mrpLoading, setMrpLoading] = useState<boolean>(false);
  const [mrpViewMode, setMrpViewMode] = useState<"consolidated" | "tree">("consolidated");
  const [selectedMrpWarehouse, setSelectedMrpWarehouse] = useState<string>("all");
  const [creatingRequisition, setCreatingRequisition] = useState<boolean>(false);
  const [createdRequisition, setCreatedRequisition] = useState<any>(null);
  const autoOpenedPlanId = useRef<string | null>(null);

  const openMrpModal = async (plan: any, warehouseId?: string) => {
    // Clear the "started SFG" marks only when switching to a different plan,
    // not on a recalculate/warehouse change of the same plan.
    if (!selectedPlanForMrp || selectedPlanForMrp.id !== plan.id) {
      setStartedSfg({});
    }
    setSelectedPlanForMrp(plan);
    setMrpData(null);
    setMrpError(null);
    setCreatedRequisition(null);
    setCreatingRequisition(false);
    setMrpLoading(true);
    try {
      const whParam = warehouseId !== undefined ? warehouseId : selectedMrpWarehouse;
      const params = whParam && whParam !== "all" ? { warehouse: parseInt(whParam) } : undefined;
      const res = await getProductionPlanMRP(plan.id, params);
      setMrpData(res.data);
      if (canViewMaterialRequests) {
        queryClient.invalidateQueries({ queryKey: ['inventory-requests'] });
      }
    } catch (err: any) {
      const error = err.response?.data?.error;
      setMrpError(Array.isArray(error) ? error.join(" ") : error || "Failed to calculate MRP for plan.");
    } finally {
      setMrpLoading(false);
    }
  };

  const handleGenerateRequisition = async () => {
    if (!selectedPlanForMrp || !mrpData) return;
    setCreatingRequisition(true);
    try {
      // Collect shortage items from raw materials or consolidated list
      const candidateList = mrpData.raw_materials || mrpData.consolidated || [];
      const shortageCandidates = candidateList
        .filter((item: any) => item.shortage_quantity > 0)
        .map((item: any) => ({
          item_id: item.item_id,
          required_quantity: item.required_quantity,
          available_quantity: item.available_quantity,
          shortage_quantity: item.shortage_quantity,
          uom: item.unit || "unit",
        }));

      const payload: any = {
        production_plan_id: selectedPlanForMrp.id,
        items: shortageCandidates,
      };
      if (selectedMrpWarehouse && selectedMrpWarehouse !== "all") {
        payload.warehouse_id = parseInt(selectedMrpWarehouse);
      } else if (mrpData.warehouse_id) {
        payload.warehouse_id = mrpData.warehouse_id;
      }

      const res = await createPurchaseRequisitionFromMRP(payload);
      const reqData = res.data;
      setCreatedRequisition(reqData.requisition);
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['production-plans'] });
      if (reqData.created === false) {
        toast.info(reqData.message || `Purchase Requisition ${reqData.requisition?.requisition_number} already exists for this plan.`);
      } else {
        toast.success(reqData.message || `Purchase Requisition ${reqData.requisition?.requisition_number} created successfully!`);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.response?.data?.message || "Failed to create Purchase Requisition");
    } finally {
      setCreatingRequisition(false);
    }
  };

  const handleExport = () => {
    const rows = [
      ["Order ID", "Product", "Quantity", "Line", "Status", "Start Time", "End Time"],
      ...orders.map((o: any) => [
        o.id, o.recipe_name, o.quantity, o.line_name, o.status, o.start_time, o.end_time
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `production_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success("Exported", { description: "Production logs downloaded." });
  };

  // Queries
  const { data: recipes = [], isLoading: recipesLoading } = useQuery({
    queryKey: ['recipes'],
    queryFn: async () => (await getRecipes()).data,
    enabled: canModify,
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['production-orders'],
    queryFn: async () => (await getProductionOrders()).data,
    enabled: canModify,
  });

  const { data: items = [] } = useQuery({
    queryKey: ['items'],
    queryFn: async () => (await getItems()).data,
    enabled: canModify,
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => (await getWarehouses()).data,
    enabled: canModify,
  });

  const { data: lines = [], isLoading: linesLoading } = useQuery({
    queryKey: ['production-lines'],
    queryFn: async () => (await getProductionLines()).data,
    enabled: canModify,
  });

  const { data: lineCosts } = useLineCosts(canModify && activeTab === "lines");

  const { data: stock = [] } = useQuery({
    queryKey: ['stock'],
    queryFn: async () => (await getStock()).data,
    enabled: canModify,
  });

  const { data: productionPlans = [], isLoading: plansLoading } = useQuery({
    queryKey: ['production-plans'],
    queryFn: async () => (await getProductionPlans()).data,
  });

  const [convertingPlanId, setConvertingPlanId] = useState<number | null>(null);

  const convertPlanMutation = useMutation({
    mutationFn: (planId: number) => convertProductionPlan(planId),
    onMutate: (id: number) => setConvertingPlanId(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['production-plans'] });
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast.success("Work Order created", {
        description: res?.data?.message || "The plan is now a work order on the Shop Floor."
      });
      setSelectedPlanForMrp(null);
      setActiveTab('shop-floor');
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.error || "Failed to convert the plan into a work order.";
      toast.error("Conversion Failed", { description: msg });
    },
    onSettled: () => setConvertingPlanId(null),
  });

  // Start an in-house Semi-Finished production run that the plan is short of.
  const [startingSfgId, setStartingSfgId] = useState<number | null>(null);
  // Semi-finished items whose production has been started from this MRP view,
  // mapped to the created work-order number, so the row shows "In Production"
  // instead of "Shortage" and the user can't start the same one twice.
  const [startedSfg, setStartedSfg] = useState<Record<number, string>>({});
  const startSfgMutation = useMutation({
    mutationFn: ({ planId, item, quantity }: { planId: number; item: number; quantity?: number }) =>
      startSemiFinishedProduction(planId, { item, quantity }),
    onMutate: ({ item }) => setStartingSfgId(item),
    onSuccess: (res: any, variables) => {
      queryClient.invalidateQueries({ queryKey: ['production-plans'] });
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      const orderNo = res?.data?.production_order?.order_number
        || (res?.data?.production_order_id ? `WO #${res.data.production_order_id}` : "Work order");
      setStartedSfg((prev) => ({ ...prev, [variables.item]: orderNo }));
      toast.success("Sub-product work order created — find it on the Shop Floor under Sub-Products", {
        description: res?.data?.message || "Semi-finished work order scheduled.",
      });
    },
    onError: (e: any) => {
      toast.error("Could not start semi-finished production", {
        description: e?.response?.data?.error || "Please try again.",
      });
    },
    onSettled: () => setStartingSfgId(null),
  });

  const orderId = searchParams.get('orderId');
  const selectedOrderId = orderId ? Number(orderId) : undefined;
  const planId = searchParams.get('planId');

  const visiblePlans = productionPlans.filter((plan: any) =>
    (!selectedOrderId || Number(plan.sales_order) === selectedOrderId)
    && (!planId || Number(plan.id) === Number(planId))
  );

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (canModify) {
      // BOM and Routing are one tab now; old links to "recipes" land on it.
      if (tab) setActiveTab(tab === 'recipes' ? 'bom' : tab);
    } else {
      setActiveTab('plans');
    }
  }, [canModify, searchParams]);

  useEffect(() => {
    if (!canViewPlans || !planId || !productionPlans.length) return;
    if (autoOpenedPlanId.current === planId) return;
    const selectedPlan = productionPlans.find((plan: any) => Number(plan.id) === Number(planId));
    if (!selectedPlan || (selectedOrderId && Number(selectedPlan.sales_order) !== selectedOrderId)) return;
    autoOpenedPlanId.current = planId;
    setSelectedMrpWarehouse("all");
    void openMrpModal(selectedPlan, "all");
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('planId');
    setSearchParams(nextParams, { replace: true });
  }, [canViewPlans, planId, productionPlans, selectedOrderId, searchParams, setSearchParams]);

  // Requests tab shows sales orders Inventory sent over for production.
  const { data: productionRequests = [], isLoading: requestsLoading } = useQuery({
    queryKey: ['production-requests'],
    queryFn: async () => (await getProductionRequests()).data,
    enabled: canModify,
  });

  const { data: inventoryRequests = [], isLoading: inventoryRequestsLoading } = useQuery({
    queryKey: ['inventory-requests'],
    queryFn: async () => (await getInventoryRequests()).data,
    enabled: canViewMaterialRequests,
    refetchInterval: (activeTab === 'requests' || selectedPlanForMrp) && canViewMaterialRequests ? 10000 : false,
  });

  // Deep-link from Inventory (?orderId=45) narrows the list to that order.
  const visibleRequests = productionRequests.filter((r: any) =>
    !selectedOrderId || Number(r.sales_order_id) === selectedOrderId
  );
  const visibleInventoryRequests = inventoryRequests.filter((request: any) =>
    !selectedOrderId || Number(request.sales_order_id) === selectedOrderId
  );
  const planInventoryRequests = selectedPlanForMrp
    ? inventoryRequests.filter(
      (request: any) => Number(request.production_plan_id) === Number(selectedPlanForMrp.id)
    )
    : [];

  const { data: purchaseRequisitions = [] } = useQuery({
    queryKey: ['purchase-requisitions'],
    queryFn: async () => (await getPurchaseRequisitions()).data,
    enabled: canViewMaterialRequests,
  });

  const planPurchaseRequisitions = selectedPlanForMrp
    ? purchaseRequisitions.filter(
      (req: any) => Number(req.production_plan) === Number(selectedPlanForMrp.id)
    )
    : [];

  const startProductionMutation = useMutation({
    mutationFn: (id: number) => startProductionOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      queryClient.invalidateQueries({ queryKey: ['production-requests'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success('Production started');
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error || err?.response?.data?.detail || 'Failed to start production';
      toast.error('Failed to start production', { description: msg });
    }
  });


  // Mutations
  const createOrderMutation = useMutation({
    mutationFn: (data: any) => createProductionOrder(data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-requests'] });
      toast.success("Production Order Created", { description: "Short raw materials were sent to Inventory as requests." });
      setShowAddOrderModal(false);
      // Snap the timeline to the order's date so the box is immediately visible
      if (variables.start_time) {
        setJumpTarget(new Date(variables.start_time));
      }
      setActiveTab('schedule');
      setNewOrder({ recipe: "", quantity: 5000, line: "", warehouse: "", start_time: format(new Date(), "yyyy-MM-dd'T'HH:mm") });
    },
    onError: (err: any) => {
      const data = err.response?.data;
      const msg = data?.line?.[0] || data?.detail || data?.non_field_errors?.[0] || "Check the form and try again.";
      toast.error("Failed to create order", { description: msg });
    }
  });

  // Stock check for the batch being planned: warns when an intermediate (e.g.
  // baked cookies) must be produced before this run can go ahead.
  const { data: materialCheck } = useQuery({
    queryKey: ['recipe-material-check', newOrder.recipe, newOrder.quantity],
    queryFn: async () => (await getRecipeMaterialCheck(parseInt(newOrder.recipe), newOrder.quantity)).data,
    enabled: showAddOrderModal && !!newOrder.recipe && newOrder.quantity > 0,
  });

  // Raw materials short for this batch: these become inventory requests when the
  // order is created (intermediates are produced, never requested).
  const rawShortCount = (materialCheck?.rows || []).filter(
    (r: any) => r.short > 0 && r.category === "raw_material"
  ).length;

  const setDefaultLineMutation = useMutation({
    mutationFn: ({ id, line }: { id: number; line: number | null }) => updateRecipe(id, { default_line: line }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Default line saved", { description: "New batches of this product are assigned to it automatically." });
    },
    onError: (err: any) => {
      toast.error("Could not save the default line", { description: err.response?.data?.default_line?.[0] || "Try again." });
    }
  });

  const createRecipeMutation = useMutation({
    mutationFn: (data: any) => createRecipe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Routing Created");
      setShowAddRecipeModal(false);
      setNewRecipe({ product: "" });
    },
    onError: (error: any) => {
      const data = error.response?.data;
      const isHtml = typeof data === "string" && data.includes("<!doctype");
      const msg = isHtml
        ? "This product may already have a recipe."
        : data?.product?.[0] || data?.non_field_errors?.[0] || "Something went wrong.";
      toast.error("Failed to create formula", { description: msg });
    }
  });

  const createLineMutation = useMutation({
    mutationFn: (data: { name: string; location?: string; capacity?: number }) =>
      createProductionLine(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-lines'] });
      toast.success("Production Line Created", { description: "The line is now available for scheduling." });
      setShowAddLineModal(false);
      setNewLine({ name: "", location: "Main Facility", capacity: "1000" });
    },
    onError: (error: any) => {
      const data = error?.response?.data;
      const msg = data?.name?.[0] || data?.detail || error?.message || "Could not create line.";
      toast.error("Failed to create line", { description: String(msg) });
    },
  });

  const startOrderMutation = useMutation({
    mutationFn: (id: number) => startProductionOrder(id),
    onMutate: (id) => { setStartingOrderId(id); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast.success("Production Started", { description: "The batch is now running on the production line." });
    },
    onError: (error: any) => {
      toast.error("Failed to start", { description: error.response?.data?.error || "Check line availability." });
    },
    onSettled: () => { setStartingOrderId(null); },
  });

  const completeOrderMutation = useMutation({
    mutationFn: (id: number) => completeProductionOrder(id),
    onMutate: (id) => { setCompletingOrderId(id); },
    onSuccess: (res: any) => {
      ['production-orders', 'production-plans', 'stock', 'items', 'wip'].forEach((k) =>
        queryClient.invalidateQueries({ queryKey: [k] }));
      toast.success("Work order completed", {
        description: res?.data?.status || "All steps finished and the output booked.",
      });
    },
    onError: (error: any) => {
      if (error.response?.status === 401) {
        toast.error("Session Expired", { description: "Please log in again." });
        return;
      }
      const raw = error.response?.data?.error || error.response?.data?.detail || "Check stock and ingredients.";
      const msg = Array.isArray(raw) ? raw.join(" · ") : String(raw);
      toast.error("Could not complete the work order", { description: msg });
    },
    onSettled: () => { setCompletingOrderId(null); },
  });

  const addIngredientMutation = useMutation({
    mutationFn: (data: any) => addRecipeIngredient(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Ingredient Added");
      setShowAddIngredientModal(false);
    }
  });

  const updateOrderMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => updateProductionOrder(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast.success("Batch Scheduled", { description: "Production line and time assigned." });
      setSelectedOrderToSchedule(null);
    },
    onError: (err: any) => {
      toast.error("Schedule Failed", { description: err.response?.data?.line?.[0] || err.response?.data?.error || "Could not schedule." });
    }
  });

  const hours = Array.from({ length: 24 }, (_, i) => i);

  const windowEnd = addDays(windowStart, SCHEDULE_DAYS);
  const scheduleDays = Array.from({ length: SCHEDULE_DAYS }, (_, i) => addDays(windowStart, i));
  const scheduleX = (d: Date) => ((d.getTime() - windowStart.getTime()) / 3600000) * PX_PER_HOUR;
  // Planned orders are placed by planned start/end; started ones by start time.
  const orderStartIso = (o: any) => o.start_time || o.planned_start;
  const orderHours = (o: any, capacity: number) => {
    if (!o.start_time && o.planned_start && o.planned_end) {
      const h = (parseISO(o.planned_end).getTime() - parseISO(o.planned_start).getTime()) / 3600000;
      if (h > 0) return h;
    }
    return (o.quantity || 0) / (capacity || 1000);
  };
  const inScheduleWindow = (o: any, capacity: number) => {
    const iso = orderStartIso(o);
    if (!iso) return false;
    const st = parseISO(iso);
    return addHours(st, orderHours(o, capacity)) > windowStart && st < windowEnd;
  };

  // Opening the Schedule tab scrolls to now.
  useEffect(() => {
    if (activeTab === 'schedule') setJumpTarget(startOfDay(new Date()));
  }, [activeTab]);
  // Scroll to jumpTarget, moving the 30-day window first if it lies outside it.
  useEffect(() => {
    if (!jumpTarget) return;
    if (jumpTarget < windowStart || jumpTarget >= addDays(windowStart, SCHEDULE_DAYS)) {
      setWindowStart(subDays(startOfDay(jumpTarget), 7));
      return;
    }
    if (!scheduleEl) return; // timeline not mounted yet; runs again when it is
    scheduleEl.scrollTo({ left: Math.max(0, scheduleX(jumpTarget)), behavior: 'smooth' });
    setSelectedDate(startOfDay(jumpTarget));
    setJumpTarget(null);
  }, [jumpTarget, windowStart, scheduleEl]);
  // The date label follows the scroll position (day at the left edge).
  const onScheduleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const d = addHours(windowStart, e.currentTarget.scrollLeft / PX_PER_HOUR + 2);
    if (!isSameDay(d, selectedDate)) setSelectedDate(startOfDay(d));
  };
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

  // If not authorized, show access denied
  if (!canModify && !canViewPlans) {
    return (
      <MainLayout title="Production" subtitle="Production planning, work orders, and line performance">
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <ShieldCheck className="h-16 w-16 text-slate-200 dark:text-slate-800" />
          <p className="text-sm font-bold uppercase tracking-widest text-slate-400">Production access restricted</p>
          <p className="text-xs text-slate-400">Only Production and Admin users can access this module.</p>
        </div>
      </MainLayout>
    );
  }

  const visibleOrders = orders.filter((o: any) =>
    showCompletedOrders ? o.status === 'completed' : o.status !== 'completed'
  );

  return (
    <MainLayout title="Production" subtitle="Production planning, work orders, and line performance">
      <div className="space-y-8 pb-20">
        <div className="flex justify-end">
          <Button variant="outline" onClick={() => navigate("/instruments?tab=build")}>Instrument builds and calibration</Button>
        </div>

        {/* Operational Health Metrics */}
        {canModify && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "OEE Efficiency", value: "88.4%", icon: Activity, trend: "+2.4%", trendUp: true, color: "text-blue-500" },
            { label: "Active Work Orders", value: activeOrders.toString(), icon: Factory, sub: "Running across lines" },
            { label: "Quality Compliance", value: "99.8%", icon: ShieldCheck, trend: "Optimal", trendColor: "text-emerald-500" },
            { label: "Next Changeover", value: "14:30", icon: Clock, sub: "Line B - Routing v2.4" },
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
        </div>}

        {!canModify && (
          <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 dark:border-blue-900/30 dark:bg-blue-950/20">
            <h2 className="font-semibold">Production Planning handoff</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review order-specific material requirements here. Sales can view availability; Inventory/Store owns purchase requisitions. Production scheduling and production-order conversion remain with Production.
            </p>
          </div>
        )}

        {/* Timeline Controls */}
        {canModify && <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              <Button variant="ghost" size="icon" aria-label="Previous day"
                onClick={() => { setActiveTab('schedule'); setJumpTarget(subDays(startOfDay(selectedDate), 1)); }}
                className="h-9 w-9 rounded-lg text-slate-500">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="px-4 py-1.5 flex flex-col items-center min-w-[140px]">
                <span className="text-[10px] font-semibold uppercase text-blue-600 tracking-tighter">Production Date</span>
                <span className="text-xs font-semibold text-slate-900 dark:text-white uppercase">{format(selectedDate, "MMM dd, yyyy")}</span>
              </div>
              <Button variant="ghost" size="icon" aria-label="Next day"
                onClick={() => { setActiveTab('schedule'); setJumpTarget(addDays(startOfDay(selectedDate), 1)); }}
                className="h-9 w-9 rounded-lg text-slate-500">
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-9 rounded-lg px-3 text-xs font-semibold text-blue-600"
                onClick={() => { setActiveTab('schedule'); setJumpTarget(startOfDay(new Date())); }}>
                Today
              </Button>
            </div>

            <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              {/* Tabs follow the standard make-to-order flow left to right:
                  plan the work -> schedule it -> execute on the shop floor ->
                  raise material requisitions, with BOM/routing and capacity as
                  the supporting master data. The `id`s are unchanged; only the
                  labels and order are standardised. */}
              {[
                { id: 'plans', label: 'Production Plans', icon: ClipboardList },
                { id: 'schedule', label: 'Schedule', icon: Calendar },
                { id: 'shop-floor', label: 'Shop Floor', icon: Wrench },
                { id: 'requests', label: 'Material Requisitions', icon: ClipboardList },
                { id: 'bom', label: 'BOM & Routing', icon: Layers },
                { id: 'lines', label: 'Lines & Capacity', icon: Factory },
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
              <Download className="mr-2 h-4 w-4" /> Export
            </Button>
            {activeTab === 'schedule' && (
              <Button
                variant="premium"
                className="h-10 px-6 rounded-xl font-black text-[9px] uppercase tracking-[0.2em] shadow-xl shadow-blue-600/30"
                onClick={() => setShowAddOrderModal(true)}
              >
                <Plus className="mr-2 h-4 w-4" /> New Work Order
              </Button>
            )}
          </div>
        </div>}

          {activeTab === 'requests' && (
            <motion.div key="requests" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5">
              <div className="relative rounded-2xl border border-blue-50 dark:border-blue-900/10 bg-white dark:bg-slate-950 overflow-hidden shadow-sm">
                <div className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Production Requests</h3>
                    <p className="text-sm text-muted-foreground">Orders Inventory has sent over for production.</p>
                  </div>
                </div>
                {requestsLoading ? (
                  <div className="py-8 text-center text-muted-foreground">Loading requests...</div>
                ) : visibleRequests.length === 0 ? (
                  <div className="py-12 text-center">
                    <ClipboardList className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                    <div className="font-medium">No incoming requests</div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Orders appear here once Inventory sends them for production.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {visibleRequests.map((r: any) => (
                      <div key={r.sales_order_id} className="rounded-lg border p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="font-medium">
                              SO#{r.sales_order_id}
                              <span className="text-muted-foreground font-normal ml-2">{r.customer_name}</span>
                            </div>
                            <div className="text-sm text-muted-foreground mt-1">
                              {r.items.map((i: any) => `${i.item_name} × ${i.quantity}${i.unit ? ` ${i.unit}` : ''}`).join(', ')}
                            </div>
                          </div>
                          <Button
                            onClick={() => startProductionMutation.mutate(r.next_batch_id)}
                            disabled={startProductionMutation.isPending || r.all_running}
                          >
                            <ArrowRight className="h-4 w-4 mr-2" />
                            {r.all_running ? 'In Progress' : 'Start Production'}
                          </Button>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
                          {r.production_orders.map((b: any) => (
                            <span
                              key={b.id}
                              className="text-xs rounded-md border px-2 py-1 text-muted-foreground"
                            >
                              WO #{b.id} · {b.product} × {b.quantity} · {b.status}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                </div>
              </div>

              <div className="relative rounded-2xl border border-blue-50 dark:border-blue-900/10 bg-white dark:bg-slate-950 overflow-hidden shadow-sm">
                <div className="p-6">
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold">Material Procurement Tracking</h3>
                    <p className="text-sm text-muted-foreground">
                      Raw-material shortages are requested automatically when a Production Order is created. Planning can continue while Inventory procures them.
                    </p>
                  </div>
                  {inventoryRequestsLoading ? (
                    <div className="py-8 text-center text-muted-foreground">Loading material requests...</div>
                  ) : visibleInventoryRequests.length === 0 ? (
                    <div className="py-10 text-center text-sm text-muted-foreground">
                      No material requests for the selected order.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-900">
                          <tr>
                            <th className="px-4 py-3 font-medium text-muted-foreground">Material</th>
                            <th className="px-4 py-3 font-medium text-muted-foreground">For</th>
                            <th className="px-4 py-3 font-medium text-muted-foreground">Required</th>
                            <th className="px-4 py-3 font-medium text-muted-foreground">Warehouse</th>
                            <th className="px-4 py-3 font-medium text-muted-foreground">Purchase Order</th>
                            <th className="px-4 py-3 font-medium text-muted-foreground">Progress</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {visibleInventoryRequests.map((request: any) => {
                            const progress = getInventoryRequestProgress(request);
                            return (
                              <tr key={request.id}>
                                <td className="px-4 py-3 font-medium">{request.item_name}</td>
                                <td className="px-4 py-3 text-muted-foreground">
                                  {request.sales_order_id
                                    ? `SO #${request.sales_order_id}${request.customer_name ? ` · ${request.customer_name}` : ''}`
                                    : request.origin_label}
                                  {request.production_plan_number && (
                                    <div className="text-xs">Plan {request.production_plan_number}</div>
                                  )}
                                  {request.production_order && (
                                    <div className="text-xs">Production Order #{request.production_order}</div>
                                  )}
                                </td>
                                <td className="px-4 py-3 font-mono">
                                  {formatQty(request.quantity)} {request.item_unit || ''}
                                </td>
                                <td className="px-4 py-3 text-muted-foreground">{request.warehouse_name}</td>
                                <td className="px-4 py-3 text-muted-foreground">
                                  {request.purchase_order
                                    ? `PO #${request.purchase_order} · ${request.purchase_order_status || 'Pending'}`
                                    : 'Not created'}
                                </td>
                                <td className="px-4 py-3">
                                  <Badge variant="outline" className={cn("font-semibold", progress.className)}>
                                    {progress.label}
                                  </Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {activeTab === "schedule" && (() => {
            const now = new Date();
            const totalPx = SCHEDULE_DAYS * DAY_PX;
            // Rows: every production line, plus one for orders with no line yet.
            const lineIds = new Set(lines.map((l: any) => l.id));
            const unassigned = orders.filter((o: any) => !lineIds.has(o.line) && inScheduleWindow(o, 1000));
            const rows: any[] = [
              ...lines,
              ...(unassigned.length ? [{ id: "__none__", name: "No line assigned", location: "Assign a line to schedule", capacity: 1000, is_active: true, _unassigned: true }] : []),
            ];
            const visibleCount = rows.reduce((n: number, line: any) => n + orders.filter((o: any) =>
              (line._unassigned ? !lineIds.has(o.line) : o.line === line.id) && inScheduleWindow(o, line.capacity)).length, 0);
            // Grid: a strong line per day, a light line every 6 hours.
            const gridBg = {
              backgroundImage: `repeating-linear-gradient(to right, transparent 0, transparent ${DAY_PX - 1}px, rgba(148,163,184,0.45) ${DAY_PX - 1}px, rgba(148,163,184,0.45) ${DAY_PX}px), repeating-linear-gradient(to right, transparent 0, transparent ${6 * PX_PER_HOUR - 1}px, rgba(148,163,184,0.15) ${6 * PX_PER_HOUR - 1}px, rgba(148,163,184,0.15) ${6 * PX_PER_HOUR}px)`,
            };
            return (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="relative rounded-2xl border border-blue-50 dark:border-blue-900/10 bg-white dark:bg-slate-950 overflow-hidden shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-50 px-4 py-2 text-xs text-muted-foreground dark:border-blue-900/20">
                <span>
                  Showing {format(windowStart, "dd MMM")} – {format(addDays(windowEnd, -1), "dd MMM yyyy")} · {visibleCount} work order{visibleCount === 1 ? "" : "s"} · scroll sideways to move through the days
                </span>
                <span className="flex items-center gap-3">
                  <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-px bg-rose-500" /> now</span>
                  <span>Click a block to schedule it</span>
                </span>
              </div>
              {(() => {
                const undated = orders.filter((o: any) => !orderStartIso(o) && !['completed', 'closed', 'cancelled'].includes(o.status));
                if (!undated.length) return null;
                return (
                  <div className="flex flex-wrap items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    <span className="font-semibold">Not scheduled yet ({undated.length}):</span>
                    {undated.map((o: any) => (
                      <button key={o.id} type="button" onClick={() => setSelectedOrderToSchedule(o)}
                        className="rounded border border-amber-300 bg-white px-2 py-0.5 font-medium hover:bg-amber-100 dark:border-amber-800 dark:bg-transparent dark:hover:bg-amber-900/40"
                        title="Give this work order a start time and line">
                        {o.order_number || `PRD-${o.id}`} · {o.recipe_name} · {Number(o.quantity).toLocaleString()} U
                      </button>
                    ))}
                  </div>
                );
              })()}
              <div ref={setScheduleEl} onScroll={onScheduleScroll} className="overflow-x-auto scrollbar-thin pb-2">
                <div className="relative" style={{ width: totalPx + 240 }}>
                  {/* Header: days + hours */}
                  <div className="sticky top-0 z-30 flex bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-blue-50 dark:border-blue-900/20">
                    <div className="sticky left-0 z-40 w-[240px] shrink-0 p-4 bg-white dark:bg-slate-900 border-r border-blue-50 dark:border-blue-900/20 flex items-center gap-2">
                      <div className="h-6 w-6 rounded bg-blue-600/10 flex items-center justify-center">
                        <Activity className="h-3.5 w-3.5 text-blue-600" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Production line</span>
                    </div>
                    <div className="flex">
                      {scheduleDays.map((d) => {
                        const today = isSameDay(d, now);
                        const weekend = d.getDay() === 0 || d.getDay() === 6;
                        return (
                          <div key={d.toISOString()} style={{ width: DAY_PX }}
                            className={cn("shrink-0 border-r border-slate-300/60 dark:border-slate-700/60", weekend && "bg-slate-50 dark:bg-slate-900/60", today && "bg-blue-50 dark:bg-blue-950/40")}>
                            <div className={cn("sticky left-[240px] w-fit px-2 pt-1.5 text-[11px] font-semibold", today ? "text-blue-700 dark:text-blue-300" : "text-slate-700 dark:text-slate-200")}>
                              {format(d, "EEE dd MMM")}{today ? " · Today" : ""}
                            </div>
                            <div className="flex">
                              {[0, 6, 12, 18].map((h) => (
                                <div key={h} style={{ width: 6 * PX_PER_HOUR }} className="px-1 pb-1 text-[9px] text-slate-400">{String(h).padStart(2, "0")}:00</div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Current time */}
                  {now >= windowStart && now < windowEnd && (
                    <div className="absolute top-0 bottom-0 z-20 w-px bg-rose-500 pointer-events-none"
                      style={{ left: 240 + scheduleX(now), boxShadow: '0 0 8px rgba(244, 63, 94, 0.4)' }}>
                      <div className="absolute top-0 -left-1 h-2 w-2 rounded-full bg-rose-500" />
                    </div>
                  )}

                  {/* Rows */}
                  <div className="divide-y divide-blue-50 dark:divide-blue-900/10">
                    {rows.map((line: any) => {
                      const cap = line.capacity || 1000;
                      const lineOrders = orders
                        .filter((o: any) => (line._unassigned ? !lineIds.has(o.line) : o.line === line.id) && inScheduleWindow(o, cap))
                        .sort((a: any, b: any) => parseISO(orderStartIso(a)).getTime() - parseISO(orderStartIso(b)).getTime());
                      // Stack overlapping orders into levels.
                      const levels: any[][] = [];
                      const placed = lineOrders.map((order: any) => {
                        const start = parseISO(orderStartIso(order)).getTime();
                        const end = start + orderHours(order, cap) * 3600000;
                        let level = 0;
                        while (levels[level] && levels[level].some((o: any) => start < o.end && end > o.start)) level++;
                        (levels[level] = levels[level] || []).push({ start, end });
                        return { ...order, level };
                      });
                      return (
                        <div key={line.id} className="flex group transition-colors" style={{ minHeight: `${Math.max(104, levels.length * 76 + 28)}px` }}>
                          <div className="sticky left-0 z-20 w-[240px] shrink-0 p-5 bg-white dark:bg-slate-950 border-r border-blue-50 dark:border-blue-900/20 flex flex-col justify-center gap-1.5 group-hover:bg-slate-50 dark:group-hover:bg-slate-900 transition-colors">
                            <div className="flex items-center justify-between">
                              <span className={cn("text-sm font-bold tracking-tight", line._unassigned ? "text-amber-700 dark:text-amber-300" : "text-slate-900 dark:text-white")}>{line.name}</span>
                              {!line._unassigned && <div className={cn("h-1.5 w-1.5 rounded-full", line.is_active ? "bg-emerald-500" : "bg-rose-500")} />}
                            </div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{line.location}</p>
                            <div className="flex items-center gap-2">
                              {!line._unassigned && (
                                <Badge variant="outline" className="h-4 px-1.5 text-[8px] font-bold border-blue-100 dark:border-blue-900/30 text-blue-600">{line.capacity} U/HR</Badge>
                              )}
                              <span className="text-[10px] text-slate-400">{lineOrders.length} in window</span>
                            </div>
                          </div>
                          <div className="relative bg-slate-50/30 dark:bg-slate-900/10" style={{ width: totalPx, ...gridBg }}>
                            {placed.map((order: any) => {
                              const start = parseISO(orderStartIso(order));
                              const durationHours = orderHours(order, cap);
                              const left = Math.max(0, scheduleX(start));
                              const width = Math.max(36, Math.min(totalPx - left, durationHours * PX_PER_HOUR - (scheduleX(start) < 0 ? -scheduleX(start) : 0)));
                              const narrow = width < 130;
                              const planned = !order.start_time;
                              return (
                                <div
                                  key={order.id}
                                  className={cn(
                                    "absolute h-[60px] rounded-lg border cursor-pointer shadow-sm hover:shadow-md hover:z-10 transition-shadow overflow-hidden",
                                    narrow ? "p-1.5 flex items-center justify-center" : "px-2.5 py-2 flex flex-col justify-between",
                                    getStatusStyle(order.status),
                                    planned && "border-dashed",
                                  )}
                                  style={{ left, width, top: order.level * 76 + 18 }}
                                  onClick={() => setSelectedOrderToSchedule(order)}
                                  title={`${order.recipe_name || 'Work order'} — ${order.quantity} U${order.production_plan_number ? ` · Plan ${order.production_plan_number}` : ''}${order.sales_order_number ? ` · ${order.sales_order_number}` : ''} — ${format(start, 'dd MMM HH:mm')} → ${format(addHours(start, durationHours), 'dd MMM HH:mm')}${planned ? ' (planned)' : ''}`}
                                >
                                  {narrow ? (
                                    <span className="text-[9px] font-bold opacity-80 text-center leading-tight truncate">{format(start, "HH:mm")}</span>
                                  ) : (
                                    <>
                                      <div className="flex items-start justify-between gap-2 overflow-hidden">
                                        <div className="flex min-w-0 flex-col">
                                          <span className="truncate text-[11px] font-bold uppercase">{order.recipe_name || "Work order"}</span>
                                          <span className="truncate text-[9px] font-semibold opacity-70">
                                            {order.order_number || `PRD-${order.id}`}{order.sales_order_number ? ` · ${order.sales_order_number}` : ''}
                                          </span>
                                        </div>
                                        <span className="shrink-0 text-[10px] font-bold">{Number(order.quantity).toLocaleString()} U</span>
                                      </div>
                                      <div className="flex items-center gap-1 text-[9px] font-semibold opacity-70">
                                        <span>{format(start, "dd MMM HH:mm")}</span>
                                        <ArrowRight className="h-2 w-2" />
                                        <span>{format(addHours(start, durationHours), "dd MMM HH:mm")}</span>
                                        {planned && <span className="ml-auto">planned</span>}
                                      </div>
                                    </>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    {/* Empty state — no production lines yet */}
                    {lines.length === 0 && (
                      <div className="sticky left-0 flex w-[min(100vw,800px)] flex-col items-center justify-center gap-3 py-16 text-center">
                        <Factory className="h-10 w-10 text-muted-foreground/40" />
                        <div>
                          <p className="text-sm font-semibold text-foreground">No production lines yet</p>
                          <p className="text-xs text-muted-foreground mt-1">Add a production line to start scheduling work orders.</p>
                        </div>
                        <Button size="sm" className="gap-2" onClick={() => setShowAddLineModal(true)}>
                          <Plus className="h-4 w-4" /> Create Production Line
                        </Button>
                      </div>
                    )}

                    {lines.length > 0 && (
                      <div className="sticky left-0 flex w-fit items-center gap-2 px-6 py-3 bg-white dark:bg-slate-950">
                        <Button size="sm" variant="outline" className="gap-2" onClick={() => setShowAddLineModal(true)}>
                          <Plus className="h-4 w-4" /> Add Production Line
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
            );
          })()}

          {activeTab === "plans" && (
            <motion.div
              key="plans-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-4 rounded-2xl border border-blue-50 dark:border-blue-900/10 shadow-sm">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white uppercase tracking-tight">Production Plan Orders</h3>
                  <p className="text-xs text-muted-foreground">
                    Orders sent by Sales arrive here. Click a plan to see every material it needs (sub-products and raw materials), then create the work order.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {visiblePlans.filter((p: any) => !['converted', 'cancelled'].includes(p.status)).length > 0 && (
                    <Badge className="text-xs px-3 py-1 bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300">
                      {visiblePlans.filter((p: any) => !['converted', 'cancelled'].includes(p.status)).length} awaiting production
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-xs font-mono px-3 py-1 bg-blue-50/50 dark:bg-blue-950/30 text-blue-600 border-blue-200">
                    {visiblePlans.length} total
                  </Badge>
                </div>
              </div>

              <Card variant="glass" className="overflow-hidden border-none shadow-none">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                        <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Plan Number</th>
                        <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Customer Order</th>
                        <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Customer</th>
                        <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Product / Item</th>
                        <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Planned Qty</th>
                        <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Target Date</th>
                        <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Work Order</th>
                        <th className="px-6 py-4 text-xs font-medium text-slate-400 text-right uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                      {plansLoading ? (
                        <tr>
                          <td colSpan={9} className="py-12 text-center text-sm text-muted-foreground">
                            <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-blue-600" />
                            Loading Production Plans...
                          </td>
                        </tr>
                      ) : visiblePlans.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-16 text-center text-sm text-slate-400">
                            <ClipboardList className="h-10 w-10 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
                            <p className="font-semibold uppercase tracking-wider text-xs">No Production Plans Yet</p>
                            <p className="text-xs text-muted-foreground mt-1">When Sales clicks "Send to Production" on a confirmed order, it appears here.</p>
                          </td>
                        </tr>
                      ) : (
                        visiblePlans.map((plan: any) => (
                          <tr
                            key={plan.id}
                            className="hover:bg-blue-50/40 dark:hover:bg-blue-900/10 transition-colors cursor-pointer"
                            onClick={() => { setSelectedMrpWarehouse("all"); openMrpModal(plan, "all"); }}
                            title="Open plan: all materials needed"
                          >
                            <td className="px-6 py-4 font-mono font-bold text-xs text-blue-600">
                              {plan.plan_number}
                              {!['converted', 'cancelled'].includes(plan.status) && (
                                <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">New</span>
                              )}
                            </td>
                            <td className="px-6 py-4 font-semibold text-xs text-slate-700 dark:text-slate-300">
                              {plan.sales_order_number || `SO-${plan.sales_order}`}
                            </td>
                            <td className="px-6 py-4 text-xs font-medium text-slate-900 dark:text-white uppercase tracking-tight">
                              {plan.customer_name || "—"}
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase">{plan.item_name}</span>
                            </td>
                            <td className="px-6 py-4 text-xs font-semibold text-blue-600">
                              {formatQty(plan.planned_quantity)} {plan.item_unit || 'units'}
                              {plan.order_quantity !== plan.planned_quantity && (
                                <span className="text-[10px] text-slate-400 ml-1">(of {formatQty(plan.order_quantity)})</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-xs text-slate-500">
                              {plan.target_date ? format(parseISO(plan.target_date), "MMM dd, yyyy") : "Flexible"}
                            </td>
                            <td className="px-6 py-4">
                              <Badge
                                variant={plan.status === 'converted' ? 'success' : plan.status === 'cancelled' ? 'destructive' : 'outline'}
                                className={cn(
                                  "text-[9px] h-5 px-2 font-bold uppercase tracking-wider",
                                  plan.status === 'planned' && "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300",
                                  plan.status === 'converted' && "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300",
                                  plan.status === 'draft' && "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300",
                                )}
                              >
                                {plan.status}
                              </Badge>
                            </td>
                            <td className="px-6 py-4">
                              {plan.production_orders && plan.production_orders.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {plan.production_orders.map((po: any) => (
                                    <Badge key={po.id} variant="secondary" className="text-[9px] font-mono h-5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                      WO #{po.id} ({po.status})
                                    </Badge>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400 italic">Not started</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 rounded-lg border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 font-semibold text-[9px] uppercase tracking-wider hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                                  onClick={() => {
                                    setSelectedMrpWarehouse("all");
                                    openMrpModal(plan, "all");
                                  }}
                                >
                                  <Layers className="h-3 w-3 mr-1" /> Open Plan
                                </Button>
                                {canModify && plan.status !== 'converted' && plan.status !== 'cancelled' && (
                                  <Button
                                    size="sm"
                                    className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                    disabled={convertingPlanId === plan.id}
                                    onClick={() => convertPlanMutation.mutate(plan.id)}
                                  >
                                    {convertingPlanId === plan.id ? "Creating..." : "Create Work Order"}
                                  </Button>
                                )}
                                {canModify && (plan.production_orders || [])
                                  .filter((po: any) => ['scheduled', 'material_pending', 'approved', 'delayed', 'running', 'partially_completed'].includes(po.status))
                                  .slice(0, 1)
                                  .map((po: any) => (
                                    <Button
                                      key={po.id}
                                      size="sm"
                                      className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                      disabled={completingOrderId === po.id}
                                      title="Finish every step of this work order and book the output"
                                      onClick={() => {
                                        if (window.confirm(`Complete work order #${po.id} for ${plan.item_name}? All remaining steps will be finished and the output booked.`)) {
                                          completeOrderMutation.mutate(po.id);
                                        }
                                      }}
                                    >
                                      {completingOrderId === po.id ? "Completing..." : "Complete Work Order"}
                                    </Button>
                                  ))}
                                {canModify && plan.status === 'converted' && !(plan.production_orders || []).some((po: any) => ['scheduled', 'material_pending', 'approved', 'delayed', 'running', 'partially_completed'].includes(po.status)) && (
                                  <Badge variant="outline" className="text-[9px] text-emerald-600 border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/30 font-bold uppercase tracking-wider">
                                    Done
                                  </Badge>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>
          )}


          {activeTab === "lines" && (
            <motion.div
              key="lines-grid"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              <CostSummaryCards summary={lineCosts} />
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
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Status</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white uppercase">{line.status}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      <span>Mechanical Health</span>
                      <span className="text-emerald-500">Optimum</span>
                    </div>
                    <Progress value={94} className="h-1.5 [&>div]:bg-blue-600" />
                  </div>
                  <LineCostPanel lineId={line.id} canEdit={canModify} cost={lineCosts?.lines.find((c) => c.line_id === line.id)} />
                </Card>
              ))}
            </motion.div>
          )}

          {/* Bill of Materials — the single BOM editor for the whole ERP */}
          {activeTab === 'bom' && (
            <motion.div key="bom" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <BomManager canModify={canModify} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Work Orders Registry */}
        {activeTab === 'schedule' && (
          <div className="mt-12 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-blue-600" />
                Work Orders Registry
              </h3>
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
                <button
                  onClick={() => setShowCompletedOrders(false)}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                    !showCompletedOrders
                      ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  Active
                </button>
                <button
                  onClick={() => setShowCompletedOrders(true)}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                    showCompletedOrders
                      ? "bg-white dark:bg-slate-800 text-emerald-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  <History className="h-3 w-3 inline mr-1.5" />
                  Completed
                </button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleOrders
                .sort((a: any, b: any) => b.id - a.id)
                .map((order: any) => (
                  <Card key={order.id} variant="glass" className="flex flex-col border-none shadow-xl bg-white dark:bg-slate-900/50">
                    <CardHeader className="p-5 border-b border-blue-50 dark:border-blue-900/10">
                      <div className="flex justify-between items-start">
                        <Badge className={cn("text-[8px] font-black uppercase border-none", getStatusStyle(order.status))}>
                          {order.status}
                        </Badge>
                        <span className="text-[10px] font-black text-blue-600">PRD-{order.id}</span>
                      </div>
                      <CardTitle className="text-base font-black uppercase tracking-tight text-slate-900 dark:text-white mt-3">
                        {order.recipe_name || "Production Batch"}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-5 flex-1 space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <p className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest">Target Output</p>
                          <p className="text-xl font-semibold text-slate-900 dark:text-white">{order.quantity.toLocaleString()}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest">Line</p>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">{order.line_name || 'Unassigned'}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-blue-50 dark:border-blue-900/10">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span className="text-[10px] font-semibold text-slate-500 uppercase">
                          {order.start_time ? format(parseISO(order.start_time), "MMM dd, HH:mm") : 'Not scheduled'}
                        </span>
                      </div>

                      {order.intermediate_warnings?.length > 0 && (
                        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 space-y-1">
                          {order.intermediate_warnings.map((w: string, i: number) => (
                            <p key={i} className="flex gap-1.5 text-[11px] leading-snug text-amber-700 dark:text-amber-400">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> {w}
                            </p>
                          ))}
                        </div>
                      )}
                    </CardContent>
                    <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-900/50 border-t border-blue-50 dark:border-blue-900/10 gap-2">
                      {order.status === 'scheduled' && (
                        <>
                          <Button
                            variant="outline"
                            className="flex-1 h-10 rounded-xl border-blue-600/20 text-blue-600 font-semibold text-[10px] uppercase tracking-widest hover:bg-blue-50"
                            onClick={() => navigate('/inventory')}
                            title="View inventory requests for this batch"
                          >
                            <ClipboardList className="h-3 w-3 mr-2" /> Materials
                          </Button>
                        </>
                      )}
                      {['scheduled', 'material_pending', 'approved', 'delayed', 'running', 'partially_completed'].includes(order.status) && (
                        <Button
                          className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[10px] uppercase tracking-widest"
                          disabled={completingOrderId === order.id}
                          title="Finish every step and book the output in one click"
                          onClick={() => completeOrderMutation.mutate(order.id)}
                        >
                          {completingOrderId === order.id ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <CheckCircle className="h-3 w-3 mr-2" />}
                          {completingOrderId === order.id ? "Completing..." : "Complete Work Order"}
                        </Button>
                      )}
                      {['scheduled', 'material_pending', 'approved', 'delayed', 'running', 'partially_completed'].includes(order.status) && (
                        <p className="w-full text-center text-[9px] text-muted-foreground mt-1">
                          One click: finishes all steps. Sub-products go straight to inventory; finished goods go to QA.
                        </p>
                      )}
                      {order.status === 'completed' && (
                        <div className="flex items-center gap-1.5 w-full justify-center text-emerald-600 text-[10px] font-bold uppercase tracking-wider">
                          <CheckCircle className="h-3.5 w-3.5" /> Work Order Completed
                        </div>
                      )}
                    </CardFooter>
                  </Card>
                ))}
              {visibleOrders.length === 0 && (
                <div className="col-span-full py-20 text-center border-2 border-dashed border-blue-50 dark:border-blue-900/20 rounded-3xl">
                  <Package className="h-10 w-10 mx-auto mb-4 text-slate-200 dark:text-slate-800" />
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    {showCompletedOrders ? "No completed orders yet" : "No active work orders"}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      <AnimatePresence>
        {/* New Production Order */}
        {showAddOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg max-h-[85vh] flex flex-col bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-5 border-b border-border flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-lg font-bold text-foreground">New Production Batch</h3>
                  <p className="text-sm text-muted-foreground mt-1">Configure parameters for the production run</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowAddOrderModal(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="px-8 py-6 space-y-5 overflow-y-auto flex-1 min-h-0">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Routing</Label>
                  <Select
                    value={newOrder.recipe}
                    onValueChange={(v) => {
                      // Preselect the recipe's predefined line (still changeable).
                      const defaultLine = recipes.find((r: any) => r.id.toString() === v)?.default_line;
                      setNewOrder({ ...newOrder, recipe: v, line: defaultLine ? defaultLine.toString() : newOrder.line });
                    }}
                  >
                    <SelectTrigger className="h-10 bg-background border-border text-foreground">
                      <SelectValue placeholder="Select a recipe..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {recipes.map((r: any) => (
                        <SelectItem key={r.id} value={r.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">
                          {r.product_name || items.find((i: any) => i.id === r.product)?.name || `Routing v${r.id}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Production Line <span className="text-destructive">*</span></Label>
                  <Select value={newOrder.line} onValueChange={(v) => setNewOrder({ ...newOrder, line: v })}>
                    <SelectTrigger className="h-10 bg-background border-border text-foreground">
                      <SelectValue placeholder="Select production line..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {lines.map((l: any) => (
                        <SelectItem key={l.id} value={l.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">
                          {l.name} {l.status === 'maintenance' ? '(Under Maintenance)' : ''}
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
                      onChange={(e) => setNewOrder({ ...newOrder, quantity: parseInt(e.target.value) || 1 })}
                      className="h-10 bg-background border-border text-foreground"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Scheduled Start</Label>
                    <Input
                      type="datetime-local"
                      value={newOrder.start_time}
                      onChange={(e) => setNewOrder({ ...newOrder, start_time: e.target.value })}
                      className="h-10 bg-background border-border text-foreground"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Warehouse (output destination)</Label>
                  <Select onValueChange={(v) => setNewOrder({ ...newOrder, warehouse: v })}>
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
                {materialCheck?.warnings?.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      Not enough material for this batch yet. Short raw materials are sent to Inventory as requests when
                      you create the order; intermediates must be produced first.
                    </p>
                    {materialCheck.warnings.map((w: string, i: number) => (
                      <p key={i} className={cn("flex gap-1.5 text-xs leading-snug text-amber-700 dark:text-amber-400",
                        materialCheck.intermediate_warnings?.includes(w) && "font-semibold")}>
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> {w}
                      </p>
                    ))}
                  </div>
                )}
              </div>
              <div className="px-6 py-4 border-t border-border flex gap-4 shrink-0">
                <Button variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setShowAddOrderModal(false)}>Cancel</Button>
                <Button
                  className="flex-[2] h-10 rounded-xl bg-primary hover:bg-primary/90 text-white"
                  disabled={!newOrder.recipe || !newOrder.line || !newOrder.warehouse || createOrderMutation.isPending}
                  onClick={() => createOrderMutation.mutate({
                    recipe: parseInt(newOrder.recipe),
                    quantity: newOrder.quantity,
                    line: newOrder.line ? parseInt(newOrder.line) : null,
                    warehouse: parseInt(newOrder.warehouse),
                    start_time: newOrder.start_time,
                  })}
                >
                  {createOrderMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {createOrderMutation.isPending
                    ? "Creating..."
                    : rawShortCount > 0 ? "Request Raw Materials & Create Order" : "Create Batch"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {activeTab === 'shop-floor' && (
          <motion.div key="shop-floor" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="relative rounded-2xl border border-blue-50 dark:border-blue-900/10 bg-white dark:bg-slate-950 overflow-hidden shadow-sm p-6">
              <ShopFloorContent />
            </div>
          </motion.div>
        )}

        {/* New Recipe/Formula */}
        {showAddRecipeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-border flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-foreground">New Routing</h3>
                  <p className="text-sm text-muted-foreground mt-1">Select a finished product. Products with existing recipes are hidden.</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowAddRecipeModal(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-8 space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Base Product (Finished Good or Semi-Finished)</Label>
                  <Select onValueChange={(v) => setNewRecipe({ ...newRecipe, product: v })}>
                    <SelectTrigger className="h-10 bg-background border-border text-foreground">
                      <SelectValue placeholder="Select product..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {items.filter((i: any) => {
                        if (i.category !== "finished_good" && i.category !== "semi_finished" && i.category !== "intermediate") return false;
                        return !recipes.some((r: any) => r.product === i.id);
                      }).map((item: any) => (
                        <SelectItem key={item.id} value={item.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">
                          {item.name} {item.category === "semi_finished" ? "(Semi-Finished)" : item.category === "intermediate" ? "(Intermediate)" : "(Finished Good)"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="p-6 border-t border-border flex gap-4">
                <Button variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setShowAddRecipeModal(false)}>Cancel</Button>
                <Button
                  className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary/90 text-white"
                  disabled={createRecipeMutation.isPending || !newRecipe.product}
                  onClick={() => createRecipeMutation.mutate({ product: parseInt(newRecipe.product) })}
                >
                  {createRecipeMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {createRecipeMutation.isPending ? "Creating..." : "Create Routing"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Schedule Order (click timeline block) */}
        {selectedOrderToSchedule && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setSelectedOrderToSchedule(null)}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="px-8 py-6 border-b border-border flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Reschedule Order</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    PRD-{selectedOrderToSchedule.id} · {selectedOrderToSchedule.recipe_name}
                    {selectedOrderToSchedule.production_plan_number ? ` · Plan: ${selectedOrderToSchedule.production_plan_number}` : ''}
                    {selectedOrderToSchedule.sales_order_number ? ` · Order: ${selectedOrderToSchedule.sales_order_number}` : ''}
                  </p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSelectedOrderToSchedule(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-8 space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Production Line</Label>
                  <Select
                    value={scheduleForm.line}
                    onValueChange={(v) => setScheduleForm({ ...scheduleForm, line: v })}
                  >
                    <SelectTrigger className="h-10 bg-background border-border text-foreground">
                      <SelectValue placeholder="Select line..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {lines.map((line: any) => (
                        <SelectItem key={line.id} value={line.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">
                          {line.name} ({line.location})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Start Time</Label>
                  <Input
                    type="datetime-local"
                    value={scheduleForm.start_time}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, start_time: e.target.value })}
                    className="h-10 bg-background border-border text-foreground"
                  />
                </div>
              </div>
              <div className="p-6 border-t border-border flex gap-4">
                <Button variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setSelectedOrderToSchedule(null)}>Cancel</Button>
                <Button
                  className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary/90 text-white"
                  disabled={updateOrderMutation.isPending}
                  onClick={() => updateOrderMutation.mutate({
                    id: selectedOrderToSchedule.id,
                    data: {
                      line: scheduleForm.line ? parseInt(scheduleForm.line) : null,
                      start_time: scheduleForm.start_time,
                    }
                  })}
                >
                  {updateOrderMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {updateOrderMutation.isPending ? "Saving..." : "Save Schedule"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Add Ingredient */}
        {showAddIngredientModal && selectedRecipe && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-border flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Add Ingredient</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Routing: {selectedRecipe.product_name || `v${selectedRecipe.id}`} · quantity per batch of {formatQty(selectedRecipe.batch_size ?? 1)}
                  </p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowAddIngredientModal(false)}>
                  <X className="h-4 w-4" />
                </Button>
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
                    <Label className="text-sm font-medium text-foreground">Component / Material</Label>
                    <Select name="item" required>
                      <SelectTrigger className="h-10 bg-background border-border text-foreground">
                        <SelectValue placeholder="Select component..." />
                      </SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        {items
                          .filter((i: any) => (i.category === 'raw_material' || i.category === 'semi_finished' || i.category === 'intermediate') && (!selectedRecipe || i.id !== selectedRecipe.product))
                          .map((item: any) => (
                            <SelectItem key={item.id} value={item.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">
                              {item.name} {item.category === 'semi_finished' ? '(Semi-Finished)' : item.category === 'intermediate' ? '(Intermediate)' : '(Raw Material)'}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Quantity per unit produced</Label>
                    <Input
                      name="quantity"
                      type="number"
                      step="0.0001"
                      placeholder="e.g. 2.5"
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
                    {addIngredientMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    {addIngredientMutation.isPending ? "Adding..." : "Add Ingredient"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* ── MODAL: Create Production Line ── */}
        {showAddLineModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-border shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">New Production Line</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Add a manufacturing line for scheduling</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowAddLineModal(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Line Name *</Label>
                  <Input
                    placeholder="e.g. Line A"
                    value={newLine.name}
                    onChange={(e) => setNewLine({ ...newLine, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Location</Label>
                  <Input
                    placeholder="e.g. Main Facility"
                    value={newLine.location}
                    onChange={(e) => setNewLine({ ...newLine, location: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Capacity (units / hour)</Label>
                  <Input
                    type="number"
                    placeholder="e.g. 1000"
                    value={newLine.capacity}
                    onChange={(e) => setNewLine({ ...newLine, capacity: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex gap-2 px-6 py-4 border-t border-border">
                <Button variant="outline" className="flex-1" onClick={() => setShowAddLineModal(false)}>Cancel</Button>
                <Button
                  className="flex-1"
                  disabled={!newLine.name.trim() || createLineMutation.isPending}
                  onClick={() =>
                    createLineMutation.mutate({
                      name: newLine.name.trim(),
                      location: newLine.location.trim() || "Main Facility",
                      capacity: parseFloat(newLine.capacity) || 1000,
                    })
                  }
                >
                  {createLineMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Create Line
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* ── MODAL: Material Requirements Planning (MRP) ── */}
        {selectedPlanForMrp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-4xl bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden my-8 max-h-[90dvh] flex flex-col"
            >
              {/* Header */}
              <div className="px-8 py-6 border-b border-border flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-foreground">Production Plan · All Materials</h3>
                      <Badge variant="outline" className="font-mono text-[10px] text-indigo-600 border-indigo-300 bg-indigo-50/50 dark:bg-indigo-950/30">
                        {selectedPlanForMrp.plan_number}
                      </Badge>
                      {mrpData?.bom?.version && (
                        <Badge variant="secondary" className="text-[10px] font-mono">
                          BOM v{mrpData.bom.version}
                        </Badge>
                      )}
                      {mrpData?.source === "formula" && (
                        <Badge variant="secondary" className="text-[10px] font-mono">
                          Legacy recipe v{mrpData.formula?.version}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Everything needed to make <span className="font-semibold text-foreground uppercase">{selectedPlanForMrp.item_name}</span> ({formatQty(selectedPlanForMrp.planned_quantity)} {selectedPlanForMrp.item_unit || 'units'}) — sub-products and raw materials, all levels at once.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-lg text-xs"
                    disabled={mrpLoading}
                    onClick={() => openMrpModal(selectedPlanForMrp, selectedMrpWarehouse)}
                  >
                    <RefreshCw className={cn("h-3.5 w-3.5 mr-1.5", mrpLoading && "animate-spin")} />
                    Recalculate
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setSelectedPlanForMrp(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                {mrpLoading ? (
                  <div className="py-20 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-indigo-600 mb-3" />
                    <p className="text-sm font-semibold text-foreground">Running MRP Explosion Engine...</p>
                    <p className="text-xs text-muted-foreground mt-1">Traversing multi-level BOMs & analyzing live inventory balances</p>
                  </div>
                ) : !mrpData ? (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    {mrpError ? (
                      <div className="mx-auto max-w-xl space-y-3">
                        <p className="font-semibold text-amber-700 dark:text-amber-300">Material availability cannot be calculated</p>
                        <p role="alert">{mrpError}</p>
                        <p>
                          Ask a Store or Admin user to create and activate a BOM for {selectedPlanForMrp.item_name} in the Production → Bill of Materials tab. MRP will remain unavailable until its components are configured.
                        </p>
                        {(user?.role === 'store' || user?.role === 'admin') && (
                          <Button variant="outline" onClick={() => navigate("/inventory?view=boms")}>
                            Open BOM Setup
                          </Button>
                        )}
                      </div>
                    ) : (
                      "No MRP data returned."
                    )}
                  </div>
                ) : (
                  <>
                    {mrpData.source === "formula" && (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-100">
                        Material requirements are calculated from the existing production formula. Configure a BOM in Inventory to enable multi-level BOM explosion for this product.
                      </div>
                    )}
                    {/* Status & KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="p-4 rounded-xl border border-border bg-slate-50/50 dark:bg-slate-900/30">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Planned Output</span>
                        <div className="text-lg font-bold text-foreground mt-1">
                          {formatQty(mrpData.planned_quantity)} <span className="text-xs font-normal text-muted-foreground">{mrpData.product?.unit || 'units'}</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground uppercase">{mrpData.product?.category?.replace('_', ' ')}</span>
                      </div>

                      <div className="p-4 rounded-xl border border-border bg-slate-50/50 dark:bg-slate-900/30">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Semi-Finished</span>
                        <div className="text-lg font-bold text-foreground mt-1">
                          {mrpData.semi_finished?.length || 0} <span className="text-xs font-normal text-muted-foreground">sub-assemblies</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          {mrpData.semi_finished?.filter((s: any) => s.shortage_quantity > 0).length || 0} with shortage
                        </span>
                      </div>

                      <div className="p-4 rounded-xl border border-border bg-slate-50/50 dark:bg-slate-900/30">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Raw Materials</span>
                        <div className="text-lg font-bold text-foreground mt-1">
                          {mrpData.raw_materials?.length || 0} <span className="text-xs font-normal text-muted-foreground">items</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          {mrpData.raw_materials?.filter((r: any) => r.shortage_quantity > 0).length || 0} with shortage
                        </span>
                      </div>

                      <div className={cn(
                        "p-4 rounded-xl border",
                        mrpData.has_shortage
                          ? "border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20"
                          : mrpData.consolidated?.some((c: any) => c.status === 'incoming')
                          ? "border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20"
                          : "border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20"
                      )}>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Availability Verdict</span>
                        <div className="mt-1 flex items-center gap-1.5">
                          {mrpData.has_shortage ? (
                            <>
                              <AlertTriangle className="h-4 w-4 text-red-600" />
                              <span className="text-sm font-bold text-red-600 uppercase">Shortage Detected</span>
                            </>
                          ) : mrpData.consolidated?.some((c: any) => c.status === 'incoming') ? (
                            <>
                              <CheckCircle className="h-4 w-4 text-blue-600" />
                              <span className="text-sm font-bold text-blue-600 uppercase">Materials Incoming</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 text-emerald-600" />
                              <span className="text-sm font-bold text-emerald-600 uppercase">All Available</span>
                            </>
                          )}
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          {mrpData.has_shortage 
                            ? "Procurement required" 
                            : mrpData.consolidated?.some((c: any) => c.status === 'incoming')
                            ? "Pending Goods Receipt before shop-floor tasks"
                            : "Ready for shop-floor scheduling"}
                        </span>
                      </div>
                    </div>

                    {/* View Switcher & Warehouse Selector */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                      <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                        <button
                          onClick={() => setMrpViewMode("consolidated")}
                          className={cn(
                            "px-4 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5",
                            mrpViewMode === "consolidated"
                              ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Boxes className="h-3.5 w-3.5" /> Material Requirements
                        </button>
                        <button
                          onClick={() => setMrpViewMode("tree")}
                          className={cn(
                            "px-4 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5",
                            mrpViewMode === "tree"
                              ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <GitBranch className="h-3.5 w-3.5" /> BOM Hierarchy Tree
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <Label className="text-xs text-muted-foreground">Stock Warehouse:</Label>
                        <Select
                          value={selectedMrpWarehouse}
                          onValueChange={(val) => {
                            setSelectedMrpWarehouse(val);
                            openMrpModal(selectedPlanForMrp, val);
                          }}
                        >
                          <SelectTrigger className="h-8 w-44 text-xs bg-background">
                            <SelectValue placeholder="All Warehouses" />
                          </SelectTrigger>
                          <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[210]">
                            <SelectItem value="all" className="text-xs">All Company Warehouses</SelectItem>
                            {warehouses.map((wh: any) => (
                              <SelectItem key={wh.id} value={wh.id.toString()} className="text-xs">
                                {wh.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Consolidated View */}
                    {mrpViewMode === "consolidated" && (
                      <div className="space-y-6">
                        {/* Semi-Finished Section */}
                        {mrpData.semi_finished?.length > 0 && (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <Badge className="bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 text-[10px] uppercase font-bold">
                                Sub-Products (Semi-Finished) — made in-house first
                              </Badge>
                              <span className="text-xs text-muted-foreground">Sub-assemblies to be manufactured or drawn from inventory</span>
                            </div>
                            <div className="rounded-xl border border-border overflow-x-auto">
                              <table className="w-full min-w-[720px] text-left text-xs border-collapse">
                                <thead>
                                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-border">
                                    <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Component Item</th>
                                    <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Gross Required</th>
                                    <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Available In Stock</th>
                                    <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Incoming (PO)</th>
                                    <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Net Requirement</th>
                                    <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Shortage</th>
                                    <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Status</th>
                                    <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Used By</th>
                                    <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Action</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {mrpData.semi_finished.map((item: any) => (
                                    <tr key={item.item_id} className="hover:bg-muted/50 transition-colors">
                                      <td className="px-4 py-2.5 font-semibold text-foreground">
                                        {item.item_name}
                                        {item.sku && <span className="text-[10px] text-muted-foreground ml-1">({item.sku})</span>}
                                      </td>
                                      <td className="px-4 py-2.5 font-mono">{formatQty(item.required_quantity)} {item.unit}</td>
                                      <td className="px-4 py-2.5 font-mono text-muted-foreground">{formatQty(item.available_quantity)} {item.unit}</td>
                                      <td className="px-4 py-2.5 font-mono text-blue-600 font-medium">{formatQty(item.on_order_quantity)} {item.unit}</td>
                                      <td className="px-4 py-2.5 font-mono font-semibold text-indigo-600">{formatQty(item.net_requirement)} {item.unit}</td>
                                      <td className="px-4 py-2.5 font-mono font-bold text-red-600">
                                        {item.shortage_quantity > 0 ? `${formatQty(item.shortage_quantity)} ${item.unit}` : "0"}
                                      </td>
                                      <td className="px-4 py-2.5">
                                        <Badge
                                          variant="outline"
                                          className={cn(
                                            "text-[9px] uppercase font-bold",
                                            startedSfg[item.item_id]
                                              ? "bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300"
                                              : item.status === 'shortage'
                                              ? "bg-red-50 text-red-700 border-red-300 dark:bg-red-950 dark:text-red-300"
                                              : item.status === 'incoming'
                                              ? "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300"
                                              : "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300"
                                          )}
                                        >
                                          {startedSfg[item.item_id] ? "In Production" : item.status}
                                        </Badge>
                                      </td>
                                      <td className="px-4 py-2.5 text-muted-foreground text-[10px]">
                                        {item.used_by?.join(", ") || "—"}
                                      </td>
                                      <td className="px-4 py-2.5">
                                        {startedSfg[item.item_id] ? (
                                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                                            <CheckCircle className="h-3 w-3" />
                                            {startedSfg[item.item_id]} started
                                          </span>
                                        ) : item.shortage_quantity > 0 ? (
                                          <Button
                                            size="sm"
                                            className="h-7 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-bold uppercase tracking-wider"
                                            disabled={startingSfgId === item.item_id || !selectedPlanForMrp}
                                            onClick={() => selectedPlanForMrp && startSfgMutation.mutate({
                                              planId: selectedPlanForMrp.id,
                                              item: item.item_id,
                                              quantity: item.shortage_quantity,
                                            })}
                                            title={`Create a work order to produce ${formatQty(item.shortage_quantity)} ${item.unit} of ${item.item_name} first`}
                                          >
                                            {startingSfgId === item.item_id ? (
                                              <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                            ) : (
                                              <Wrench className="h-3 w-3 mr-1" />
                                            )}
                                            {startingSfgId === item.item_id ? "Starting…" : "Make sub-product"}
                                          </Button>
                                        ) : (
                                          <span className="text-[10px] text-muted-foreground">In stock</span>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        {/* Raw Materials Section */}
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <Badge className="bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 text-[10px] uppercase font-bold">
                              Raw Materials — all levels combined
                            </Badge>
                            <span className="text-xs text-muted-foreground">Consolidated raw ingredients aggregated across all BOM levels</span>
                          </div>
                          <div className="rounded-xl border border-border overflow-x-auto">
                            <table className="w-full min-w-[720px] text-left text-xs border-collapse">
                              <thead>
                                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-border">
                                  <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Raw Material</th>
                                  <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Gross Required</th>
                                  <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Available In Stock</th>
                                  <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Incoming (PO)</th>
                                  <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Net Requirement</th>
                                  <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Shortage</th>
                                  <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">Status</th>
                                  <th className="px-4 py-2.5 font-medium text-muted-foreground uppercase text-[10px]">BOM Parent(s)</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {mrpData.raw_materials?.map((item: any) => (
                                  <tr key={item.item_id} className="hover:bg-muted/50 transition-colors">
                                    <td className="px-4 py-2.5 font-semibold text-foreground">
                                      {item.item_name}
                                      {item.sku && <span className="text-[10px] text-muted-foreground ml-1">({item.sku})</span>}
                                    </td>
                                    <td className="px-4 py-2.5 font-mono">{formatQty(item.required_quantity)} {item.unit}</td>
                                    <td className="px-4 py-2.5 font-mono text-muted-foreground">{formatQty(item.available_quantity)} {item.unit}</td>
                                    <td className="px-4 py-2.5 font-mono text-blue-600 font-medium">{formatQty(item.on_order_quantity)} {item.unit}</td>
                                    <td className="px-4 py-2.5 font-mono font-semibold text-indigo-600">{formatQty(item.net_requirement)} {item.unit}</td>
                                    <td className="px-4 py-2.5 font-mono font-bold text-red-600">
                                      {item.shortage_quantity > 0 ? `${formatQty(item.shortage_quantity)} ${item.unit}` : "0"}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-[9px] uppercase font-bold",
                                          item.status === 'shortage'
                                            ? "bg-red-50 text-red-700 border-red-300 dark:bg-red-950 dark:text-red-300"
                                            : item.status === 'incoming'
                                            ? "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300"
                                            : "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300"
                                        )}
                                      >
                                        {item.status}
                                      </Badge>
                                    </td>
                                    <td className="px-4 py-2.5 text-muted-foreground text-[10px]">
                                      {item.used_by?.join(", ") || "—"}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Tree View */}
                    {mrpViewMode === "tree" && (
                      <div className="space-y-4">
                        <div className="p-4 rounded-xl border border-border bg-slate-50/50 dark:bg-slate-900/30">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="font-bold text-sm text-foreground uppercase">{mrpData.tree?.item_name}</span>
                            <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-300 font-bold uppercase">
                              Level 0 (Finished Product)
                            </Badge>
                            <span className="text-xs font-mono font-bold text-indigo-600 ml-auto">
                              Total Planned: {formatQty(mrpData.tree?.required_quantity)} {mrpData.tree?.unit}
                            </span>
                          </div>

                          {/* Components list */}
                          <div className="space-y-3 pl-4 border-l-2 border-indigo-200 dark:border-indigo-900">
                            {mrpData.tree?.components?.map((c: any) => (
                              <div key={c.bom_line_id} className="p-3 rounded-lg border border-border bg-white dark:bg-card space-y-2">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-xs text-foreground uppercase">{c.item_name}</span>
                                    <Badge
                                      variant="secondary"
                                      className={cn(
                                        "text-[9px] font-bold uppercase",
                                        c.category === 'semi_finished' ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"
                                      )}
                                    >
                                      Level {c.level} — {c.category?.replace('_', ' ')}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-mono font-semibold">
                                      Required: {formatQty(c.required_quantity)} {c.unit}
                                    </span>
                                    <Badge
                                      variant="outline"
                                      className={cn(
                                        "text-[8px] uppercase font-bold",
                                        c.status === 'shortage' ? "bg-red-50 text-red-700 border-red-300" : "bg-emerald-50 text-emerald-700 border-emerald-300"
                                      )}
                                    >
                                      {c.status}
                                    </Badge>
                                  </div>
                                </div>
                                <div className="text-[11px] text-muted-foreground flex gap-4">
                                  <span>Per Parent Unit: <strong className="text-foreground">{c.quantity_per_parent} {c.unit}</strong></span>
                                  <span>Stock Available: <strong className="text-foreground">{formatQty(c.available_quantity)} {c.unit}</strong></span>
                                  {c.shortage_quantity > 0 && (
                                    <span className="text-red-600 font-bold">Shortage: {formatQty(c.shortage_quantity)} {c.unit}</span>
                                  )}
                                </div>

                                {/* Sub-components if semi-finished */}
                                {c.sub_components && c.sub_components.length > 0 && (
                                  <div className="mt-2 pl-4 border-l-2 border-purple-300 dark:border-purple-800 space-y-2">
                                    <span className="text-[10px] font-bold uppercase text-purple-600 tracking-wider">
                                      Exploded Components for {c.item_name}:
                                    </span>
                                    {c.sub_components.map((sub: any) => (
                                      <div key={sub.bom_line_id} className="p-2 rounded bg-slate-50 dark:bg-slate-900 border border-border flex items-center justify-between text-xs">
                                        <div>
                                          <span className="font-medium text-foreground">{sub.item_name}</span>
                                          <span className="text-[10px] text-muted-foreground ml-2">({sub.quantity_per_parent} {sub.unit} / unit)</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <span className="font-mono text-xs font-semibold">{formatQty(sub.required_quantity)} {sub.unit}</span>
                                          <Badge
                                            variant="outline"
                                            className={cn(
                                              "text-[8px] uppercase font-bold",
                                              sub.status === 'shortage' ? "bg-red-50 text-red-700 border-red-300" : "bg-emerald-50 text-emerald-700 border-emerald-300"
                                            )}
                                          >
                                            {sub.status}
                                          </Badge>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {canViewMaterialRequests && (
                      <div className="rounded-xl border border-border bg-background p-4 space-y-3">
                        <div>
                          <h3 className="text-sm font-semibold">Inventory Request Progress</h3>
                          <p className="text-xs text-muted-foreground">
                            Raw-material requests are created in Inventory when this plan converts to a Production Order. Planning can continue while procurement is in progress.
                          </p>
                        </div>
                        {inventoryRequestsLoading ? (
                          <p className="text-xs text-muted-foreground">Loading request statuses...</p>
                        ) : planInventoryRequests.length === 0 ? (
                          <div className="space-y-2">
                            <p className="text-xs text-muted-foreground">
                              No Inventory Requests have been raised for this plan yet.
                            </p>
                            {planPurchaseRequisitions.map((req: any) => (
                              <div key={req.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 bg-slate-50 dark:bg-slate-900/50">
                                <div className="min-w-0">
                                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Purchase Requisition: {req.requisition_number}</span>
                                  <span className="ml-2 text-[10px] text-muted-foreground">
                                    {req.items?.length || 0} items requested
                                  </span>
                                </div>
                                <Badge variant="outline" className={cn(
                                  "font-semibold",
                                  req.status === 'approved' ? "bg-blue-50 text-blue-700 border-blue-300" :
                                  req.status === 'converted' ? "bg-indigo-50 text-indigo-700 border-indigo-300" :
                                  "bg-emerald-50 text-emerald-700 border-emerald-300"
                                )}>
                                  {req.status === 'approved' ? 'Approved (Pending PO)' : 
                                   req.status === 'converted' ? 'Ordered' :
                                   req.status === 'draft' ? 'Draft' : req.status}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {planInventoryRequests.map((request: any) => {
                              const progress = getInventoryRequestProgress(request);
                              return (
                                <div key={request.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
                                  <div className="min-w-0">
                                    <span className="text-xs font-semibold">{request.item_name}</span>
                                    <span className="ml-2 text-xs text-muted-foreground">
                                      {formatQty(request.quantity)} {request.item_unit}
                                    </span>
                                    <span className="ml-2 text-[10px] text-muted-foreground">
                                      Request #{request.id}
                                      {request.purchase_order ? ` · PO #${request.purchase_order}` : ''}
                                    </span>
                                  </div>
                                  <Badge variant="outline" className={cn("font-semibold", progress.className)}>
                                    {progress.label}
                                  </Badge>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="px-8 py-4 border-t border-border flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground italic">
                    {user?.role === 'sales'
                      ? "MRP identifies material shortages. Inventory/Store handles purchase requisitions."
                      : "Converting this plan creates Inventory Requests for raw-material shortages. The Purchase Requisition action below is a separate procurement record."}
                  </span>
                  {(createdRequisition || planPurchaseRequisitions.length > 0) && (
                    <div className="flex flex-wrap gap-2">
                      {(createdRequisition ? [createdRequisition] : planPurchaseRequisitions).map((req: any) => (
                        <Badge key={req.id} variant="outline" className={cn(
                          "font-mono text-xs",
                          req.status === 'approved' ? "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300" :
                          req.status === 'converted' ? "bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300" :
                          "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300"
                        )}>
                          Requisition: {req.requisition_number} ({req.status === 'approved' ? 'Approved - Pending PO' : req.status})
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  {(canModify || user?.role === 'store') && mrpData?.has_shortage && (
                    <Button
                      variant="default"
                      className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs h-9 px-4 gap-1.5 font-semibold shadow-sm"
                      disabled={creatingRequisition || (createdRequisition && createdRequisition.id) || planPurchaseRequisitions.length > 0}
                      onClick={handleGenerateRequisition}
                    >
                      {creatingRequisition ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Generating Requisition...
                        </>
                      ) : createdRequisition ? (
                        <>
                          <CheckCircle className="h-3.5 w-3.5" />
                          Requisition Created
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="h-3.5 w-3.5" />
                          Generate Purchase Requisition
                        </>
                      )}
                    </Button>
                  )}
                  {canModify && !['converted', 'cancelled'].includes(selectedPlanForMrp.status) && (
                    <Button
                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs h-9 px-4 font-semibold"
                      disabled={convertingPlanId === selectedPlanForMrp.id}
                      onClick={() => convertPlanMutation.mutate(selectedPlanForMrp.id)}
                      title="Turn this plan into a work order on the Shop Floor"
                    >
                      {convertingPlanId === selectedPlanForMrp.id ? "Creating…" : "Create Work Order"}
                    </Button>
                  )}
                  <Button variant="outline" className="rounded-xl text-xs h-9 px-5" onClick={() => setSelectedPlanForMrp(null)}>
                    Close
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
