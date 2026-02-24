import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  Download,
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
  ShoppingCart,
  Loader2,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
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
import { getItems, getWarehouses, getStock, createItem, adjustStock, createWarehouse } from "@/lib/api";

interface Item {
  id: number;
  name: string;
  unit: string;
  category: "raw_material" | "finished_good" | "packaging" | "component";
}

interface Warehouse {
  id: number;
  name: string;
  location: string;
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
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddWarehouseModal, setShowAddWarehouseModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [newItem, setNewItem] = useState({
    name: "",
    unit: "bottle",
    category: "raw_material",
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

  // Mutations
  const addItemMutation = useMutation({
    mutationFn: createItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      toast.success("Item Added", { description: "New item has been added successfully" });
      setShowAddModal(false);
    },
    onError: (error: any) => {
      toast.error("Failed to add item", { description: error.response?.data?.detail || "Something went wrong" });
    }
  });

  const addWarehouseMutation = useMutation({
    mutationFn: createWarehouse,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success("Warehouse Added", { description: "New storage location created" });
      setShowAddWarehouseModal(false);
    },
    onError: (error: any) => {
      toast.error("Failed to add warehouse", { description: error.response?.data?.detail || "Something went wrong" });
    }
  });

  const adjustStockMutation = useMutation({
    mutationFn: adjustStock,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success("Stock Adjusted", { description: "Quantity has been updated" });
    },
    onError: (error: any) => {
      toast.error("Adjustment Failed", { description: error.response?.data?.detail || "Could not adjust stock" });
    }
  });

  // Derived Data
  const categories = ["All", "raw_material", "finished_good", "packaging", "component"];

  const inventoryData = useMemo(() => {
    return items.map((item: Item) => {
      const itemStock = stock.filter((s: Stock) => s.item === item.id);
      const totalQuantity = itemStock.reduce((acc: number, curr: Stock) => acc + curr.quantity, 0);
      
      // Stock logic (simplified since we don't have min/max from API)
      let status: "ok" | "low" | "critical" | "overstocked" = "ok";
      if (totalQuantity === 0) status = "critical";
      else if (totalQuantity < 10) status = "low";
      else if (totalQuantity > 1000) status = "overstocked";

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
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    const matchesStatus = filterStatus === "all" || item.status === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const stats = {
    total: items.length,
    lowStock: inventoryData.filter((i: any) => i.status === "low").length,
    critical: inventoryData.filter((i: any) => i.status === "critical").length,
    totalStock: stock.reduce((acc: number, curr: Stock) => acc + curr.quantity, 0),
  };

  const handleAddItem = () => {
    addItemMutation.mutate(newItem);
  };

  const handleAdjustStock = (itemId: number, warehouseId: number, adjustment: number) => {
    adjustStockMutation.mutate({ item: itemId, warehouse: warehouseId, quantity: adjustment });
  };


  return (
    <MainLayout title="Inventory Management" subtitle="Track raw materials, packaging, and finished goods">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Items", value: stats.total, icon: Package, variant: "default" as const },
            { label: "Low Stock Items", value: stats.lowStock, icon: AlertTriangle, variant: "warning" as const },
            { label: "Critical Items", value: stats.critical, icon: AlertTriangle, variant: "destructive" as const },
            { label: "Total Stock量", value: stats.totalStock, icon: Package, variant: "info" as const },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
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

        {/* Filters and Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-card/50"
              />
            </div>
            <div className="flex items-center gap-2">
              {categories.map((category) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => {}}>
              <Filter className="mr-2 h-4 w-4" />
              Filter
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowAddWarehouseModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New Warehouse
            </Button>
            <Button variant="premium" size="sm" onClick={() => setShowAddModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>
        </motion.div>

        {/* Inventory Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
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
                      <th>Last Updated</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(itemsLoading || stockLoading) ? (
                      <tr>
                        <td colSpan={7} className="text-center py-10">
                          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                          <p className="mt-2 text-muted-foreground">Loading inventory...</p>
                        </td>
                      </tr>
                    ) : filteredItems.map((item: any, index: number) => {
                      const StatusIcon = statusConfig[item.status].icon;
                      
                      return (
                        <motion.tr
                          key={item.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="group"
                        >
                          <td>
                            <div className="flex flex-col">
                              <span className="font-medium text-foreground">{item.name}</span>
                              <span className="text-xs text-muted-foreground">ID: {item.id}</span>
                            </div>
                          </td>
                          <td>
                            <Badge variant="glass">{item.category}</Badge>
                          </td>
                          <td>
                            <div className="w-40">
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="text-foreground font-medium">
                                  {item.totalQuantity.toLocaleString()} {item.unit}
                                </span>
                              </div>
                              {/* Simple Bar for stock */}
                              <Progress value={Math.min(100, item.totalQuantity)} className="h-2" />
                            </div>
                          </td>
                          <td>
                            <div className="text-sm text-muted-foreground space-y-1">
                              {item.warehouses.length > 0 ? item.warehouses.map((wh: any) => (
                                <div key={wh.id} className="flex justify-between gap-2">
                                  <span>{wh.warehouseName}:</span>
                                  <span className="font-medium">{wh.quantity}</span>
                                </div>
                              )) : <span>Not in any warehouse</span>}
                            </div>
                          </td>
                          <td>
                            <Badge variant={statusConfig[item.status].variant}>
                              <StatusIcon className="mr-1 h-3 w-3" />
                              {statusConfig[item.status].label}
                            </Badge>
                          </td>
                          <td>
                            <span className="text-sm text-muted-foreground">---</span>
                          </td>
                          <td className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon-sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => { setSelectedItem(item); setShowEditModal(true); }}>
                                  <Edit2 className="mr-2 h-4 w-4" />
                                  Edit Item
                                </DropdownMenuItem>
                                {warehouses.map((wh: Warehouse) => (
                                  <DropdownMenuItem key={wh.id} onClick={() => handleAdjustStock(item.id, wh.id, 10)}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Stock to {wh.name} (+10)
                                  </DropdownMenuItem>
                                ))}
                                {warehouses.map((wh: Warehouse) => (
                                  <DropdownMenuItem key={wh.id} onClick={() => handleAdjustStock(item.id, wh.id, -10)}>
                                    <RefreshCcw className="mr-2 h-4 w-4" />
                                    Remove Stock from {wh.name} (-10)
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Filter Modal */}
      <AnimatePresence>
        {showFilterModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            onClick={() => setShowFilterModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <Card variant="glass" className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Filter Inventory</h3>
                  <Button variant="ghost" size="icon-sm" onClick={() => setShowFilterModal(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <div>
                    <Label>Status</Label>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="ok">In Stock</SelectItem>
                        <SelectItem value="low">Low Stock</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                        <SelectItem value="overstocked">Overstocked</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button variant="outline" className="flex-1" onClick={() => { setFilterStatus("all"); setShowFilterModal(false); }}>
                      Clear Filters
                    </Button>
                    <Button className="flex-1" onClick={() => setShowFilterModal(false)}>
                      Apply Filters
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Item Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <Card variant="glass" className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Add New Item</h3>
                  <Button variant="ghost" size="icon-sm" onClick={() => setShowAddModal(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label>Item Name</Label>
                      <Input 
                        value={newItem.name} 
                        onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                        placeholder="Enter item name"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Category</Label>
                      <Select value={newItem.category} onValueChange={(v: any) => setNewItem({...newItem, category: v})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="raw_material">Raw Materials</SelectItem>
                          <SelectItem value="packaging">Packaging</SelectItem>
                          <SelectItem value="finished_good">Finished Goods</SelectItem>
                          <SelectItem value="component">Components</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Unit</Label>
                      <Select value={newItem.unit} onValueChange={(v) => setNewItem({...newItem, unit: v})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bottle">Bottle</SelectItem>
                          <SelectItem value="kg">Kilograms</SelectItem>
                          <SelectItem value="L">Liters</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button variant="outline" className="flex-1" onClick={() => setShowAddModal(false)}>
                      Cancel
                    </Button>
                    <Button className="flex-1" onClick={handleAddItem} disabled={addItemMutation.isPending}>
                      {addItemMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Add Item
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Item Modal */}
      <AnimatePresence>
        {showEditModal && selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            onClick={() => { setShowEditModal(false); setSelectedItem(null); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <Card variant="glass" className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Edit Item</h3>
                  <Button variant="ghost" size="icon-sm" onClick={() => { setShowEditModal(false); setSelectedItem(null); }}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label>Item Name</Label>
                      <Input 
                        value={selectedItem.name} 
                        onChange={(e) => setSelectedItem({...selectedItem, name: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Category</Label>
                      <Select value={selectedItem.category} onValueChange={(v: any) => setSelectedItem({...selectedItem, category: v})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="raw_material">Raw Materials</SelectItem>
                          <SelectItem value="packaging">Packaging</SelectItem>
                          <SelectItem value="finished_good">Finished Goods</SelectItem>
                          <SelectItem value="component">Components</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Unit</Label>
                      <Select value={selectedItem.unit} onValueChange={(v) => setSelectedItem({...selectedItem, unit: v})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bottle">Bottle</SelectItem>
                          <SelectItem value="kg">Kilograms</SelectItem>
                          <SelectItem value="L">Liters</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button variant="outline" className="flex-1" onClick={() => { setShowEditModal(false); setSelectedItem(null); }}>
                      Cancel
                    </Button>
                    <Button className="flex-1" onClick={() => setShowEditModal(false)}>
                      Close
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scan Modal */}
      <AnimatePresence>
        {showScanModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            onClick={() => { setShowScanModal(false); setSelectedItem(null); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <Card variant="glass" className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Barcode Scanner</h3>
                  <Button variant="ghost" size="icon-sm" onClick={() => { setShowScanModal(false); setSelectedItem(null); }}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                {!selectedItem ? (
                  <div className="text-center py-8">
                    <Barcode className="h-16 w-16 mx-auto text-primary animate-pulse mb-4" />
                    <p className="text-muted-foreground">Scanning barcode...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-muted/30">
                      <h4 className="font-semibold text-foreground">{selectedItem.name}</h4>
                      <p className="text-sm text-muted-foreground">{selectedItem.sku}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Current Stock</p>
                        <p className="font-semibold text-foreground">{selectedItem.currentStock.toLocaleString()} {selectedItem.unit}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Location</p>
                        <p className="font-semibold text-foreground">{selectedItem.location}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Status</p>
                        <Badge variant={statusConfig[selectedItem.status].variant}>
                          {statusConfig[selectedItem.status].label}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Category</p>
                        <p className="font-semibold text-foreground">{selectedItem.category}</p>
                      </div>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => { setShowScanModal(false); setShowEditModal(true); }}>
                        Edit Item
                      </Button>
                      <Button className="flex-1" onClick={() => { setShowScanModal(false); setSelectedItem(null); }}>
                        Close
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Add Warehouse Modal */}
      <AnimatePresence>
        {showAddWarehouseModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            onClick={() => setShowAddWarehouseModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <Card variant="glass" className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Create Warehouse</h3>
                  <Button variant="ghost" size="icon-sm" onClick={() => setShowAddWarehouseModal(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <div>
                    <Label>Warehouse Name</Label>
                    <Input 
                      value={newWarehouse.name} 
                      onChange={(e) => setNewWarehouse({...newWarehouse, name: e.target.value})}
                      placeholder="e.g., Central Silo"
                    />
                  </div>
                  <div>
                    <Label>Location</Label>
                    <Input 
                      value={newWarehouse.location} 
                      onChange={(e) => setNewWarehouse({...newWarehouse, location: e.target.value})}
                      placeholder="e.g., Zone A"
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button variant="outline" className="flex-1" onClick={() => setShowAddWarehouseModal(false)}>
                      Cancel
                    </Button>
                    <Button className="flex-1" onClick={() => addWarehouseMutation.mutate(newWarehouse)} disabled={addWarehouseMutation.isPending}>
                      {addWarehouseMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Create
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
