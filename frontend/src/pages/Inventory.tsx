import { useState, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Plus,
  Package,
  AlertTriangle,
  CheckCircle,
  MoreHorizontal,
  Barcode,
  X,
  Loader2,
  Building2,
  Boxes,
  ArrowRightLeft,
  History,
  TrendingDown,
  Warehouse as WarehouseIcon,
  ShoppingCart,
  Truck,
  Layers,
  GitBranch,
  Trash2,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { UnitSelect } from "@/components/uom/UnitSelect";
import { DisplayUnitBar, fmtQty, useDisplayUnits } from "@/components/uom/useDisplayUnits";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  getItems, getWarehouses, getStock, createItem, createWarehouse,
  getSalesOrders, getRecipes, markOrderReadyForProduction, fulfillOrder,
  getAvailableInventory, getInventoryRequests, getProductionLines,
  transferStock, transferDeleteWarehouse, deleteWarehouse, procureRequest,
  getItemHistory, getBOMs, createBOM, addBOMLine, removeBOMLine, explodeBOM, updateItem,
} from "@/lib/api";
import api from "@/lib/api";
import { OperationsPanel } from "./Operations";

interface BOMLineItem {
  id: number;
  raw_material: number;
  raw_material_name: string;
  raw_material_unit: string;
  raw_material_category: string;
  quantity: number;
  unit: string;
  unit_of_measure?: number | null;
}

interface BOMItem {
  id: number;
  finished_good: number;
  finished_good_name: string;
  finished_good_category: "semi_finished" | "finished_good" | string;
  is_active: boolean;
  version: number;
  status: string;
  created_at: string;
  updated_at: string;
  lines: BOMLineItem[];
}

interface Item {
  id: number;
  name: string;
  unit: string;
  category: "raw_material" | "packaging" | "intermediate" | "semi_finished" | "finished_good";
  quickbooks_id?: string;
  quickbooks_last_synced_at?: string | null;
  quickbooks_item_type?: string;
  procurement_policy?: string;
  sku?: string;
  purchase_cost?: string | number;
  selling_price?: string | number;
  reorder_point?: number | null;
  default_warehouse?: number | null;
  safety_stock?: number;
  minimum_order_quantity?: number;
  lead_time_days?: number;
  awaiting_qc_quantity?: number;
  erp_classification?: string | null;
}

interface Warehouse {
  id: number;
  name: string;
  location: string;
  warehouse_type?: string;
  is_virtual?: boolean;
  items?: Array<{
    item_id: number;
    item_name: string;
    quantity: number;
    unit: string;
  }>;
}

interface Stock {
  id: number;
  item: number;
  warehouse: number;
  quantity: number;
}

const statusConfig = {
  ok: { label: "Operational", variant: "success" as const, icon: CheckCircle, color: "text-emerald-500", bg: "bg-emerald-500/10" },
  low: { label: "Low Level", variant: "warning" as const, icon: AlertTriangle, color: "text-amber-500", bg: "bg-amber-500/10" },
  critical: { label: "Depleted", variant: "destructive" as const, icon: TrendingDown, color: "text-rose-500", bg: "bg-rose-500/10" },
  overstocked: { label: "Surplus", variant: "info" as const, icon: Package, color: "text-blue-500", bg: "bg-blue-500/10" },
};

// Semi-Finished goods are stored as "intermediate"; "semi_finished" is a legacy
// alias for the same category. Treat both as semi-finished everywhere.
const isSemiFinishedCat = (cat?: string) => cat === "intermediate" || cat === "semi_finished";

// Item types in the order they are offered; "intermediate" is the stored value for Semi-Finished.
const ITEM_TYPES: { value: string; label: string }[] = [
  { value: "raw_material", label: "Raw Material" },
  { value: "packaging", label: "Packaging / Other Material" },
  { value: "intermediate", label: "Semi-Finished" },
  { value: "finished_good", label: "Finished Good" },
];
const itemTypeLabel = (cat?: string) =>
  ITEM_TYPES.find((t) => t.value === (isSemiFinishedCat(cat) ? "intermediate" : cat))?.label ?? String(cat ?? "").replace("_", " ");

