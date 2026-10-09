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
  getStockMovements, getBOMs, createBOM, addBOMLine, removeBOMLine, explodeBOM,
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

export default function Inventory() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const canModifyInventory = user?.role === 'admin' || user?.role === 'store';
  const canAccessProduction = user?.role === 'admin' || user?.role === 'production';

  const [activeView, setActiveView] = useState<"items" | "warehouses" | "boms" | "requests" | "fulfillment">("items");
  useEffect(() => {
    if (searchParams.get("view") === "boms" && canModifyInventory) {
      setActiveView("boms");
    }
  }, [canModifyInventory, searchParams]);
  // BOM management states
  const [bomSearchQuery, setBomSearchQuery] = useState("");
  const [bomClassificationFilter, setBomClassificationFilter] = useState<"all" | "semi_finished" | "finished_good">("all");
  const [showCreateBOMModal, setShowCreateBOMModal] = useState(false);
  const [selectedBOMParent, setSelectedBOMParent] = useState<string>("");
  const [showAddComponentModal, setShowAddComponentModal] = useState(false);
  const [targetBOMForComponent, setTargetBOMForComponent] = useState<BOMItem | null>(null);
  const [bomComponentForm, setBomComponentForm] = useState({
    raw_material_id: "",
    quantity: "",
    unit: "",
  });
  const [showExplodeModal, setShowExplodeModal] = useState(false);
  const [explodeTargetBOM, setExplodeTargetBOM] = useState<BOMItem | null>(null);
  const [explodedTree, setExplodedTree] = useState<any | null>(null);
  const [isExploding, setIsExploding] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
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

  const { data: movements = [], isLoading: movementsLoading } = useQuery({
    queryKey: ['stock-movements', historyItem?.id],
    queryFn: async () => (await getStockMovements(historyItem!.id)).data,
    enabled: !!historyItem,
  });

  const { data: boms = [], isLoading: bomsLoading } = useQuery<BOMItem[]>({
    queryKey: ['boms'],
    queryFn: async () => (await getBOMs()).data
  });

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

  // BOM Mutations
  const createBOMMutation = useMutation({
    mutationFn: (data: { finished_good: number }) => createBOM(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boms'] });
      toast.success("BOM Created", { description: "Bill of Materials successfully initialized." });
      setShowCreateBOMModal(false);
      setSelectedBOMParent("");
    },
    onError: (err: any) => {
      const errorMsg = err?.response?.data?.error || err?.response?.data?.finished_good?.[0] || "Failed to create BOM";
      toast.error("BOM Creation Failed", { description: String(errorMsg) });
    }
  });

  const addBOMLineMutation = useMutation({
    mutationFn: ({ bomId, data }: { bomId: number; data: { raw_material_id: number; quantity: number; unit: string } }) =>
      addBOMLine(bomId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boms'] });
      toast.success("Component Added", { description: "BOM line added successfully." });
      setShowAddComponentModal(false);
      setTargetBOMForComponent(null);
      setBomComponentForm({ raw_material_id: "", quantity: "", unit: "" });
    },
    onError: (err: any) => {
      const errorMsg = err?.response?.data?.error || err?.response?.data?.quantity?.[0] || "Failed to add component";
      toast.error("Component Addition Failed", { description: String(errorMsg) });
    }
  });

  const removeBOMLineMutation = useMutation({
    mutationFn: ({ bomId, lineId }: { bomId: number; lineId: number }) =>
      removeBOMLine(bomId, lineId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boms'] });
      toast.success("Component Removed", { description: "BOM line removed successfully." });
    },
    onError: (err: any) => {
      const errorMsg = err?.response?.data?.error || "Failed to remove component";
      toast.error("Component Removal Failed", { description: String(errorMsg) });
    }
  });

  const handleExplodeBOM = async (bom: BOMItem) => {
    setExplodeTargetBOM(bom);
    setShowExplodeModal(true);
    setIsExploding(true);
    try {
      const res = await explodeBOM(bom.id);
      setExplodedTree(res.data);
    } catch (err: any) {
      toast.error("Failed to explode BOM tree", { description: err?.response?.data?.error || "Unknown error" });
    } finally {
      setIsExploding(false);
    }
  };

  // Eligible BOM Parents: finished_good or semi_finished (Raw materials CANNOT be BOM parents)
  const eligibleBOMParents = useMemo(() => {
    return items.filter((item: any) => {
      const cat = item.category || item.erp_classification;
      return cat === "finished_good" || isSemiFinishedCat(cat);
    });
  }, [items]);

  const existingBOMParentIds = useMemo(() => {
    return new Set(boms.map((b) => b.finished_good));
  }, [boms]);

  // Eligible BOM Components: raw_material (including packaging) or semi_finished
  const eligibleBOMComponents = useMemo(() => {
    if (!targetBOMForComponent) return [];
    return items.filter((item: any) => {
      const cat = item.category || item.erp_classification;
      const isEligibleCat = cat === "raw_material" || isSemiFinishedCat(cat);
      const isNotSelf = item.id !== targetBOMForComponent.finished_good;
      return isEligibleCat && isNotSelf;
    });
  }, [items, targetBOMForComponent]);

  const filteredBOMs = useMemo(() => {
    return boms.filter((bom) => {
      const query = bomSearchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        bom.finished_good_name?.toLowerCase().includes(query) ||
        bom.lines?.some((l) => l.raw_material_name?.toLowerCase().includes(query));

      const matchesClass =
        bomClassificationFilter === "all" ||
        (bomClassificationFilter === "semi_finished"
          ? isSemiFinishedCat(bom.finished_good_category)
          : bom.finished_good_category === bomClassificationFilter);

      return matchesSearch && matchesClass;
    });
  }, [boms, bomSearchQuery, bomClassificationFilter]);

  const sfgBOMCount = boms.filter((b) => isSemiFinishedCat(b.finished_good_category)).length;
  const fgBOMCount = boms.filter((b) => b.finished_good_category === "finished_good").length;
  const totalComponentsCount = boms.reduce((acc, b) => acc + (b.lines?.length || 0), 0);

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

  const filteredItems = inventoryData.filter((item: any) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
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
                { id: "boms", label: "Bills of Materials", icon: Layers },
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
              {activeView === "boms" ? (
                <Button
                  className="h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm font-bold text-xs uppercase tracking-widest"
                  onClick={() => setShowCreateBOMModal(true)}
                >
                  <Plus className="mr-2 h-4 w-4" /> New BOM
                </Button>
              ) : (
                <>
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
                </>
              )}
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
                                    <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">{item.name}</span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">SKU: {item.sku || item.id.toString().padStart(6, '0')}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                <Badge variant="glass" className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-none font-bold text-[9px] uppercase tracking-wider">
                                  {item.category.replace('_', ' ')}
                                </Badge>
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
                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{item.totalQuantity.toLocaleString()}</span>
                                    <span className="text-[9px] font-bold text-slate-400 uppercase">{item.unit}</span>
                                  </div>
                                  <Progress value={Math.min(100, (item.totalQuantity / 100000) * 100)} className="h-1.5 bg-slate-100 dark:bg-slate-800" />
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
                                        <span className="text-[9px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">{wh.quantity.toLocaleString()} <span className="text-slate-400">{item.unit}</span></span>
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

          {activeView === "boms" && (
            <motion.div
              key="boms-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Architecture & Statistics Overview Banner */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card variant="glass" className="p-5 border-blue-500/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Formulas</p>
                      <h4 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">{boms.length}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Active Bills of Materials</p>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600">
                      <Layers className="h-5 w-5" />
                    </div>
                  </div>
                </Card>

                <Card variant="glass" className="p-5 border-amber-500/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-amber-500">Level 1: SFG BOMs</p>
                      <h4 className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400 mt-1">{sfgBOMCount}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">RM / Ingredients → SFG</p>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
                      <Boxes className="h-5 w-5" />
                    </div>
                  </div>
                </Card>

                <Card variant="glass" className="p-5 border-emerald-500/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500">Level 2: FG BOMs</p>
                      <h4 className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 mt-1">{fgBOMCount}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">SFG + Packaging → FG</p>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                      <Package className="h-5 w-5" />
                    </div>
                  </div>
                </Card>

                <Card variant="glass" className="p-5 border-slate-500/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Components</p>
                      <h4 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">{totalComponentsCount}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Configured recipe lines</p>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-slate-500/10 flex items-center justify-center text-slate-600">
                      <GitBranch className="h-5 w-5" />
                    </div>
                  </div>
                </Card>
              </div>

              {/* Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900/50 p-4 rounded-xl border border-blue-50 dark:border-blue-900/20">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg">
                    {[
                      { id: "all", label: "All Formulas", count: boms.length },
                      { id: "semi_finished", label: "Level 1: SFG", count: sfgBOMCount },
                      { id: "finished_good", label: "Level 2: FG", count: fgBOMCount },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setBomClassificationFilter(f.id as any)}
                        className={cn(
                          "px-3 py-1.5 rounded-md text-xs font-semibold transition-all",
                          bomClassificationFilter === f.id
                            ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm"
                            : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        )}
                      >
                        {f.label} ({f.count})
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      placeholder="Filter BOM or component..."
                      value={bomSearchQuery}
                      onChange={(e) => setBomSearchQuery(e.target.value)}
                      className="pl-9 h-8 w-60 bg-slate-50 dark:bg-slate-950 text-xs rounded-lg border-slate-200 dark:border-slate-800"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>Showing {filteredBOMs.length} of {boms.length} BOMs</span>
                  {canModifyInventory && (
                    <Button
                      size="sm"
                      onClick={() => setShowCreateBOMModal(true)}
                      className="h-8 gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                    >
                      <Plus className="h-3.5 w-3.5" /> Create BOM
                    </Button>
                  )}
                </div>
              </div>

              {/* BOM Grid */}
              {bomsLoading ? (
                <div className="py-24 text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600 mb-3" />
                  <p className="text-xs text-muted-foreground">Loading Bills of Materials...</p>
                </div>
              ) : filteredBOMs.length === 0 ? (
                <Card variant="glass" className="py-24 text-center border-dashed border-2">
                  <Layers className="h-12 w-12 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
                  <h4 className="text-base font-semibold text-slate-900 dark:text-white">No Bills of Materials found</h4>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4">
                    {bomSearchQuery || bomClassificationFilter !== "all"
                      ? "No BOMs match the active filter criteria. Try clearing filters."
                      : "Create your first BOM to establish two-level recipe links between Raw Materials, Semi-Finished products, and Finished Goods."}
                  </p>
                  {canModifyInventory && (
                    <Button
                      onClick={() => setShowCreateBOMModal(true)}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                    >
                      <Plus className="mr-2 h-4 w-4" /> Create New BOM
                    </Button>
                  )}
                </Card>
              ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                  {filteredBOMs.map((bom) => {
                    const isSFG = isSemiFinishedCat(bom.finished_good_category);
                    return (
                      <Card
                        key={bom.id}
                        variant="glass"
                        className={cn(
                          "group overflow-hidden border transition-all duration-300 hover:shadow-lg flex flex-col justify-between",
                          isSFG
                            ? "hover:border-amber-500/40 border-amber-500/20"
                            : "hover:border-emerald-500/40 border-emerald-500/20"
                        )}
                      >
                        <div>
                          <CardHeader className="p-5 bg-slate-50/60 dark:bg-slate-900/60 border-b border-border">
                            <div className="flex items-start justify-between gap-4">
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <CardTitle className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                                    {bom.finished_good_name}
                                  </CardTitle>
                                  {isSFG ? (
                                    <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider">
                                      Level 1: SFG
                                    </Badge>
                                  ) : (
                                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider">
                                      Level 2: FG
                                    </Badge>
                                  )}
                                  <Badge variant="outline" className="text-[10px] font-semibold">
                                    v{bom.version}
                                  </Badge>
                                  {bom.is_active ? (
                                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                                      Active
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-slate-400 text-[10px]">
                                      Inactive
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                                  <span>BOM #{bom.id.toString().padStart(4, "0")}</span>
                                  <span>•</span>
                                  <span>Status: <strong className="uppercase font-semibold">{bom.status}</strong></span>
                                  <span>•</span>
                                  <span>{bom.lines?.length || 0} component{(bom.lines?.length || 0) === 1 ? "" : "s"}</span>
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleExplodeBOM(bom)}
                                  className="h-8 gap-1.5 text-xs text-slate-600 dark:text-slate-300"
                                  title="View multi-level explosion tree"
                                >
                                  <GitBranch className="h-3.5 w-3.5" /> Explode
                                </Button>
                                {canModifyInventory && (
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      setTargetBOMForComponent(bom);
                                      setBomComponentForm({ raw_material_id: "", quantity: "", unit: "" });
                                      setShowAddComponentModal(true);
                                    }}
                                    className="h-8 gap-1 text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                                  >
                                    <Plus className="h-3.5 w-3.5" /> Add
                                  </Button>
                                )}
                              </div>
                            </div>

                            {/* Architecture explanation pill */}
                            <div className={cn(
                              "mt-3 text-[11px] p-2.5 rounded-lg flex items-center gap-2 font-medium",
                              isSFG
                                ? "bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-900/30"
                                : "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-900/30"
                            )}>
                              <span className="font-bold uppercase tracking-wider text-[10px] shrink-0">
                                {isSFG ? "Level 1 SFG Formula:" : "Level 2 FG Assembly:"}
                              </span>
                              <span>
                                {isSFG
                                  ? "Raw materials & ingredients → Semi-Finished Product"
                                  : "Semi-Finished (SFG) + Packaging / Raw Materials → Finished Good"}
                              </span>
                            </div>
                          </CardHeader>

                          <CardContent className="p-5">
                            {bom.lines?.length === 0 ? (
                              <div className="text-center py-8 border border-dashed border-border rounded-xl">
                                <p className="text-xs text-muted-foreground">No components defined for this formula yet.</p>
                                {canModifyInventory && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setTargetBOMForComponent(bom);
                                      setBomComponentForm({ raw_material_id: "", quantity: "", unit: "" });
                                      setShowAddComponentModal(true);
                                    }}
                                    className="mt-3 h-8 text-xs gap-1"
                                  >
                                    <Plus className="h-3 w-3" /> Add First Component
                                  </Button>
                                )}
                              </div>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                  <thead>
                                    <tr className="border-b border-border text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                                      <th className="pb-2.5">Component</th>
                                      <th className="pb-2.5">Classification</th>
                                      <th className="pb-2.5 text-right">Quantity</th>
                                      <th className="pb-2.5 text-right">UOM</th>
                                      {canModifyInventory && <th className="pb-2.5 text-right">Action</th>}
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border/60">
                                    {bom.lines.map((line) => {
                                      const isComponentSFG = isSemiFinishedCat(line.raw_material_category);
                                      return (
                                        <tr key={line.id} className="hover:bg-muted/40 transition-colors">
                                          <td className="py-2.5 font-semibold text-slate-900 dark:text-white">
                                            {line.raw_material_name}
                                          </td>
                                          <td className="py-2.5">
                                            {isComponentSFG ? (
                                              <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-0 text-[10px] font-semibold">
                                                Semi-Finished (SFG)
                                              </Badge>
                                            ) : (
                                              <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-400 border-0 text-[10px] font-semibold">
                                                Raw Material / Pack
                                              </Badge>
                                            )}
                                          </td>
                                          <td className="py-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                                            {line.quantity.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                                          </td>
                                          <td className="py-2.5 text-right text-muted-foreground font-mono">
                                            {line.unit || line.raw_material_unit || "unit"}
                                          </td>
                                          {canModifyInventory && (
                                            <td className="py-2.5 text-right">
                                              <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-slate-400 hover:text-rose-600 rounded-md"
                                                title="Remove Component"
                                                disabled={removeBOMLineMutation.isPending}
                                                onClick={() =>
                                                  removeBOMLineMutation.mutate({
                                                    bomId: bom.id,
                                                    lineId: line.id,
                                                  })
                                                }
                                              >
                                                <Trash2 className="h-3.5 w-3.5" />
                                              </Button>
                                            </td>
                                          )}
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </CardContent>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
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
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-lg">
              <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl">
                <div className="flex justify-between items-center mb-8">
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
                      <Input
                        className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold"
                        value={newItem.unit}
                        onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                      />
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
              className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-border shadow-2xl max-h-[80vh] flex flex-col"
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
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950 z-10">
                      <tr className="border-b border-border">
                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Date / Time</th>
                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Type</th>
                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Quantity</th>
                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Warehouse</th>
                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Reference</th>
                        <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {movements.map((mv: any) => (
                        <tr key={mv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-5 py-3 text-[10px] text-slate-500 tabular-nums whitespace-nowrap">
                            {new Date(mv.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="px-5 py-3">
                            <span className={cn(
                              "inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider",
                              mv.movement_type === 'IN'
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                                : "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400"
                            )}>
                              {mv.movement_type === 'IN' ? '↑ IN' : '↓ OUT'}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {mv.quantity.toLocaleString()} <span className="text-[9px] text-slate-400">{historyItem.unit}</span>
                          </td>
                          <td className="px-5 py-3 text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">{mv.warehouse_name}</td>
                          <td className="px-5 py-3 text-[10px] text-slate-500 max-w-[180px] truncate" title={mv.reference}>{mv.reference || '—'}</td>
                          <td className="px-5 py-3 text-[10px] text-slate-400">{mv.created_by_name || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="px-6 py-3 border-t border-border shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">{movements.length} movement{movements.length !== 1 ? 's' : ''} recorded</p>
              </div>
            </motion.div>
          </div>
        )}

        {/* Create BOM Modal */}
        {showCreateBOMModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-lg">
              <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">
                      Create Bill of Materials
                    </h3>
                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">
                      Two-Level BOM: Semi-Finished (SFG) or Finished Good (FG)
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setShowCreateBOMModal(false);
                      setSelectedBOMParent("");
                    }}
                    className="rounded-full h-8 w-8 text-slate-400"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-slate-500">Parent Product</Label>
                    <Select value={selectedBOMParent} onValueChange={setSelectedBOMParent}>
                      <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold">
                        <SelectValue placeholder="Select Finished Good or Semi-Finished Product" />
                      </SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        {eligibleBOMParents.map((item: any) => {
                          const cat = item.category || item.erp_classification;
                          const hasBOM = existingBOMParentIds.has(item.id);
                          const isSFG = isSemiFinishedCat(cat);
                          return (
                            <SelectItem
                              key={item.id}
                              value={item.id.toString()}
                              disabled={hasBOM}
                              className="text-xs font-bold text-foreground hover:bg-muted focus:bg-muted"
                            >
                              {item.name} {isSFG ? "(Level 1: Semi-Finished SFG)" : "(Level 2: Finished Good FG)"} {hasBOM ? "— [BOM Exists]" : ""}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Raw materials cannot be BOM parents. Only Semi-Finished products and Finished Goods can have a BOM.
                    </p>
                  </div>

                  {/* Architecture Helper Box */}
                  {selectedBOMParent && (() => {
                    const parent = items.find((i: any) => i.id.toString() === selectedBOMParent);
                    const isSFG = isSemiFinishedCat(parent?.category || parent?.erp_classification);
                    return (
                      <div className={cn(
                        "rounded-xl border p-4 space-y-1.5",
                        isSFG
                          ? "border-amber-200/60 bg-amber-50/60 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200"
                          : "border-emerald-200/60 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200"
                      )}>
                        <h5 className="text-xs font-bold uppercase tracking-wider">
                          {isSFG ? "Level 1 SFG BOM Selected" : "Level 2 FG BOM Selected"}
                        </h5>
                        <p className="text-[11px]">
                          {isSFG
                            ? `This BOM will define how raw materials and basic ingredients combine to produce '${parent?.name}'.`
                            : `This BOM will define how '${parent?.name}' is produced from Semi-Finished components (SFG) and packaging/raw materials.`}
                        </p>
                      </div>
                    );
                  })()}

                  <div className="pt-4 flex gap-4">
                    <Button
                      variant="ghost"
                      className="flex-1 h-12 rounded-xl font-semibold uppercase text-xs text-slate-500"
                      onClick={() => {
                        setShowCreateBOMModal(false);
                        setSelectedBOMParent("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-xs shadow-lg shadow-blue-200"
                      disabled={!selectedBOMParent || createBOMMutation.isPending}
                      onClick={() => createBOMMutation.mutate({ finished_good: Number(selectedBOMParent) })}
                    >
                      {createBOMMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Create BOM
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}

        {/* Add Component Modal */}
        {showAddComponentModal && targetBOMForComponent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-lg">
              <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">
                      Add BOM Component
                    </h3>
                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">
                      Target: {targetBOMForComponent.finished_good_name} ({isSemiFinishedCat(targetBOMForComponent.finished_good_category) ? 'Level 1 SFG' : 'Level 2 FG'})
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setShowAddComponentModal(false);
                      setTargetBOMForComponent(null);
                    }}
                    className="rounded-full h-8 w-8 text-slate-400"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-slate-500">Component Item</Label>
                    <Select
                      value={bomComponentForm.raw_material_id}
                      onValueChange={(val) => {
                        const compItem = items.find((i: any) => i.id.toString() === val);
                        setBomComponentForm({
                          ...bomComponentForm,
                          raw_material_id: val,
                          unit: compItem?.unit || bomComponentForm.unit || "unit",
                        });
                      }}
                    >
                      <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold">
                        <SelectValue placeholder="Select Raw Material, Packaging, or Semi-Finished Component" />
                      </SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        {eligibleBOMComponents.map((item: any) => {
                          const cat = item.category || item.erp_classification;
                          const isSFG = isSemiFinishedCat(cat);
                          const isAlreadyInBOM = targetBOMForComponent.lines?.some((l) => l.raw_material === item.id);
                          return (
                            <SelectItem
                              key={item.id}
                              value={item.id.toString()}
                              className="text-xs font-bold text-foreground hover:bg-muted focus:bg-muted"
                            >
                              {item.name} {isSFG ? "(Semi-Finished / SFG)" : "(Raw Material / Packaging)"} {isAlreadyInBOM ? "• [In BOM]" : ""}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-slate-500">Quantity per Unit</Label>
                      <Input
                        type="number"
                        min="0.0001"
                        step="any"
                        placeholder="e.g. 2.5"
                        value={bomComponentForm.quantity}
                        onChange={(e) => setBomComponentForm({ ...bomComponentForm, quantity: e.target.value })}
                        className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-slate-500">Unit of Measure</Label>
                      <Input
                        placeholder="e.g. kg, L, units, pcs"
                        value={bomComponentForm.unit}
                        onChange={(e) => setBomComponentForm({ ...bomComponentForm, unit: e.target.value })}
                        className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold"
                      />
                    </div>
                  </div>

                  {/* Architecture context tip */}
                  <div className="rounded-xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/60 dark:bg-blue-900/10 px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                      {targetBOMForComponent.finished_good_category === 'finished_good'
                        ? "FG BOM (Level 2): You can select Semi-Finished Products (SFG) and packaging/raw materials (cans, bottles, caps, labels)."
                        : "SFG BOM (Level 1): Select raw ingredients and components required to produce this semi-finished batch."}
                    </p>
                  </div>

                  <div className="pt-4 flex gap-4">
                    <Button
                      variant="ghost"
                      className="flex-1 h-12 rounded-xl font-semibold uppercase text-xs text-slate-500"
                      onClick={() => {
                        setShowAddComponentModal(false);
                        setTargetBOMForComponent(null);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-xs shadow-lg shadow-blue-200"
                      disabled={
                        !bomComponentForm.raw_material_id ||
                        !bomComponentForm.quantity ||
                        parseFloat(bomComponentForm.quantity) <= 0 ||
                        addBOMLineMutation.isPending
                      }
                      onClick={() => {
                        addBOMLineMutation.mutate({
                          bomId: targetBOMForComponent.id,
                          data: {
                            raw_material_id: Number(bomComponentForm.raw_material_id),
                            quantity: parseFloat(bomComponentForm.quantity),
                            unit: bomComponentForm.unit || "unit",
                          },
                        });
                      }}
                    >
                      {addBOMLineMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Add Component
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}

        {/* Explode BOM Tree Modal */}
        {showExplodeModal && explodeTargetBOM && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-xl">
              <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">
                      BOM Explosion Tree
                    </h3>
                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">
                      Multi-level decomposition for {explodeTargetBOM.finished_good_name}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setShowExplodeModal(false);
                      setExplodeTargetBOM(null);
                      setExplodedTree(null);
                    }}
                    className="rounded-full h-8 w-8 text-slate-400"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {isExploding ? (
                  <div className="py-16 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600 mb-2" />
                    <p className="text-xs text-muted-foreground">Exploding BOM hierarchy...</p>
                  </div>
                ) : explodedTree ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {explodedTree.item_name || explodeTargetBOM.finished_good_name}
                        </span>
                        <Badge className="bg-blue-500/10 text-blue-600 text-[10px]">
                          Root Product
                        </Badge>
                      </div>

                      {explodedTree.components && explodedTree.components.length > 0 ? (
                        <div className="space-y-2 mt-3">
                          {explodedTree.components.map((c: any, idx: number) => (
                            <div key={idx} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-border text-xs flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <GitBranch className="h-3.5 w-3.5 text-blue-500" />
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {c.item_name || c.name}
                                </span>
                                <Badge variant="outline" className="text-[9px] px-1 py-0">
                                  Level {c.level || 1} • {c.item_category || c.category || "component"}
                                </Badge>
                              </div>
                              <span className="font-mono font-bold text-slate-900 dark:text-white">
                                {c.quantity || c.total_required || c.required_quantity} {c.unit}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground text-center py-4">No sub-components in tree.</p>
                      )}
                    </div>

                    <div className="flex justify-end pt-2">
                      <Button
                        variant="outline"
                        className="h-10 text-xs font-semibold"
                        onClick={() => {
                          setShowExplodeModal(false);
                          setExplodeTargetBOM(null);
                          setExplodedTree(null);
                        }}
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-8">Unable to load explosion data.</p>
                )}
              </Card>
            </motion.div>
          </div>
        )}

      </AnimatePresence>
    </MainLayout>
  );
}
