import { useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  Plus,
  Package,
  AlertTriangle,
  CheckCircle,
  MoreHorizontal,
  Barcode,
  X,
  Edit2,
  Trash2,
  RefreshCcw,
  Loader2,
  Building2,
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
import { getItems, getWarehouses, getStock, createItem, createWarehouse, getSalesOrders, getRecipes, markOrderReadyForProduction, getAvailableInventory } from "@/lib/api";
import api from "@/lib/api";

interface Item {
  id: number;
  name: string;
  unit: string;
  category: "raw_material" | "finished_good";
}

interface Warehouse {
  id: number;
  name: string;
  location: string;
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
  ok: { label: "In Stock", variant: "success" as const, icon: CheckCircle },
  low: { label: "Low Stock", variant: "warning" as const, icon: AlertTriangle },
  critical: { label: "Critical", variant: "destructive" as const, icon: AlertTriangle },
  overstocked: { label: "Overstocked", variant: "info" as const, icon: Package },
};

export default function Inventory() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canModifyInventory = user?.role === 'admin' || user?.role === 'store';

  const [activeView, setActiveView] = useState<"items" | "warehouses" | "requests" | "fulfillment">("items");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddWarehouseModal, setShowAddWarehouseModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [showDeleteWarehouseModal, setShowDeleteWarehouseModal] = useState(false);
  const [warehouseTodelete, setWarehouseToDelete] = useState<any>(null);
  const [transferDestination, setTransferDestination] = useState("");
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferData, setTransferData] = useState({ item: "", from: "", to: "", qty: 1 });

  const aiRecommendations: Record<string, { min: number; max: number; reason: string }> = {
    "2": { min: 1200, max: 6000, reason: "Increasing demand for Syrup in upcoming Classic Fizz production" },
    "3": { min: 15000, max: 60000, reason: "Bottling lead times are increasing" },
    "7": { min: 150, max: 700, reason: "Global sweetener price fluctuation predicted" },
  };

  const [newItem, setNewItem] = useState({
    name: "",
    unit: "unit",
    category: "raw_material" as const,
    warehouse_id: "",
    initial_quantity: 0,
  });

  const [newWarehouse, setNewWarehouse] = useState({
    name: "",
    location: "",
  });

  // Queries
  const { data: items = [], isLoading: itemsLoading } = useQuery({
    queryKey: ['items'],
    queryFn: async () => {
      const res = await getItems();
      return res.data;
    }
  });

  const { data: warehouses = [], isLoading: warehousesLoading } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => {
      const res = await getWarehouses();
      return res.data;
    }
  });

  const { data: stock = [], isLoading: stockLoading } = useQuery({
    queryKey: ['stock'],
    queryFn: async () => {
      const res = await getStock();
      return res.data;
    }
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['inventory-requests'],
    queryFn: async () => (await api.get('/api/inventory/requests/')).data
  });

  const { data: salesOrders = [] } = useQuery({
    queryKey: ['sales-orders'],
    queryFn: async () => (await getSalesOrders()).data
  });

  const { data: recipes = [] } = useQuery({
    queryKey: ['recipes'],
    queryFn: async () => (await getRecipes()).data
  });

  const { data: availableInventory = [] } = useQuery({
    queryKey: ['available-inventory'],
    queryFn: async () => (await getAvailableInventory()).data
  });

  // Mutations
  const addItemMutation = useMutation({
    mutationFn: createItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success("Item Added", { description: "New item has been added successfully" });
      setShowAddModal(false);
      setNewItem({ name: "", unit: "unit", category: "raw_material", warehouse_id: "", initial_quantity: 0 });
    },
    onError: (error: any) => {
      const msg = error.response?.data?.error || error.response?.data?.name?.[0] || "Something went wrong";
      toast.error("Failed to add item", { description: msg });
    }
  });

  const addWarehouseMutation = useMutation({
    mutationFn: createWarehouse,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success("Warehouse Added", { description: "New storage location created" });
      setShowAddWarehouseModal(false);
      setNewWarehouse({ name: "", location: "" });
    },
    onError: (error: any) => {
      toast.error("Failed to add warehouse", { description: error.response?.data?.detail || "Something went wrong" });
    }
  });

  const transferMutation = useMutation({
    mutationFn: (data: any) => api.post('/api/inventory/stock/transfer/', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success("Transfer Successful");
      setShowTransferModal(false);
    },
    onError: (error: any) => {
      toast.error("Transfer Failed", { description: error.response?.data?.error || "Could not complete transfer" });
    }
  });

  const deleteWarehouseMutation = useMutation({
    mutationFn: (data: any) => api.post(`/api/inventory/warehouses/${data.id}/transfer_delete/`, { destination_warehouse: data.dest }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success("Warehouse Deleted", { description: "Stocks transferred and original warehouse removed." });
      setShowDeleteWarehouseModal(false);
    }
  });

  const markReadyMutation = useMutation({
    mutationFn: (orderId: number) => markOrderReadyForProduction(orderId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      const warnings = res.data.warnings?.length > 0 ? ` Warnings: ${res.data.warnings.join(', ')}` : '';
      toast.success("Materials Reserved & Production Ordered", {
        description: `Raw materials deducted from inventory. Production team has been notified.${warnings}`
      });
    },
    onError: (err: any) => {
      const detail = err.response?.data?.details?.join('\n') || err.response?.data?.error || "Unknown error";
      toast.error("Cannot Mark Ready", { description: detail });
    }
  });

  const supplyRequestMutation = useMutation({
    mutationFn: (id: number) => api.post(`/api/inventory/requests/${id}/supply/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-requests'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success("Materials Supplied", { description: "Production request has been fulfilled" });
    },
    onError: (err: any) => {
      toast.error("Supply Failed", { description: err.response?.data?.error || "Unknown error" });
    }
  });

  const procureRequestMutation = useMutation({
    mutationFn: (id: number) => api.post(`/api/inventory/requests/${id}/procure/`),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['inventory-requests'] });
      toast.success("Procurement Started", { description: `Purchase Order PO-#${res.data.po_id} has been created.` });
    },
    onError: (err: any) => {
      toast.error("Procurement Failed", { description: err.response?.data?.error || "Unknown error" });
    }
  });



  // Derived Data
  const categories = ["All", "raw_material", "finished_good"];

  const inventoryData = useMemo(() => {
    return items.map((item: Item) => {
      const itemStock = stock.filter((s: Stock) => s.item === item.id);
      const totalQuantity = (itemStock || []).reduce((acc: number, curr: Stock) => acc + (curr.quantity || 0), 0);
      
      let status: "ok" | "low" | "critical" | "overstocked" = "ok";
      if (totalQuantity === 0) status = "critical";
      else if (totalQuantity < 10) status = "low";
      else if (totalQuantity > 1000) status = "overstocked";

      return {
        ...item,
        totalQuantity,
        warehouses: (itemStock || []).map((s: Stock) => {
          const w = (warehouses || []).find((wh: Warehouse) => wh.id === s.warehouse);
          return { ...s, warehouseName: w?.name || 'Unknown' };
        }),
        status
      };
    });
  }, [items, stock, warehouses]);

  const filteredItems = (inventoryData || []).filter((item: any) => {
    const matchesSearch = (item.name || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    const matchesStatus = filterStatus === "all" || item.status === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const stats = {
    total: items?.length || 0,
    lowStock: (inventoryData || []).filter((i: any) => i.status === "low").length,
    critical: (inventoryData || []).filter((i: any) => i.status === "critical").length,
    totalStock: (stock || []).reduce((acc: number, curr: Stock) => acc + (curr.quantity || 0), 0),
  };

  return (
    <MainLayout title="Inventory Management" subtitle="Track raw materials and finished goods">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Items", value: stats.total, icon: Package, variant: "default" as const },
            { label: "Low Stock Items", value: stats.lowStock, icon: AlertTriangle, variant: "warning" as const },
            { label: "Critical Items", value: stats.critical, icon: AlertTriangle, variant: "destructive" as const },
            { label: "Total Physical Stock", value: stats.totalStock, icon: Package, variant: "info" as const },
          ].map((stat, index) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
              <Card variant="glass" className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                  </div>
                  <div className={cn(
                    "rounded-xl p-3",
                    stat.variant === "default" && "bg-muted/50 text-muted-foreground",
                    stat.variant === "warning" && "bg-warning/10 text-warning",
                    stat.variant === "destructive" && "bg-destructive/10 text-destructive",
                    stat.variant === "info" && "bg-info/10 text-info",
                  )}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Filters and Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search inventory..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-card/50"
              />
            </div>
            <div className="flex bg-muted/20 p-1 rounded-xl">
              <Button variant={activeView === "items" ? "secondary" : "ghost"} size="sm" onClick={() => setActiveView("items")}>Products</Button>
              <Button variant={activeView === "warehouses" ? "secondary" : "ghost"} size="sm" onClick={() => setActiveView("warehouses")}>Warehouses</Button>
              <Button variant={activeView === "requests" ? "secondary" : "ghost"} size="sm" onClick={() => setActiveView("requests")}>Production Req</Button>
              <Button variant={activeView === "fulfillment" ? "secondary" : "ghost"} size="sm" onClick={() => setActiveView("fulfillment")} className="gap-2">
                Sales Prep
                {salesOrders.filter((o: any) => o.status === 'pending').length > 0 && (
                    <Badge variant="warning" className="h-4 w-4 p-0 flex items-center justify-center rounded-full">
                        {salesOrders.filter((o: any) => o.status === 'pending').length}
                    </Badge>
                )}
              </Button>
            </div>
          </div>
          {canModifyInventory && (
            <div className="flex items-center gap-3">
               <Button variant="outline" size="sm" onClick={() => setShowAddWarehouseModal(true)}>
                  <Building2 className="mr-2 h-4 w-4" /> New Warehouse
               </Button>
               <Button variant="premium" size="sm" onClick={() => setShowAddModal(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Add Item
               </Button>
            </div>
          )}
        </div>

        {activeView === "items" ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card variant="glass">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Category</th>
                        <th>Stock Level</th>
                        <th>Location</th>
                        <th>Status</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(itemsLoading || stockLoading) ? (
                        <tr><td colSpan={6} className="text-center py-10"><Loader2 className="animate-spin h-8 w-8 mx-auto" /></td></tr>
                      ) : filteredItems.map((item: any) => {
                        const StatusIcon = statusConfig[item.status as keyof typeof statusConfig]?.icon || CheckCircle;
                        return (
                          <tr key={item.id}>
                            <td>
                              <div className="flex flex-col">
                                <span className="font-medium">{item.name}</span>
                                <span className="text-xs text-muted-foreground">ID: {item.id}</span>
                              </div>
                            </td>
                            <td><Badge variant="glass">{item.category}</Badge></td>
                            <td>
                              <div className="w-40 space-y-1">
                                <span className="text-xs font-bold">{item.totalQuantity} {item.unit}</span>
                                <Progress value={Math.min(100, item.totalQuantity)} className="h-1.5" />
                              </div>
                            </td>
                            <td>
                               <div className="text-xs space-y-0.5">
                                 {item.warehouses.map((wh: any) => (
                                   <div key={wh.id} className="flex justify-between gap-4">
                                     <span className="text-muted-foreground">{wh.warehouseName}:</span>
                                     <span>{wh.quantity}</span>
                                   </div>
                                 ))}
                               </div>
                            </td>
                            <td>
                              <Badge variant={statusConfig[item.status as keyof typeof statusConfig].variant}>
                                <StatusIcon className="mr-1 h-3 w-3" />
                                {statusConfig[item.status as keyof typeof statusConfig].label}
                              </Badge>
                            </td>
                            <td className="text-right">
                               {canModifyInventory && (
                                 <Button variant="ghost" size="sm" onClick={() => {
                                   setTransferData({...transferData, item: item.id.toString(), from: item.warehouses[0]?.warehouse?.toString() || ""});
                                   setShowTransferModal(true);
                                 }}>
                                   <RefreshCcw className="h-4 w-4 mr-2" /> Transfer
                                 </Button>
                               )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : activeView === "warehouses" ? (
          <div className="grid gap-6 md:grid-cols-2">
            {warehouses.map((wh: any) => (
              <Card key={wh.id} variant="glass" className="border-border/30">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div>
                    <CardTitle>{wh.name}</CardTitle>
                    <CardDescription>{wh.location}</CardDescription>
                  </div>
                  {canModifyInventory && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="text-destructive" onClick={() => { setWarehouseToDelete(wh); setShowDeleteWarehouseModal(true); }}>
                          <Trash2 className="mr-2 h-4 w-4" /> Delete Warehouse
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </CardHeader>
                <CardContent>
                   <div className="mt-4 space-y-2">
                     <h4 className="text-[10px] font-bold uppercase text-muted-foreground">Inventory List</h4>
                     {wh.items && wh.items.length > 0 ? (
                       <div className="rounded-xl border border-border/10 overflow-hidden divide-y divide-border/10">
                         {wh.items.map((entry: any) => (
                            <div key={entry.item_id} className="flex justify-between p-3 text-sm bg-muted/5">
                               <span>{entry.item_name}</span>
                               <span className="font-bold">{entry.quantity} {entry.unit}</span>
                            </div>
                         ))}
                       </div>
                     ) : <p className="text-sm text-muted-foreground italic text-center py-4">No stock in this facility</p>}
                   </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : activeView === "fulfillment" ? (
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {salesOrders.filter((o: any) => o.status === 'pending').map((order: any) => {
                // Check if items are already in stock
                const stockChecks = order.items.map((oi: any) => {
                  const invItem = availableInventory.find((i: any) => i.id === oi.item);
                  const available = invItem?.available_for_sales || 0;
                  return { name: oi.item_name, available, needed: oi.quantity, ok: available >= oi.quantity };
                });
                const allStockAvailable = stockChecks.every((s: any) => s.ok);

                // Pre-calculate material availability for this order (only if not already in stock)
                const materialChecks = allStockAvailable ? [] : order.items.flatMap((orderItem: any) => {
                  const recipe = recipes.find((r: any) => r.product === orderItem.item);
                  if (!recipe?.ingredients) return [];
                  return recipe.ingredients.map((ing: any) => {
                    const needed = ing.quantity * orderItem.quantity;
                    const available = stock
                      .filter((s: any) => s.item === ing.item)
                      .reduce((sum: number, s: any) => sum + s.quantity, 0);
                    return { name: ing.item_name, needed, available, ok: available >= needed };
                  });
                });
                const allMaterialsOk = allStockAvailable || (materialChecks.length > 0 && materialChecks.every((m: any) => m.ok));
                const hasRecipe = order.items.some((oi: any) => recipes.find((r: any) => r.product === oi.item));

                return (
                <Card key={order.id} variant="glass" className={cn("border-l-4 overflow-hidden", allStockAvailable ? "border-l-success" : "border-l-warning")}>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-base">SO-{order.id}</CardTitle>
                        <CardDescription>{order.customer_name}</CardDescription>
                      </div>
                      <Badge variant={allStockAvailable ? "success" : "warning"}>
                        {allStockAvailable ? "Ready to Ship" : "Prep Required"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                       <h4 className="text-[10px] font-bold uppercase text-muted-foreground">Finished Product</h4>
                       {order.items.map((item: any) => (
                         <div key={item.id} className="flex justify-between text-sm">
                            <span>{item.item_name}</span>
                            <span className="font-bold">{item.quantity}u</span>
                         </div>
                       ))}
                    </div>

                    <div className="space-y-2 border-t border-border/10 pt-3">
                       <h4 className="text-[10px] font-bold uppercase text-muted-foreground">
                         {allStockAvailable ? "Finished Goods Status" : "Raw Materials Check"}
                       </h4>
                       {allStockAvailable ? (
                         stockChecks.map((s: any, idx: number) => (
                           <div key={idx} className="flex justify-between items-center text-xs py-1">
                             <span className="text-muted-foreground">{s.name} (Ready)</span>
                             <Badge variant="success" className="bg-success/10 text-success">
                                {s.available} in stock
                             </Badge>
                           </div>
                         ))
                       ) : !hasRecipe ? (
                         <p className="text-[10px] text-destructive italic">⚠ No recipe found — cannot plan production</p>
                       ) : materialChecks.length === 0 ? (
                         <p className="text-[10px] text-muted-foreground italic">Computing...</p>
                       ) : (
                         materialChecks.map((m: any, idx: number) => (
                           <div key={idx} className="flex justify-between items-center text-xs py-1">
                             <span className="text-muted-foreground">{m.name}</span>
                             <div className="flex items-center gap-2">
                               <span className={cn("font-medium text-xs", m.ok ? "text-success" : "text-destructive")}>
                                 {m.needed.toFixed(2)} needed
                               </span>
                               <span className={cn("text-[10px] px-1.5 py-0.5 rounded font-bold", m.ok ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive")}>
                                 {m.ok ? `✓ ${m.available.toFixed(1)} avail` : `✗ ${m.available.toFixed(1)} avail`}
                               </span>
                             </div>
                           </div>
                         ))
                       )}
                    </div>
                  </CardContent>
                  <CardFooter className="bg-muted/5 border-t border-border/10 p-3 flex flex-col gap-2">
                     {!allMaterialsOk && hasRecipe && (
                       <p className="text-[10px] text-destructive text-center w-full">
                         ⚠ Insufficient materials — procurement needed before production
                       </p>
                     )}
                     <Button
                       variant={allMaterialsOk ? "default" : "ghost"}
                       size="sm"
                       className="w-full text-xs h-8"
                       disabled={!allMaterialsOk || (!allStockAvailable && !hasRecipe) || markReadyMutation.isPending}
                       onClick={() => markReadyMutation.mutate(order.id)}
                     >
                       {markReadyMutation.isPending ? (
                         <Loader2 className="h-3 w-3 animate-spin mr-2" />
                       ) : allMaterialsOk ? (
                         <CheckCircle className="h-3 w-3 mr-2 text-success" />
                       ) : (
                         <AlertTriangle className="h-3 w-3 mr-2 text-warning" />
                       )}
                        {allStockAvailable
                          ? "In Stock — Allocate & Ready for Shipment"
                          : allMaterialsOk
                            ? "Mark as Ready — Reserve Materials & Notify Production"
                            : "Materials Not Available"}
                     </Button>
                  </CardFooter>
                </Card>
                );
              })}
              {salesOrders.filter((o: any) => o.status === 'pending').length === 0 && (
                <div className="col-span-full py-20 text-center opacity-40">
                   <CheckCircle className="h-12 w-12 mx-auto mb-4" />
                   <p>No sales orders requiring material prep</p>
                </div>
              )}
            </div>
          </div>
        ) :
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {requests
                .filter((r: any) => {
                  if (r.status !== 'pending') return false;
                  const targetStock = stock.find((s: any) => s.item === r.item && s.warehouse === r.warehouse);
                  const available = targetStock?.quantity || 0;
                  return available < r.quantity;
                })
                .map((req: any) => {
                const targetStock = stock.find((s: any) => s.item === req.item && s.warehouse === req.warehouse);
                const available = targetStock?.quantity || 0;

                return (
                  <Card key={req.id} variant="glass" className={cn("border-l-4 overflow-hidden border-l-warning")}>
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-base">MREQ-{req.id}</CardTitle>
                          <CardDescription>Order #{req.production_order}</CardDescription>
                        </div>
                        <Badge variant="warning">
                          Deficient
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       <div className="space-y-2">
                          <h4 className="text-[10px] font-bold uppercase text-muted-foreground">Product Details</h4>
                          <div className="flex justify-between text-sm">
                            <span className="font-medium">{req.item_name}</span>
                            <span className="font-bold">{req.quantity} units</span>
                          </div>
                   <div className="text-[10px] text-muted-foreground flex justify-between">
                            <span>Warehouse:</span>
                            <span className="font-medium">{req.warehouse_name || `ID: ${req.warehouse}`}</span>
                          </div>
                       </div>

                       <div className="space-y-2 border-t border-border/10 pt-3">
                          <h4 className="text-[10px] font-bold uppercase text-muted-foreground">Local Stock Availability</h4>
                          <div className="flex justify-between items-center text-xs">
                             <span className="text-muted-foreground">Current in {req.warehouse_name || 'Warehouse'}</span>
                             <Badge variant="destructive" className="bg-opacity-10">
                                {available.toFixed(1)} / {req.quantity}
                             </Badge>
                          </div>
                          <p className="text-[10px] text-destructive italic mt-1">✗ Missing { (req.quantity - available).toFixed(1) } units</p>
                       </div>
                    </CardContent>
                    <CardFooter className="bg-muted/5 border-t border-border/10 p-3">
                       {user?.role === 'store' || user?.role === 'admin' ? (
                         <Button 
                           className="w-full text-xs h-8" 
                           disabled={procureRequestMutation.isPending}
                           onClick={() => procureRequestMutation.mutate(req.id)}
                         >
                           {procureRequestMutation.isPending ? (
                             <Loader2 className="h-3 w-3 animate-spin mr-2" />
                           ) : (
                             <RefreshCcw className="h-3 w-3 mr-2" />
                           )}
                           Procure missing items (Auto PO)
                         </Button>
                       ) : (
                         <p className="text-[10px] text-center w-full text-muted-foreground italic">Notify Store User to Procure</p>
                       )}
                    </CardFooter>
                  </Card>
                );
              })}



              {requests.filter((r: any) => {
                 if (r.status !== 'pending') return false;
                 const targetStock = stock.find((s: any) => s.item === r.item && s.warehouse === r.warehouse);
                 return (targetStock?.quantity || 0) < r.quantity;
              }).length === 0 && (
                <div className="col-span-full py-20 text-center opacity-40">
                   <CheckCircle className="h-12 w-12 mx-auto mb-4" />
                   <p>No deficient material requests found</p>
                </div>
              )}
            </div>

          </div>
        }
      </div>
      {/* Modals */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="w-full max-w-md">
                <Card variant="glass" className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold">Add New Product</h3>
                    <X className="h-5 w-5 cursor-pointer" onClick={() => setShowAddModal(false)} />
                  </div>
                  <div className="space-y-4">
                    <div>
                      <Label>Product Name</Label>
                      <Input value={newItem.name} onChange={(e) => setNewItem({...newItem, name: e.target.value})} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                         <Label>Category</Label>
                         <Select value={newItem.category} onValueChange={(v: any) => setNewItem({...newItem, category: v})}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="raw_material">Raw Material</SelectItem>
                              <SelectItem value="finished_good">Finished Good</SelectItem>
                            </SelectContent>
                         </Select>
                       </div>
                       <div>
                         <Label>Unit</Label>
                         <Input value={newItem.unit} onChange={(e) => setNewItem({...newItem, unit: e.target.value})} />
                       </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                         <Label>Initial Warehouse</Label>
                         <Select value={newItem.warehouse_id} onValueChange={(v: any) => setNewItem({...newItem, warehouse_id: v})}>
                            <SelectTrigger><SelectValue placeholder="Select Warehouse" /></SelectTrigger>
                            <SelectContent>
                              {warehouses.map((w: any) => (
                                <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>
                              ))}
                            </SelectContent>
                         </Select>
                       </div>
                       <div>
                         <Label>Initial Quantity</Label>
                         <Input type="number" value={newItem.initial_quantity} onChange={(e) => setNewItem({...newItem, initial_quantity: parseFloat(e.target.value) || 0})} />
                       </div>
                    </div>
                    <Button className="w-full" onClick={() => addItemMutation.mutate(newItem)} disabled={addItemMutation.isPending || !newItem.warehouse_id}>
                       {addItemMutation.isPending ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : "Create Product"}
                    </Button>
                  </div>
                </Card>
             </motion.div>
          </div>
        )}

        {showAddWarehouseModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="w-full max-w-md">
                <Card variant="glass" className="p-6">
                   <h3 className="text-lg font-bold mb-6">Create New Warehouse</h3>
                   <div className="space-y-4">
                      <div><Label>Name</Label><Input value={newWarehouse.name} onChange={(e) => setNewWarehouse({...newWarehouse, name: e.target.value})} /></div>
                      <div><Label>Location</Label><Input value={newWarehouse.location} onChange={(e) => setNewWarehouse({...newWarehouse, location: e.target.value})} /></div>
                      <div className="flex gap-2">
                        <Button variant="outline" className="flex-1" onClick={() => setShowAddWarehouseModal(false)}>Cancel</Button>
                        <Button className="flex-1" onClick={() => addWarehouseMutation.mutate(newWarehouse)}>Create</Button>
                      </div>
                   </div>
                </Card>
             </motion.div>
          </div>
        )}

        {showDeleteWarehouseModal && warehouseTodelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="w-full max-w-md">
               <Card variant="glass" className="p-6">
                  <h3 className="text-lg font-bold text-destructive mb-2">Delete {warehouseTodelete.name}?</h3>
                  <p className="text-sm text-muted-foreground mb-6 text-balance">All existing items must be moved to another warehouse before this location can be safely removed.</p>
                  <div className="space-y-4">
                    <div>
                      <Label>Move Items To:</Label>
                      <Select onValueChange={setTransferDestination}>
                        <SelectTrigger><SelectValue placeholder="Select Destination" /></SelectTrigger>
                        <SelectContent>
                          {warehouses.filter((w: any) => w.id !== warehouseTodelete.id).map((w: any) => (
                            <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={() => setShowDeleteWarehouseModal(false)}>Cancel</Button>
                      <Button 
                        variant="destructive" 
                        className="flex-1" 
                        disabled={!transferDestination || deleteWarehouseMutation.isPending}
                        onClick={() => deleteWarehouseMutation.mutate({ id: warehouseTodelete.id, dest: transferDestination })}
                      >
                        Transfer & Delete
                      </Button>
                    </div>
                  </div>
               </Card>
            </motion.div>
          </div>
        )}

        {showTransferModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="w-full max-w-md">
                <Card variant="glass" className="p-6">
                   <h3 className="text-lg font-bold mb-6">Stock Transfer</h3>
                   <div className="space-y-4">
                      <div>
                        <Label>Select Item</Label>
                        <Select value={transferData.item} onValueChange={(v) => setTransferData({...transferData, item: v})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{items.map((i: any) => <SelectItem key={i.id} value={i.id.toString()}>{i.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>From</Label>
                          <Select value={transferData.from} onValueChange={(v) => setTransferData({...transferData, from: v})}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>{warehouses.map((w: any) => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>To</Label>
                          <Select value={transferData.to} onValueChange={(v) => setTransferData({...transferData, to: v})}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>{warehouses.map((w: any) => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div>
                        <Label>Quantity</Label>
                        <Input type="number" value={transferData.qty} onChange={(e) => setTransferData({...transferData, qty: parseFloat(e.target.value)})} />
                      </div>
                      <div className="flex gap-2 pt-4">
                         <Button variant="outline" className="flex-1" onClick={() => setShowTransferModal(false)}>Cancel</Button>
                         <Button 
                           className="flex-1" 
                           onClick={() => transferMutation.mutate({
                             item: parseInt(transferData.item),
                             from_warehouse: parseInt(transferData.from),
                             to_warehouse: parseInt(transferData.to),
                             quantity: transferData.qty
                           })}
                           disabled={transferMutation.isPending}
                         >
                           Execute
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