export default function Inventory() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  // Inventory may view quantities in its own units (e.g. lb) while Procurement buys in kg.
  const displayUnits = useDisplayUnits("inventory");
  const canModifyInventory = user?.role === 'admin' || user?.role === 'store';
  const canAccessProduction = user?.role === 'admin' || user?.role === 'production';

  const [activeView, setActiveView] = useState<"items" | "warehouses" | "requests" | "fulfillment">("items");
  // BOM management now lives under Production (single source of truth across the
  // ERP). Redirect any legacy ?view=boms link there.
  useEffect(() => {
    if (searchParams.get("view") === "boms") {
      navigate("/production", { replace: true });
    }
  }, [searchParams, navigate]);
  // BOM management has moved to the Production → Bill of Materials tab.

  const [searchQuery, setSearchQuery] = useState("");
  // Physical form of the material, from its unit: weighed (solid), measured (liquid) or counted (number).
  const [formFilter, setFormFilter] = useState<"all" | "mass" | "volume" | "count">("all");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddWarehouseModal, setShowAddWarehouseModal] = useState(false);
  const [warehouseToDelete, setWarehouseToDelete] = useState<any>(null);
  const [showDeleteWarehouseModal, setShowDeleteWarehouseModal] = useState(false);
  const [deleteTransferDest, setDeleteTransferDest] = useState("");
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferData, setTransferData] = useState({ item: "", from: "", to: "", qty: 1 });
  const emptyItemForm = {
    name: "",
    category: "raw_material",
    unit: "Units",
    base_unit: null as number | null,
    sku: "",
    purchase_cost: "",
    selling_price: "",
    default_warehouse: "",
    costing_rule: "purchase_cost",
    reorder_point: "",
    safety_stock: "0",
    minimum_order_quantity: "0",
    lead_time_days: "0",
  };
  const [newItem, setNewItem] = useState(emptyItemForm);
  const [newWarehouse, setNewWarehouse] = useState({
    name: "", location: "", capacity: "", warehouse_type: "general", is_virtual: false,
  });
  const [procuringId, setProcuringId] = useState<number | null>(null);
  const [procuringAll, setProcuringAll] = useState(false);
  // Bulk selection on the requests table
  const [selectedRequestIds, setSelectedRequestIds] = useState<number[]>([]);
  const [historyItem, setHistoryItem] = useState<any | null>(null);

  // Queries
  const { data: items = [], isLoading: itemsLoading } = useQuery({
    queryKey: ['items'],
    queryFn: async () => (await getItems()).data
  });

  const { data: warehouses = [], isLoading: warehousesLoading } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => (await getWarehouses()).data
  });

  const { data: stock = [], isLoading: stockLoading } = useQuery({
    queryKey: ['stock'],
    queryFn: async () => (await getStock()).data
  });

  const { data: salesOrders = [] } = useQuery({
    queryKey: ['sales-orders'],
    queryFn: async () => (await getSalesOrders()).data
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['inventory-requests'],
    queryFn: async () => (await getInventoryRequests()).data
  });

  const { data: recipes = [] } = useQuery({
    queryKey: ['recipes'],
    queryFn: async () => (await getRecipes()).data,
    enabled: canAccessProduction,
  });

  const { data: availableInventory = [] } = useQuery({
    queryKey: ['available-inventory'],
    queryFn: async () => (await getAvailableInventory()).data
  });

  const { data: productionLines = [] } = useQuery({
    queryKey: ['production-lines'],
    queryFn: async () => (await getProductionLines()).data,
    enabled: canAccessProduction,
  });

  const { data: history, isLoading: movementsLoading } = useQuery({
    queryKey: ['item-history', historyItem?.id],
    queryFn: async () => (await getItemHistory(historyItem!.id)).data,
    enabled: !!historyItem,
  });
  const movements: any[] = history?.movements || [];


  // Mutations
  const addItemMutation = useMutation({
    mutationFn: createItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success("Item Added", { description: "New SKU is now registered in inventory" });
      setShowAddModal(false);
      setNewItem(emptyItemForm);
    },
    onError: () => {
      toast.error("Failed to add item", { description: "Please check the details and try again." });
    }
  });

  // Change what an existing item is (for example make an imported item Semi-Finished).
  const changeTypeMutation = useMutation({
    mutationFn: ({ id, category }: { id: number; category: string }) => updateItem(id, { category }),
    onSuccess: (_res, { category }) => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      queryClient.invalidateQueries({ queryKey: ['boms'] });
      toast.success("Item type updated", { description: `Now ${itemTypeLabel(category)}.` });
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.category ?? err?.response?.data?.detail;
      toast.error("Could not change the type", {
        description: Array.isArray(detail) ? detail.join(" ") : String(detail ?? "Please try again."),
      });
    },
  });

  const addWarehouseMutation = useMutation({
    mutationFn: createWarehouse,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success("Facility Created", { description: "New warehouse location is active" });
      setShowAddWarehouseModal(false);
      setNewWarehouse({ name: "", location: "", capacity: "", warehouse_type: "general", is_virtual: false });
    },
    onError: (err: any) => {
      const data = err?.response?.data;
      const detail =
        data?.detail ||
        (data && typeof data === "object" ? Object.values(data).flat().join(" ") : null) ||
        err?.message ||
        "Could not create facility.";
      console.error("Create warehouse failed:", err);
      toast.error("Failed to create facility", { description: String(detail) });
    },
  });

  const transferStockMutation = useMutation({
    mutationFn: (data: { item: number; from_warehouse: number; to_warehouse: number; quantity: number }) =>
      transferStock(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success("Transfer Successful", { description: "Stock moved between warehouses." });
      setShowTransferModal(false);
      setTransferData({ item: "", from: "", to: "", qty: 1 });
    },
    onError: (err: any) => {
      toast.error("Transfer Failed", { description: err?.response?.data?.error || "Could not transfer stock." });
    }
  });

  const deleteWarehouseMutation = useMutation({
    mutationFn: ({ id, destId }: { id: number; destId: number | null }) =>
      destId ? transferDeleteWarehouse(id, destId) : deleteWarehouse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success("Warehouse Decommissioned", { description: "All stock transferred and facility removed." });
      setShowDeleteWarehouseModal(false);
      setWarehouseToDelete(null);
      setDeleteTransferDest("");
    },
    onError: (err: any) => {
      toast.error("Decommission Failed", { description: err?.response?.data?.error || "Could not remove warehouse." });
    }
  });

  // Step 1 of the handoff: Inventory sends the order to Production.
  const markReadyMutation = useMutation({
    mutationFn: (orderId: number) => markOrderReadyForProduction(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['production-requests'] });
      toast.success("Sent for Production", { description: "Materials allocated and production notified" });
    },
    onError: (err: any) => {
      const data = err?.response?.data;
      // The backend returns per-ingredient shortfalls in `details` — show them
      // instead of a bare "400", which tells the user nothing actionable.
      const details = Array.isArray(data?.details) ? data.details.join(' • ') : null;
      toast.error(data?.error || "Could not send for production", {
        description: details || data?.detail || "Check raw material availability.",
      });
    },
  });

  // Step 2: once produced, Inventory releases the order to shipment.
  const sendToShipmentMutation = useMutation({
    mutationFn: (orderId: number) => fulfillOrder(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success("Sent to Shipment", { description: "Finished goods deducted and order released." });
    },
    onError: (err: any) => {
      const data = err?.response?.data;
      const details = Array.isArray(data?.details) ? data.details.join(' • ') : null;
      toast.error(data?.error || "Could not send to shipment", {
        description: details || data?.detail || "Check finished-goods stock.",
      });
    },
  });

  const procureRequestMutation = useMutation({
    mutationFn: (requestId: number) => procureRequest(requestId),
    onMutate: (requestId) => { setProcuringId(requestId); },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['inventory-requests'] });
      const d = res.data;
      toast.success("Procurement Initiated", {
        description: `PO #${d.po_id} created via ${d.vendor} for ${d.ordered_quantity} units.`
      });
    },
    onError: (err: any) => {
      toast.error("Procurement Failed", { description: err?.response?.data?.error || "Could not initiate procurement." });
    },
    onSettled: () => { setProcuringId(null); },
  });


  // Once a request has been sent to procurement it is tracked on the
  // Procurement page, so it drops off this queue. Only work still owned by
  // Inventory stays visible.
  const openRequests = useMemo(
    () => requests.filter((r: any) => r.status === 'pending'),
    [requests]
  );

  // Every pending raw-material request is eligible for one-click procurement —
  // same rule the per-row "Procure" button uses.
  const procurableRequests = useMemo(
    () => openRequests.filter((r: any) => r.item_category === 'raw_material'),
    [openRequests]
  );

  const selectedRequests = useMemo(
    () => procurableRequests.filter((r: any) => selectedRequestIds.includes(r.id)),
    [procurableRequests, selectedRequestIds]
  );
  const allRequestsChecked =
    procurableRequests.length > 0 &&
    procurableRequests.every((r: any) => selectedRequestIds.includes(r.id));

  const toggleRequestSelected = (id: number) =>
    setSelectedRequestIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const toggleSelectAllRequests = () =>
    setSelectedRequestIds(allRequestsChecked ? [] : procurableRequests.map((r: any) => r.id));

  // Bulk procure: one PO per request, sequentially so vendor selection and
  // budget checks on the server see each other's effects.
  const handleProcureAll = async (targets: any[] = procurableRequests) => {
    if (targets.length === 0) return;
    setProcuringAll(true);
    let succeeded = 0;
    const failures: string[] = [];
    for (const request of targets) {
      try {
        await procureRequest(request.id);
        succeeded += 1;
      } catch (err: any) {
        const msg = err?.response?.data?.error || err?.response?.data?.detail || "Procurement failed";
        failures.push(`${request.item_name}: ${msg}`);
      }
    }
    queryClient.invalidateQueries({ queryKey: ['inventory-requests'] });
    setSelectedRequestIds([]);
    setProcuringAll(false);

    if (succeeded > 0) {
      toast.success("Procurement Initiated", {
        description: `${succeeded} purchase order${succeeded === 1 ? '' : 's'} created. Track them on the Procurement page.`,
      });
    }
    if (failures.length > 0) {
      toast.error(`${failures.length} request${failures.length === 1 ? '' : 's'} could not be procured`, {
        description: failures.slice(0, 3).join(' • '),
      });
    }
  };

  // Derived Data
  const inventoryData = useMemo(() => {
    return items.map((item: Item) => {
      const itemStock = stock.filter((s: Stock) => s.item === item.id);
      const totalQuantity = itemStock.reduce((acc: number, curr: Stock) => acc + (curr.quantity || 0), 0);

      // Prefer the item's own reorder point; fall back to flat thresholds for
      // items that don't have one (finished goods, or materials in no recipe).
      let status: "ok" | "low" | "critical" | "overstocked" = "ok";
      const reorder = item.reorder_point;
      if (totalQuantity === 0) status = "critical";
      else if (reorder != null && reorder > 0) {
        if (totalQuantity < reorder) status = "low";
        else if (totalQuantity > reorder * 50) status = "overstocked";
      } else if (totalQuantity < 100) status = "low";
      else if (totalQuantity > 100000) status = "overstocked";

      return {
        ...item,
        totalQuantity,
        warehouses: itemStock.map((s: Stock) => {
          const w = warehouses.find((wh: Warehouse) => wh.id === s.warehouse);
          return { ...s, warehouseName: w?.name || 'Unknown' };
        }),
        status
      };
    });
  }, [items, stock, warehouses]);

  const formOf = (item: any) => displayUnits.units.find((u) => u.id === item.base_unit)?.dimension || "unset";
  const filteredItems = inventoryData.filter((item: any) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    if (formFilter !== "all" && formOf(item) !== formFilter) return false;
    // "Semi-Finished" is stored as "intermediate"; also match any legacy
    // "semi_finished" rows so the merged category shows everything.
    const matchesCategory =
      selectedCategory === "All" ||
      item.category === selectedCategory ||
      (selectedCategory === "intermediate" && item.category === "semi_finished");
    const matchesStatus = filterStatus === "all" || item.status === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const stats = {
    total: items.length,
    lowStock: inventoryData.filter((i: any) => i.status === "low").length,
    critical: inventoryData.filter((i: any) => i.status === "critical").length,
    totalStock: stock.reduce((acc: number, curr: Stock) => acc + (curr.quantity || 0), 0),
  };

  // Warehouse stock check for delete modal
  const warehouseHasStock = warehouseToDelete
    ? stock.some((s: Stock) => s.warehouse === warehouseToDelete.id && s.quantity > 0)
    : false;

  return (
    <MainLayout 
      title="Inventory Central" 
      subtitle="Stock management, warehouse allocation, and fulfillment neural link"
      isLoading={itemsLoading || warehousesLoading || stockLoading}
    >
      <div className="space-y-8 pb-20">

        {/* Stats */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Stock Items", value: stats.total, icon: Boxes, trend: "+12%", trendUp: true },
            { label: "Active Facilities", value: warehouses.length, icon: WarehouseIcon, sub: "Across 3 regions" },
            { label: "Critical Stock", value: stats.critical, icon: AlertTriangle, color: "text-rose-500", bg: "bg-rose-500/10" },
            { label: "Global Inventory", value: stats.totalStock.toLocaleString(), icon: TrendingDown, sub: "Units on hand" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="relative overflow-hidden group hover:border-blue-500/50 transition-colors">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{stat.label}</p>
                      <h3 className="kpi-value text-slate-900 dark:text-white">{stat.value}</h3>
                      {stat.trend && (
                        <p className={cn("text-[10px] font-bold", stat.trendUp ? "text-emerald-500" : "text-rose-500")}>
                          {stat.trend} <span className="text-slate-400">vs last month</span>
                        </p>
                      )}
                      {stat.sub && (
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{stat.sub}</p>
                      )}
                    </div>
                    <div className={cn(
                      "rounded-xl p-4 transition-transform group-hover:scale-110 duration-300",
                      stat.bg || "bg-blue-600/10",
                      stat.color || "text-blue-600"
                    )}>
                      <stat.icon className="h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Control Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
              <Input
                placeholder="Search SKU or Name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12 w-80 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500/20 transition-all font-medium text-xs"
              />
            </div>

            <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl gap-1">
              {[
                { id: "items", label: "Inventory", icon: Package },
                { id: "warehouses", label: "Facilities", icon: Building2 },
                { id: "requests", label: "Requests", icon: History },
                ...(canModifyInventory ? [{ id: "fulfillment", label: "Fulfillment", icon: ShoppingCart }] : []),
              ].map((tab) => (
                <Button
                  key={tab.id}
                  variant={activeView === tab.id ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setActiveView(tab.id as any)}
                  className={cn(
                    "rounded-lg px-4 h-9 text-[11px] font-bold uppercase tracking-wider transition-all",
                    activeView === tab.id
                      ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm"
                      : "text-slate-500 dark:text-slate-400"
                  )}
                >
                  <tab.icon className="h-3.5 w-3.5 mr-2" />
                  {tab.label}
                </Button>
              ))}
            </div>
          </div>

          {canModifyInventory && (
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="h-12 px-6 rounded-xl border-blue-100 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 font-bold text-xs uppercase tracking-widest hover:bg-blue-50 dark:hover:bg-blue-900/20"
                onClick={() => setShowAddWarehouseModal(true)}
              >
                <Building2 className="mr-2 h-4 w-4" /> New Facility
              </Button>
              <Button
                className="h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm font-bold text-xs uppercase tracking-widest"
                onClick={() => setShowAddModal(true)}
              >
                <Plus className="mr-2 h-4 w-4" /> Add Item
              </Button>
            </div>
          )}
        </div>

        {/* Filter Bar — Items only */}
        {activeView === "items" && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              {["All", "raw_material", "intermediate", "finished_good"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                    selectedCategory === cat
                      ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                  )}
                >
                  {cat === "All" ? "All Types" : cat === "raw_material" ? "Raw Material" : cat === "intermediate" ? "Semi-Finished" : "Finished Good"}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              {[
                { value: "all", label: "All Status" },
                { value: "ok", label: "Operational" },
                { value: "low", label: "Low Level" },
                { value: "critical", label: "Depleted" },
                { value: "overstocked", label: "Surplus" },
              ].map((s) => (
                <button
                  key={s.value}
                  onClick={() => setFilterStatus(s.value)}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                    filterStatus === s.value
                      ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {(selectedCategory !== "All" || filterStatus !== "all") && (
              <button
                onClick={() => { setSelectedCategory("All"); setFilterStatus("all"); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-rose-500 transition-colors"
              >
                <X className="h-3 w-3" /> Clear Filters
              </button>
            )}

            <span className="ml-auto text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {filteredItems.length} of {inventoryData.length} items
            </span>
          </div>
        )}

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {activeView === "items" && (
            <motion.div
              key="items-grid"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="grid gap-4"
            >
              {(() => {
                const held = items.filter((i: any) => i.awaiting_qc_quantity > 0);
                if (held.length === 0) return null;
                return (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                    <p className="font-semibold">{held.length} item{held.length === 1 ? "" : "s"} received but waiting for incoming QC</p>
                    <p className="mt-0.5 text-xs">
                      {held.slice(0, 5).map((i: any) => `${i.name} ${Number(i.awaiting_qc_quantity).toLocaleString()} ${i.unit}`).join(" · ")}
                      {held.length > 5 ? ` · +${held.length - 5} more` : ""}. These are added to stock when Quality approves the incoming inspection.
                    </p>
                    <Button size="sm" variant="outline" className="mt-2 h-7 text-xs" onClick={() => navigate("/quality")}>Go to Quality</Button>
                  </div>
                );
              })()}
              <div className="flex flex-wrap items-center gap-2">
                {([["all", "All materials"], ["mass", "Solid (weight)"], ["volume", "Liquid (volume)"], ["count", "Number (count)"]] as const).map(([value, label]) => (
                  <Button key={value} size="sm" variant={formFilter === value ? "default" : "outline"} className="h-8 rounded-full px-3 text-xs"
                    onClick={() => setFormFilter(value)}>
                    {label}
                    <span className="ml-1.5 opacity-70">{value === "all" ? inventoryData.length : inventoryData.filter((i: any) => formOf(i) === value).length}</span>
                  </Button>
                ))}
              </div>
              <DisplayUnitBar units={displayUnits.units} prefs={displayUnits.prefs} setPref={displayUnits.setPref} />
              <Card variant="glass" className="overflow-hidden border-none shadow-none">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-blue-50 dark:border-blue-900/20 bg-slate-50/50 dark:bg-slate-900/50">
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Resource Name</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Classification</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">QuickBooks</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Stock Balance</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Facility Allocation</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Logistics State</th>
                          {canModifyInventory && (
                            <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Actions</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {filteredItems.map((item: any, idx: number) => {
                          const status = statusConfig[item.status as keyof typeof statusConfig];
                          const StatusIcon = status.icon;

                          return (
                            <motion.tr
                              key={item.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.05 }}
                              className="group hover:bg-blue-50/30 dark:hover:bg-blue-900/10 transition-colors"
                            >
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-4">
                                  <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                                    <Barcode className="h-5 w-5" />
                                  </div>
                                  <div className="flex flex-col">
                                    <button type="button" onClick={() => setHistoryItem(item)} title="Show incoming and outgoing history"
                                      className="text-left text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 hover:underline transition-colors">{item.name}</button>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">SKU: {item.sku || item.id.toString().padStart(6, '0')}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                <Badge variant="glass" className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-none font-bold text-[9px] uppercase tracking-wider">
                                  {itemTypeLabel(item.category)}
                                </Badge>
                                <select
                                  aria-label={`Change type of ${item.name}`}
                                  title="Change what this item is"
                                  value={isSemiFinishedCat(item.category) ? "intermediate" : item.category}
                                  disabled={changeTypeMutation.isPending}
                                  onChange={(e) => changeTypeMutation.mutate({ id: item.id, category: e.target.value })}
                                  className="mt-1 block h-6 max-w-[11rem] rounded border border-border bg-background px-1 text-[10px] font-semibold uppercase text-slate-500"
                                >
                                  {ITEM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </select>
                                <div className="mt-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                  {item.procurement_policy}
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                <div className="space-y-1.5">
                                  <Badge
                                    variant="glass"
                                    className={cn(
                                      "border-none font-bold text-[9px] uppercase tracking-wider",
                                      item.quickbooks_id
                                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                                        : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                    )}
                                  >
                                    {item.quickbooks_id ? `QBO #${item.quickbooks_id}` : "Sync Pending"}
                                  </Badge>
                                  <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                    {item.quickbooks_item_type || "QuickBooks Item"}
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                <div className="w-48 space-y-2">
                                  <div className="flex justify-between items-end">
                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{fmtQty(displayUnits.show(item, item.totalQuantity).qty)}</span>
                                    {item.base_unit ? (
                                      <UnitSelect value={displayUnits.prefs[`item:${item.id}`] ?? displayUnits.prefs[formOf(item)] ?? item.base_unit}
                                        dimension={formOf(item) as "mass" | "volume" | "count"} ariaLabel={`Show ${item.name} in`}
                                        className="h-6 rounded border border-border bg-background px-1 text-[10px] font-semibold uppercase text-slate-500"
                                        onChange={(u) => displayUnits.setPref(`item:${item.id}`, u.id === item.base_unit && displayUnits.prefs[formOf(item)] == null ? null : u.id)} />
                                    ) : (
                                      <span className="text-[9px] font-bold text-slate-400 uppercase" title="No unit set yet">{item.unit}</span>
                                    )}
                                  </div>
                                  <Progress value={Math.min(100, (item.totalQuantity / 100000) * 100)} className="h-1.5 bg-slate-100 dark:bg-slate-800" />
                                  {item.awaiting_qc_quantity > 0 && (
                                    <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300"
                                      title="Received from the vendor but held at incoming QC. It is added to stock when Quality approves the inspection.">
                                      +{fmtQty(displayUnits.show(item, Number(item.awaiting_qc_quantity)).qty)} {displayUnits.show(item, 0).code || item.unit} awaiting incoming QC
                                    </p>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                {item.warehouses.length === 0 ? (
                                  <span className="text-[10px] text-slate-400 italic">No stock</span>
                                ) : (
                                  <div className="space-y-1.5 max-w-[200px]">
                                    {item.warehouses.map((wh: any) => (
                                      <div key={wh.id} className="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg bg-blue-50/50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30">
                                        <span className="text-[9px] font-bold text-blue-600 dark:text-blue-400 uppercase leading-tight">{wh.warehouseName}</span>
                                        <span className="text-[9px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">{fmtQty(displayUnits.show(item, wh.quantity).qty)} <span className="text-slate-400">{displayUnits.show(item, 0).code || item.unit}</span></span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="px-6 py-5">
                                <div className={cn("inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider", status.bg, status.color)}>
                                  <StatusIcon className="mr-1.5 h-3 w-3" />
                                  {status.label}
                                </div>
                              </td>
                              {canModifyInventory && (
                                <td className="px-6 py-5 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                                      title="Transfer Stock"
                                      onClick={() => {
                                        setTransferData({ ...transferData, item: item.id.toString(), from: item.warehouses[0]?.warehouse?.toString() || "", to: "", qty: 1 });
                                        setShowTransferModal(true);
                                      }}
                                    >
                                      <ArrowRightLeft className="h-4 w-4" />
                                    </Button>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400"><MoreHorizontal className="h-4 w-4" /></Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="industrial-card">
                                        <DropdownMenuItem className="text-xs font-bold uppercase" onClick={() => { setTransferData({ ...transferData, item: item.id.toString(), from: item.warehouses[0]?.warehouse?.toString() || "", to: "", qty: 1 }); setShowTransferModal(true); }}>
                                          <Boxes className="mr-2 h-3.5 w-3.5" /> Transfer Stock
                                        </DropdownMenuItem>
                                        <DropdownMenuItem className="text-xs font-bold uppercase" onClick={() => setHistoryItem(item)}>
                                          <History className="mr-2 h-3.5 w-3.5" /> History
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </td>
                              )}
                            </motion.tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeView === "warehouses" && (
            <motion.div
              key="facilities-grid"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
            >
              {warehouses.map((wh: any) => (
                <Card key={wh.id} variant="glass" className="group overflow-hidden hover:border-blue-500/30 transition-all duration-300">
                  <CardHeader className="p-6 bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <CardTitle className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white uppercase">{wh.name}</CardTitle>
                        <CardDescription className="text-[10px] font-bold text-blue-600/60 uppercase tracking-widest">{wh.location}</CardDescription>
                      </div>
                      <div className="h-10 w-10 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-blue-50 dark:border-blue-900/30 flex items-center justify-center text-blue-600">
                        <Building2 className="h-5 w-5" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-widest">Inventory Load</span>
                        <Badge variant="glass" className="bg-emerald-500/10 text-emerald-500 text-[9px] font-bold uppercase">Optimal</Badge>
                      </div>

                      <div className="space-y-2">
                        {wh.items && wh.items.length > 0 ? (
                          wh.items.map((entry: any) => (
                            <div key={entry.item} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 group-hover:border-blue-500/20 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{entry.item_name}</span>
                              </div>
                              <span className="text-xs font-semibold text-slate-900 dark:text-white">{entry.quantity.toLocaleString()} <span className="text-[9px] text-slate-400">{entry.unit}</span></span>
                            </div>
                          ))
                        ) : (
                          <div className="py-8 text-center border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-xl">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No assets stored</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-900/50 border-t border-blue-50 dark:border-blue-900/10 flex gap-2">
                    <Button variant="ghost" className="flex-1 h-9 text-xs font-medium text-muted-foreground text-slate-500 dark:text-slate-400 hover:text-blue-600">
                      View Details
                    </Button>
                    {canModifyInventory && (
                      <Button
                        variant="ghost"
                        className="flex-1 h-9 text-xs font-medium text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                        onClick={() => { setWarehouseToDelete(wh); setDeleteTransferDest(""); setShowDeleteWarehouseModal(true); }}
                      >
                        Decommission
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </motion.div>
          )}


          {activeView === "requests" && (
            <motion.div
              key="requests-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              {canModifyInventory && procurableRequests.length > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-100 dark:border-blue-900/20 bg-blue-50/40 dark:bg-blue-900/10 px-4 py-3">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {selectedRequests.length > 0 ? (
                      <>
                        {selectedRequests.length} request{selectedRequests.length === 1 ? '' : 's'} selected
                        <button
                          onClick={() => setSelectedRequestIds([])}
                          className="ml-2 text-slate-400 hover:text-blue-600 underline"
                        >
                          Clear
                        </button>
                      </>
                    ) : (
                      <>{procurableRequests.length} raw-material request{procurableRequests.length === 1 ? '' : 's'} awaiting procurement</>
                    )}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-lg text-xs border-blue-200 text-blue-600 hover:bg-blue-50"
                    disabled={procuringAll}
                    onClick={() => handleProcureAll(selectedRequests.length > 0 ? selectedRequests : procurableRequests)}
                  >
                    {procuringAll ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Truck className="h-3 w-3 mr-1" />}
                    {procuringAll
                      ? "Procuring..."
                      : selectedRequests.length > 0
                        ? `Procure Selected (${selectedRequests.length})`
                        : `Procure All (${procurableRequests.length})`}
                  </Button>
                </div>
              )}

              <Card variant="glass" className="overflow-hidden border-none shadow-none">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          {canModifyInventory && (
                            <th className="px-6 py-4 w-10">
                              <input
                                type="checkbox"
                                aria-label="Select all procurable requests"
                                className="h-3.5 w-3.5 cursor-pointer accent-blue-600 align-middle disabled:cursor-not-allowed disabled:opacity-40"
                                disabled={procurableRequests.length === 0 || procuringAll}
                                checked={allRequestsChecked}
                                onChange={toggleSelectAllRequests}
                              />
                            </th>
                          )}
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Request Details</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Requested For</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Quantity</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Status</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {openRequests.length === 0 && (
                          <tr>
                            <td colSpan={canModifyInventory ? 6 : 5} className="px-6 py-12 text-center">
                              <CheckCircle className="h-8 w-8 mx-auto text-emerald-500/30 mb-2" />
                              <p className="text-sm text-muted-foreground">No open material requests</p>
                              <p className="text-xs text-slate-400 mt-1">
                                Procured requests move to the Procurement page.
                              </p>
                            </td>
                          </tr>
                        )}
                        {openRequests.map((request: any) => (
                          <motion.tr key={request.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors group">
                            {canModifyInventory && (
                              <td className="px-6 py-5">
                                <input
                                  type="checkbox"
                                  aria-label={`Select request #${request.id}`}
                                  className="h-3.5 w-3.5 cursor-pointer accent-blue-600 align-middle disabled:cursor-not-allowed disabled:opacity-40"
                                  disabled={request.item_category !== 'raw_material' || procuringAll}
                                  checked={selectedRequestIds.includes(request.id)}
                                  onChange={() => toggleRequestSelected(request.id)}
                                />
                              </td>
                            )}
                            <td className="px-6 py-5">
                              <div className="flex flex-col">
                                <span className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{request.item_name}</span>
                                <span className="text-[9px] font-bold text-blue-600/60 uppercase tracking-widest">REQ-ID: #{request.id}</span>
                              </div>
                            </td>
                            <td className="px-6 py-5">
                              <div className="flex flex-col gap-0.5">
                                {/* What this material is for. A customer order is
                                    the strongest reason, so it leads; make-to-stock
                                    batches name the product instead. */}
                                {request.sales_order_id ? (
                                  <>
                                    <span className="text-xs font-bold text-blue-700 dark:text-blue-400 uppercase">
                                      Sales Order #{request.sales_order_id}
                                    </span>
                                    {request.customer_name && (
                                      <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                        {request.customer_name}
                                      </span>
                                    )}
                                  </>
                                ) : request.product_name ? (
                                  <>
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                                      {request.product_name}
                                    </span>
                                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                      Make to stock
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                                    {request.production_order ? `Production Order #${request.production_order}` : "Manual request"}
                                  </span>
                                )}
                                <span className="text-[9px] font-bold text-slate-400 uppercase">
                                  {request.production_order && <>PROD #{request.production_order} · </>}
                                  {request.warehouse_name || 'Global Stock'}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-5">
                              <div className="flex items-end gap-2">
                                <span className="text-base font-semibold text-slate-900 dark:text-white">{request.quantity.toLocaleString()}</span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase pb-1">Units</span>
                              </div>
                            </td>
                            <td className="px-6 py-5">
                              <div className={cn(
                                "inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                                request.status === 'supplied' ? "bg-emerald-500/10 text-emerald-500" :
                                request.status === 'procuring' ? "bg-blue-500/10 text-blue-500" :
                                request.status === 'cancelled' ? "bg-slate-500/10 text-slate-500" :
                                "bg-amber-500/10 text-amber-500"
                              )}>
                                <div className={cn(
                                  "h-1.5 w-1.5 rounded-full mr-2",
                                  request.status === 'supplied' ? "bg-emerald-500" :
                                  request.status === 'procuring' ? "bg-blue-500" :
                                  request.status === 'cancelled' ? "bg-slate-500" :
                                  "bg-amber-500"
                                )} />
                                {request.status === 'supplied' ? 'Fulfilled' : request.status}
                              </div>
                            </td>
                            <td className="px-6 py-5 text-right">
                              {canModifyInventory ? (
                                request.item_category === 'raw_material' ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 rounded-lg text-xs border-blue-200 text-blue-600 hover:bg-blue-50"
                                    disabled={procuringId === request.id || procuringAll}
                                    onClick={() => procureRequestMutation.mutate(request.id)}
                                  >
                                    {procuringId === request.id ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Truck className="h-3 w-3 mr-1" />}
                                    {procuringId === request.id ? "Procuring..." : "Procure"}
                                  </Button>
                                ) : (
                                  <span className="text-[10px] text-slate-400 uppercase font-bold">Not procurable</span>
                                )
                              ) : (
                                <span className="text-[10px] text-slate-400 uppercase font-bold">View only</span>
                              )}
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
              {requests.length === 0 && (
                <div className="py-32 text-center border-2 border-dashed border-blue-50 dark:border-blue-900/20 rounded-3xl">
                  <History className="h-12 w-12 mx-auto mb-6 text-blue-100 dark:text-blue-900/30" />
                  <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-300 dark:text-slate-700">No active material requests</p>
                </div>
              )}
            </motion.div>
          )}

          {activeView === "fulfillment" && canModifyInventory && (
            <motion.div
              key="fulfillment-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {salesOrders.filter((o: any) => o.status === 'pending').map((order: any) => {
                const stockChecks = (order.items || []).map((oi: any) => {
                  const invItem = availableInventory.find((i: any) => i.id === oi.item);
                  const available = invItem?.available_for_sales || 0;
                  return { name: oi.item_name, available, needed: oi.quantity, ok: available >= oi.quantity };
                });
                const allStockAvailable = stockChecks.length > 0 && stockChecks.every((s: any) => s.ok);

                return (
                  <Card key={order.id} variant="glass" className={cn(
                    "group relative border-l-4 overflow-hidden transition-all duration-300",
                    allStockAvailable ? "border-l-emerald-500" : "border-l-amber-500"
                  )}>
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white uppercase">ORDER SO-{order.id.toString().padStart(4, '0')}</CardTitle>
                          <CardDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{order.customer_name}</CardDescription>
                        </div>
                        <div className={cn(
                          "px-2 py-1 rounded text-[9px] font-semibold uppercase tracking-tighter shadow-sm",
                          allStockAvailable ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"
                        )}>
                          {allStockAvailable ? "Ready" : "In Prep"}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="space-y-3">
                        <h4 className="text-xs font-medium text-muted-foreground text-blue-600/60">Fulfillment Target</h4>
                        {(order.items || []).map((item: any) => (
                          <div key={item.id} className="flex justify-between items-center p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{item.item_name}</span>
                            <span className="text-xs font-semibold text-slate-900 dark:text-white">{item.quantity}u</span>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-3 pt-4 border-t border-blue-50 dark:border-blue-900/10">
                        <h4 className="text-xs font-medium text-muted-foreground text-slate-400">Inventory Clearance</h4>
                        <div className="space-y-2">
                          {stockChecks.map((s: any, idx: number) => (
                            <div key={idx} className="flex justify-between items-center">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">{s.name}</span>
                              <div className="flex items-center gap-2">
                                <span className={cn("text-[10px] font-semibold", s.ok ? "text-emerald-500" : "text-rose-500")}>
                                  {s.available}/{s.needed}
                                </span>
                                {s.ok ? <CheckCircle className="h-3 w-3 text-emerald-500" /> : <AlertTriangle className="h-3 w-3 text-rose-500" />}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-900/50">
                      {/* Inventory drives the handoff in two steps:
                          not_sent → Send for Production, produced → Send to Shipment. */}
                      {order.production_status === 'in_production' ? (
                        <Button className="w-full h-11 rounded-xl font-semibold text-[10px] uppercase tracking-[0.2em] bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default" disabled>
                          <Loader2 className="h-4 w-4 mr-2" /> In Production
                        </Button>
                      ) : order.production_status === 'shipped' ? (
                        <Button className="w-full h-11 rounded-xl font-semibold text-[10px] uppercase tracking-[0.2em] bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default" disabled>
                          <CheckCircle className="h-4 w-4 mr-2" /> Shipped
                        </Button>
                      ) : order.production_status === 'cancelled' ? (
                        <Button className="w-full h-11 rounded-xl font-semibold text-[10px] uppercase tracking-[0.2em] bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default" disabled>
                          <AlertTriangle className="h-4 w-4 mr-2" /> Cancelled
                        </Button>
                      ) : order.production_status === 'produced' ? (
                        <Button
                          className={cn(
                            "w-full h-11 rounded-xl font-semibold text-[10px] uppercase tracking-[0.2em] transition-all",
                            "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200"
                          )}
                          disabled={sendToShipmentMutation.isPending}
                          onClick={() => sendToShipmentMutation.mutate(order.id)}
                        >
                          {sendToShipmentMutation.isPending ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Truck className="h-4 w-4 mr-2" />}
                          Send to Shipment
                        </Button>
                      ) : (
                        <div className="w-full space-y-2">
                          {!allStockAvailable && (
                            <div className="text-[10px] font-semibold uppercase tracking-[0.15em] text-rose-500 text-center">
                              Raw material shortfall — production may be rejected
                            </div>
                          )}
                          <Button
                            className="w-full h-11 rounded-xl font-semibold text-[10px] uppercase tracking-[0.2em] bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={() => markReadyMutation.mutate(order.id, { onSuccess: () => navigate(`/production?tab=requests&orderId=${order.id}`) })}
                            disabled={markReadyMutation.isPending}
                          >
                            {markReadyMutation.isPending ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Package className="h-4 w-4 mr-2" />}
                            Send for Production
                          </Button>
                        </div>
                      )}
                    </CardFooter>
                  </Card>
                );
              })}
              {salesOrders.filter((o: any) => o.status === 'pending').length === 0 && (
                <div className="col-span-full py-32 text-center border-2 border-dashed border-blue-50 dark:border-blue-900/20 rounded-3xl">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-6 text-blue-100 dark:text-blue-900/30" />
                  <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-300 dark:text-slate-700">No active fulfillment cycles</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Operations: batch planning, transfers, cycle counts ──
            These act directly on stock, so they live alongside it rather than
            behind a separate nav item. */}
        <div className="pt-4 border-t border-blue-50 dark:border-blue-900/10">
          <div className="mb-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white uppercase">Operations</h2>
            <p className="text-[10px] font-bold text-blue-600/60 uppercase tracking-widest mt-1">
              Batch planning · Stock transfers · Cycle counts
            </p>
          </div>
          <OperationsPanel embedded />
        </div>
      </div>

      {/* ── Modals ── */}
      <AnimatePresence>

        {/* Add Item */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl">
              <Card variant="glass" className="p-6 sm:p-8 border-blue-500/20 shadow-2xl bg-white dark:bg-card">
                <div className="flex justify-between items-center mb-6">
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Resource Registration</h3>
                    <p className="text-[10px] font-bold text-blue-600/60 uppercase tracking-widest">Entry of new SKU into system</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setShowAddModal(false)} className="rounded-full h-8 w-8 text-slate-400"><X className="h-4 w-4" /></Button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground text-slate-500">Resource Name</Label>
                    <Input
                      className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold"
                      placeholder="e.g. Aluminum Cans 500ml"
                      value={newItem.name}
                      onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Category</Label>
                      <Select value={newItem.category} onValueChange={(v) => setNewItem({ ...newItem, category: v })}>
                        <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                          <SelectItem value="raw_material" className="text-xs font-bold uppercase text-foreground hover:bg-muted focus:bg-muted">Raw Material</SelectItem>
                          <SelectItem value="packaging" className="text-xs font-bold uppercase text-foreground hover:bg-muted focus:bg-muted">Packaging / Other Material</SelectItem>
                          <SelectItem value="intermediate" className="text-xs font-bold uppercase text-foreground hover:bg-muted focus:bg-muted">Semi-Finished</SelectItem>
                          <SelectItem value="finished_good" className="text-xs font-bold uppercase text-foreground hover:bg-muted focus:bg-muted">Finished Good</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Unit of Measure</Label>
                      <UnitSelect
                        value={newItem.base_unit}
                        className="h-12 w-full rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 font-bold"
                        onChange={(u) => setNewItem({ ...newItem, base_unit: u.id, unit: u.code })}
                      />
                      <p className="text-[11px] text-muted-foreground">Stock is held in this unit. Procurement, Production and Inventory can each work in any unit of the same kind (weight, liquid or count) and the numbers convert.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">SKU</Label>
                      <Input
                        className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold"
                        placeholder="e.g. RM-CAN-500"
                        value={newItem.sku}
                        onChange={(e) => setNewItem({ ...newItem, sku: e.target.value })}
                      />
                    </div>
                    {newItem.category !== "intermediate" && newItem.category !== "semi_finished" && <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">
                        {newItem.category === "finished_good" ? "Selling Price" : "Purchase Cost"}
                      </Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold"
                        placeholder="0.00"
                        value={newItem.category === "finished_good" ? newItem.selling_price : newItem.purchase_cost}
                        onChange={(e) =>
                          setNewItem({
                            ...newItem,
                            [newItem.category === "finished_good" ? "selling_price" : "purchase_cost"]: e.target.value,
                          })
                        }
                      />
                    </div>}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Default Warehouse</Label>
                      <Select value={newItem.default_warehouse || "none"} onValueChange={(v) => setNewItem({ ...newItem, default_warehouse: v === "none" ? "" : v })}>
                        <SelectTrigger><SelectValue placeholder="No default" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No default warehouse</SelectItem>
                          {warehouses.map((warehouse: Warehouse) => <SelectItem key={warehouse.id} value={String(warehouse.id)}>{warehouse.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Costing Rule</Label>
                      <Select value={newItem.costing_rule} onValueChange={(v) => setNewItem({ ...newItem, costing_rule: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="purchase_cost">Item purchase cost</SelectItem>
                          <SelectItem value="latest_po">Latest purchase price</SelectItem>
                          <SelectItem value="weighted_average">Weighted average</SelectItem>
                          <SelectItem value="standard">Standard cost</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Reorder Point</Label>
                      <Input type="number" min="0" step="0.01" value={newItem.reorder_point} onChange={(e) => setNewItem({ ...newItem, reorder_point: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Safety Stock</Label>
                      <Input type="number" min="0" step="0.01" value={newItem.safety_stock} onChange={(e) => setNewItem({ ...newItem, safety_stock: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Minimum Order Qty (purchase UOM)</Label>
                      <Input type="number" min="0" step="0.01" value={newItem.minimum_order_quantity} onChange={(e) => setNewItem({ ...newItem, minimum_order_quantity: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground text-slate-500">Lead Time (days)</Label>
                      <Input type="number" min="0" step="1" value={newItem.lead_time_days} onChange={(e) => setNewItem({ ...newItem, lead_time_days: e.target.value })} />
                    </div>
                  </div>

                  <div className="rounded-xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/60 dark:bg-blue-900/10 px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                      {newItem.category === "raw_material" || newItem.category === "packaging"
                        ? "Materials sync to QuickBooks as Inventory items and are procured through vendors."
                        : newItem.category === "intermediate" || newItem.category === "semi_finished"
                        ? "Semi-finished items are made by one recipe and used by another. They are neither bought nor sold; their cost comes from their recipe."
                        : "Finished goods are sales items and cannot be added to vendor purchase orders."}
                    </p>
                  </div>

                  <div className="pt-4 flex gap-4">
                    <Button variant="ghost" className="flex-1 h-12 rounded-xl font-semibold uppercase text-xs text-slate-500" onClick={() => setShowAddModal(false)}>Cancel</Button>
                    <Button
                      className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-xs shadow-lg shadow-blue-200"
                      disabled={!newItem.name.trim() || addItemMutation.isPending}
                      onClick={() => addItemMutation.mutate({
                        name: newItem.name.trim(),
                        category: newItem.category,
                        unit: newItem.unit,
                        ...(newItem.base_unit ? { base_unit: newItem.base_unit, purchase_unit: newItem.base_unit } : {}),
                        sku: newItem.sku.trim(),
                        purchase_cost: newItem.category !== "finished_good" ? Number(newItem.purchase_cost || 0) : 0,
                        selling_price: newItem.category === "finished_good" ? Number(newItem.selling_price || 0) : 0,
                        default_warehouse: newItem.default_warehouse ? Number(newItem.default_warehouse) : null,
                        costing_rule: newItem.costing_rule,
                        reorder_point: newItem.reorder_point ? Number(newItem.reorder_point) : null,
                        safety_stock: Number(newItem.safety_stock || 0),
                        minimum_order_quantity: Number(newItem.minimum_order_quantity || 0),
                        lead_time_days: Number(newItem.lead_time_days || 0),
                      })}
                    >
                      {addItemMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Finalize Entry
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}

        {/* Transfer Stock */}
        {showTransferModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-border shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Transfer Stock</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Move inventory between warehouses</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowTransferModal(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Item</Label>
                  <Select value={transferData.item} onValueChange={(v) => setTransferData({ ...transferData, item: v })}>
                    <SelectTrigger><SelectValue placeholder="Select item" /></SelectTrigger>
                    <SelectContent>
                      {items.map((item: any) => (
                        <SelectItem key={item.id} value={item.id.toString()}>{item.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">From Warehouse</Label>
                    <Select value={transferData.from} onValueChange={(v) => setTransferData({ ...transferData, from: v })}>
                      <SelectTrigger><SelectValue placeholder="Source" /></SelectTrigger>
                      <SelectContent>
                        {warehouses.map((wh: any) => (
                          <SelectItem key={wh.id} value={wh.id.toString()}>{wh.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">To Warehouse</Label>
                    <Select value={transferData.to} onValueChange={(v) => setTransferData({ ...transferData, to: v })}>
                      <SelectTrigger><SelectValue placeholder="Destination" /></SelectTrigger>
                      <SelectContent>
                        {warehouses.filter((wh: any) => wh.id.toString() !== transferData.from).map((wh: any) => (
                          <SelectItem key={wh.id} value={wh.id.toString()}>{wh.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Quantity</Label>
                  <Input
                    type="number"
                    min={1}
                    value={transferData.qty}
                    onChange={(e) => setTransferData({ ...transferData, qty: parseInt(e.target.value) || 1 })}
                  />
                </div>
              </div>
              <div className="flex gap-2 px-6 py-4 border-t border-border">
                <Button variant="outline" className="flex-1" onClick={() => setShowTransferModal(false)}>Cancel</Button>
                <Button
                  className="flex-1"
                  disabled={!transferData.item || !transferData.from || !transferData.to || transferStockMutation.isPending}
                  onClick={() => {
                    transferStockMutation.mutate({
                      item: parseInt(transferData.item),
                      from_warehouse: parseInt(transferData.from),
                      to_warehouse: parseInt(transferData.to),
                      quantity: transferData.qty,
                    });
                  }}
                >
                  {transferStockMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {transferStockMutation.isPending ? "Transferring..." : "Confirm Transfer"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Add Warehouse */}
        {showAddWarehouseModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-border shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">New Facility</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Register a new warehouse or storage location</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowAddWarehouseModal(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Facility Name *</Label>
                  <Input
                    placeholder="e.g. Chicago Main Store"
                    value={newWarehouse.name}
                    onChange={(e) => setNewWarehouse({ ...newWarehouse, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Location</Label>
                  <Input
                    placeholder="e.g. 450 Commerce Drive, Chicago"
                    value={newWarehouse.location}
                    onChange={(e) => setNewWarehouse({ ...newWarehouse, location: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Capacity (units)</Label>
                  <Input
                    type="number"
                    placeholder="e.g. 50000"
                    value={newWarehouse.capacity}
                    onChange={(e) => setNewWarehouse({ ...newWarehouse, capacity: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Warehouse Role</Label>
                  <Select value={newWarehouse.warehouse_type} onValueChange={(v) => setNewWarehouse({
                    ...newWarehouse, warehouse_type: v, is_virtual: v === "virtual" ? true : newWarehouse.is_virtual,
                  })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General</SelectItem>
                      <SelectItem value="raw_material">Raw Material / Purchasing</SelectItem>
                      <SelectItem value="production">Production / Shop Floor</SelectItem>
                      <SelectItem value="finished_goods">Finished Goods</SelectItem>
                      <SelectItem value="virtual">Virtual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={newWarehouse.is_virtual} onChange={(e) => setNewWarehouse({ ...newWarehouse, is_virtual: e.target.checked })} />
                  Logical / virtual location
                </label>
              </div>
              <div className="flex gap-2 px-6 py-4 border-t border-border">
                <Button variant="outline" className="flex-1" onClick={() => setShowAddWarehouseModal(false)}>Cancel</Button>
                <Button
                  className="flex-1"
                  disabled={!newWarehouse.name.trim() || addWarehouseMutation.isPending}
                  onClick={() => addWarehouseMutation.mutate({
                    name: newWarehouse.name.trim(), location: newWarehouse.location,
                    capacity: parseInt(newWarehouse.capacity) || 0,
                    warehouse_type: newWarehouse.warehouse_type, is_virtual: newWarehouse.is_virtual,
                  })}
                >
                  {addWarehouseMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Create Facility
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Delete / Decommission Warehouse */}
        {showDeleteWarehouseModal && warehouseToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-rose-200 dark:border-rose-900/50 shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <div>
                  <h3 className="text-sm font-semibold text-rose-600">Decommission Warehouse</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">This action cannot be undone</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setShowDeleteWarehouseModal(false); setWarehouseToDelete(null); }}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-lg bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800">
                  <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                    You are about to permanently remove <span className="font-bold">"{warehouseToDelete.name}"</span>.
                  </p>
                  {warehouseHasStock && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                      This warehouse has stock. Select a destination warehouse to transfer it first.
                    </p>
                  )}
                </div>

                {warehouseHasStock && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Transfer existing stock to *</Label>
                    <Select value={deleteTransferDest} onValueChange={setDeleteTransferDest}>
                      <SelectTrigger><SelectValue placeholder="Select destination warehouse" /></SelectTrigger>
                      <SelectContent>
                        {warehouses
                          .filter((wh: any) => wh.id !== warehouseToDelete.id)
                          .map((wh: any) => (
                            <SelectItem key={wh.id} value={wh.id.toString()}>{wh.name}</SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              <div className="flex gap-2 px-6 py-4 border-t border-border">
                <Button variant="outline" className="flex-1" onClick={() => { setShowDeleteWarehouseModal(false); setWarehouseToDelete(null); }}>Cancel</Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  disabled={(warehouseHasStock && !deleteTransferDest) || deleteWarehouseMutation.isPending}
                  onClick={() => {
                    deleteWarehouseMutation.mutate({
                      id: warehouseToDelete.id,
                      destId: deleteTransferDest ? parseInt(deleteTransferDest) : null,
                    });
                  }}
                >
                  {deleteWarehouseMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {deleteWarehouseMutation.isPending ? "Decommissioning..." : "Confirm Decommission"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Stock Movement History */}
        {historyItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl border border-border shadow-2xl max-h-[80vh] flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
                <div>
                  <h3 className="text-sm font-semibold text-foreground uppercase tracking-tight">{historyItem.name} — Movement History</h3>
                  <p className="text-[10px] text-muted-foreground mt-0.5 uppercase font-bold tracking-widest">SKU: {historyItem.id.toString().padStart(6, '0')}</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setHistoryItem(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="overflow-y-auto flex-1">
                {movementsLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                    <span className="ml-3 text-sm text-slate-400">Loading movements...</span>
                  </div>
                ) : movements.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <History className="h-10 w-10 text-slate-200 dark:text-slate-800" />
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400">No movement history found</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2 border-b border-border p-4 sm:grid-cols-4">
                      {[["On hand now", history?.on_hand], ["Total received", history?.totals?.received], ["Total used / sent", history?.totals?.used], ["Issued to production", history?.totals?.issued_to_production]].map(([label, value]: any) => (
                        <div key={label} className="rounded-lg border border-border p-2">
                          <p className="text-[10px] uppercase text-slate-400 font-bold">{label}</p>
                          <p className="text-sm font-semibold tabular-nums">{Number(value || 0).toLocaleString()} <span className="text-[9px] text-slate-400">{historyItem.unit}</span></p>
                        </div>
                      ))}
                    </div>
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950 z-10">
                        <tr className="border-b border-border">
                          {["Date / Time", "What happened", "Quantity", "Left after", "Warehouse", "Reference"].map((h) => (
                            <th key={h} className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {movements.map((mv: any) => (
                          <tr key={mv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                            <td className="px-4 py-3 text-[10px] text-slate-500 tabular-nums whitespace-nowrap">
                              {new Date(mv.date).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="px-4 py-3">
                              <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider",
                                mv.quantity >= 0 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400" : "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400")}>
                                {mv.quantity >= 0 ? "↑" : "↓"} {mv.kind}
                              </span>
                            </td>
                            <td className={cn("px-4 py-3 text-xs font-semibold tabular-nums", mv.quantity >= 0 ? "text-emerald-700" : "text-rose-700")}>
                              {mv.quantity > 0 ? "+" : ""}{Number(mv.quantity).toLocaleString()} <span className="text-[9px] text-slate-400">{historyItem.unit}</span>
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold tabular-nums">{Number(mv.balance_after).toLocaleString()}</td>
                            <td className="px-4 py-3 text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">{mv.warehouse}</td>
                            <td className="px-4 py-3 text-[10px] text-slate-500 max-w-[180px] truncate" title={mv.reference}>{mv.reference || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </div>

              <div className="px-6 py-3 border-t border-border shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">{movements.length} movement{movements.length !== 1 ? 's' : ''} recorded</p>
              </div>
            </motion.div>
          </div>
        )}


      </AnimatePresence>
    </MainLayout>
  );
}
