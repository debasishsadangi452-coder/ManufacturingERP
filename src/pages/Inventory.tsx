import { useState } from "react";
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
  Brain,
  Sparkles,
  TrendingDown,
  ArrowUpRight,
} from "lucide-react";
import { useAI } from "@/contexts/AIContext";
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

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unit: string;
  location: string;
  lastUpdated: string;
  expiryDate?: string;
  status: "ok" | "low" | "critical" | "overstocked";
}

const initialInventoryData: InventoryItem[] = [
  { id: "1", name: "Premium Wheat Flour", sku: "RM-FLR-001", category: "Raw Materials", currentStock: 15000, minStock: 5000, maxStock: 25000, unit: "kg", location: "Warehouse A", lastUpdated: "2 hours ago", status: "ok" },
  { id: "2", name: "Kansui (Alkaline Water)", sku: "RM-KAN-001", category: "Raw Materials", currentStock: 800, minStock: 1000, maxStock: 5000, unit: "L", location: "Warehouse A", lastUpdated: "1 day ago", status: "low" },
  { id: "3", name: "Plastic Packaging Film", sku: "PK-FLM-500", category: "Packaging", currentStock: 2500, minStock: 10000, maxStock: 50000, unit: "rolls", location: "Warehouse B", lastUpdated: "5 hours ago", status: "critical" },
  { id: "4", name: "Cardboard Outer Boxes", sku: "PK-BOX-001", category: "Packaging", currentStock: 450, minStock: 200, maxStock: 800, unit: "units", location: "Warehouse B", lastUpdated: "3 hours ago", status: "ok" },
  { id: "5", name: "Instant Ramen (Chicken)", sku: "FG-RMN-CHX", category: "Finished Goods", currentStock: 35000, minStock: 15000, maxStock: 100000, unit: "packs", location: "Distribution Center", lastUpdated: "30 min ago", expiryDate: "2025-12-15", status: "ok" },
  { id: "6", name: "Yakisoba Noodles 1kg", sku: "FG-YKI-1000", category: "Finished Goods", currentStock: 12000, minStock: 8000, maxStock: 40000, unit: "packs", location: "Distribution Center", lastUpdated: "1 hour ago", expiryDate: "2025-06-28", status: "ok" },
  { id: "7", name: "Seasoning Oil Extract", sku: "RM-OIL-001", category: "Raw Materials", currentStock: 120, minStock: 100, maxStock: 500, unit: "L", location: "Cold Storage", lastUpdated: "6 hours ago", status: "low" },
  { id: "8", name: "Plastic Trays (Bulk)", sku: "PK-TRY-001", category: "Packaging", currentStock: 85000, minStock: 20000, maxStock: 80000, unit: "units", location: "Warehouse B", lastUpdated: "2 days ago", status: "overstocked" },
  { id: "9", name: "Wheat Noodles (Raw)", sku: "RM-NOD-001", category: "Raw Materials", currentStock: 1500, minStock: 1000, maxStock: 5000, unit: "kg", location: "Warehouse A", lastUpdated: "Just now", status: "ok" },
];

const categories = ["All", "Raw Materials", "Packaging", "Finished Goods"];
const locations = ["Warehouse A", "Warehouse B", "Distribution Center", "Cold Storage"];

const statusConfig = {
  ok: { label: "In Stock", variant: "success" as const, icon: CheckCircle },
  low: { label: "Low Stock", variant: "warning" as const, icon: AlertTriangle },
  critical: { label: "Critical", variant: "destructive" as const, icon: AlertTriangle },
  overstocked: { label: "Overstocked", variant: "info" as const, icon: Package },
};

export default function Inventory() {
  const [inventoryData, setInventoryData] = useState(initialInventoryData);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const { applyStockRecommendations } = useAI();
  const [showAIInsights, setShowAIInsights] = useState(false);

  const aiRecommendations = {
    "2": { min: 1200, max: 6000, reason: "Increasing demand for Kansui in upcoming Miso production" },
    "3": { min: 15000, max: 60000, reason: "Packaging lead times are increasing" },
    "7": { min: 150, max: 700, reason: "Global seasoning price fluctuation predicted" },
  };
  const [newItem, setNewItem] = useState({
    name: "",
    sku: "",
    category: "Raw Materials",
    currentStock: 0,
    minStock: 0,
    maxStock: 0,
    unit: "units",
    location: "Warehouse A",
  });

  const filteredItems = inventoryData.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    const matchesStatus = filterStatus === "all" || item.status === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const stats = {
    total: inventoryData.length,
    lowStock: inventoryData.filter((i) => i.status === "low").length,
    critical: inventoryData.filter((i) => i.status === "critical").length,
    overstocked: inventoryData.filter((i) => i.status === "overstocked").length,
  };

  const handleExport = () => {
    const csvContent = [
      ["Name", "SKU", "Category", "Current Stock", "Min Stock", "Max Stock", "Unit", "Location", "Status"],
      ...inventoryData.map(item => [
        item.name, item.sku, item.category, item.currentStock, item.minStock, item.maxStock, item.unit, item.location, item.status
      ])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "inventory_export.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export Complete", { description: "Inventory data exported to CSV" });
  };

  const handleScan = () => {
    setShowScanModal(true);
    setTimeout(() => {
      const randomItem = inventoryData[Math.floor(Math.random() * inventoryData.length)];
      setSelectedItem(randomItem);
      toast.success("Item Scanned", { description: `Found: ${randomItem.name}` });
    }, 1500);
  };

  const handleAddItem = () => {
    const id = (inventoryData.length + 1).toString();
    const status = newItem.currentStock < newItem.minStock ? "critical" :
      newItem.currentStock < newItem.minStock * 1.2 ? "low" :
        newItem.currentStock > newItem.maxStock ? "overstocked" : "ok";

    const item: InventoryItem = {
      ...newItem,
      id,
      lastUpdated: "Just now",
      status,
    };

    setInventoryData([...inventoryData, item]);
    setShowAddModal(false);
    setNewItem({
      name: "",
      sku: "",
      category: "Raw Materials",
      currentStock: 0,
      minStock: 0,
      maxStock: 0,
      unit: "units",
      location: "Warehouse A",
    });
    toast.success("Item Added", { description: `${item.name} has been added to inventory` });
  };

  const handleEditItem = () => {
    if (!selectedItem) return;

    const status = selectedItem.currentStock < selectedItem.minStock ? "critical" :
      selectedItem.currentStock < selectedItem.minStock * 1.2 ? "low" :
        selectedItem.currentStock > selectedItem.maxStock ? "overstocked" : "ok";

    setInventoryData(inventoryData.map(item =>
      item.id === selectedItem.id ? { ...selectedItem, status, lastUpdated: "Just now" } : item
    ));
    setShowEditModal(false);
    setSelectedItem(null);
    toast.success("Item Updated", { description: "Inventory item has been updated" });
  };

  const handleDeleteItem = (item: InventoryItem) => {
    setInventoryData(inventoryData.filter(i => i.id !== item.id));
    toast.success("Item Deleted", { description: `${item.name} has been removed` });
  };

  const handleReorder = (item: InventoryItem) => {
    const reorderQty = item.maxStock - item.currentStock;
    toast.success("Reorder Initiated", {
      description: `Purchase order created for ${reorderQty.toLocaleString()} ${item.unit} of ${item.name}`
    });
  };

  const handleAdjustStock = (item: InventoryItem, adjustment: number) => {
    const newStock = Math.max(0, item.currentStock + adjustment);
    const status = newStock < item.minStock ? "critical" :
      newStock < item.minStock * 1.2 ? "low" :
        newStock > item.maxStock ? "overstocked" : "ok";

    setInventoryData(inventoryData.map(i =>
      i.id === item.id ? { ...i, currentStock: newStock, status, lastUpdated: "Just now" } : i
    ));
    toast.success("Stock Adjusted", {
      description: `${item.name} stock ${adjustment > 0 ? 'increased' : 'decreased'} by ${Math.abs(adjustment)}`
    });
  };

  return (
    <MainLayout title="Inventory Management" subtitle="Track raw materials, packaging, and finished goods">
      <div className="space-y-6">
        {/* AI Insight Banner */}
        <AnimatePresence>
          {showAIInsights && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="border-info/20 bg-info/5 mb-6 overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-info/20 flex items-center justify-center">
                        <Sparkles className="h-5 w-5 text-info" />
                      </div>
                      <div>
                        <p className="font-semibold text-info">Predictive Stock Recommendations</p>
                        <p className="text-xs text-muted-foreground">AI has identified 3 items with suboptimal safety stock levels based on upcoming demand forecasts.</p>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto mt-4 sm:mt-0">
                      <Button variant="ghost" size="sm" className="w-full sm:w-auto" onClick={() => setShowAIInsights(false)}>Dismiss</Button>
                      <Button variant="default" size="sm" className="w-full sm:w-auto bg-info hover:bg-info/90 text-info-foreground border-none" onClick={() => { applyStockRecommendations(); setShowAIInsights(false); }}>
                        Apply All Recommendations
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Items", value: stats.total, icon: Package, variant: "default" as const },
            { label: "Low Stock Items", value: stats.lowStock, icon: AlertTriangle, variant: "warning" as const },
            { label: "Critical Items", value: stats.critical, icon: AlertTriangle, variant: "destructive" as const },
            { label: "Overstocked", value: stats.overstocked, icon: Package, variant: "info" as const },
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
          className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4"
        >
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
            <div className="relative w-full lg:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-card/50 w-full"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
              {categories.map((category) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "default" : "outline"}
                  size="sm"
                  className="shrink-0"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="flex-1 sm:flex-none" onClick={() => setShowFilterModal(true)}>
              <Filter className="mr-2 h-4 w-4" />
              Filter
            </Button>
            <Button variant="outline" size="sm" className="flex-1 sm:flex-none" onClick={handleScan}>
              <Barcode className="mr-2 h-4 w-4" />
              Scan
            </Button>
            <Button variant="outline" size="sm" className="flex-1 sm:flex-none" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            <Button variant="premium" size="sm" className="w-full sm:w-auto" onClick={() => setShowAddModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
            <Button
              variant="outline"
              size="sm"
              className={cn("w-full sm:w-auto border-info/50 text-info hover:bg-info/5", showAIInsights && "bg-info/10")}
              onClick={() => setShowAIInsights(!showAIInsights)}
            >
              <Brain className="mr-2 h-4 w-4" />
              AI Insights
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
                    {filteredItems.map((item, index) => {
                      const stockPercentage = (item.currentStock / item.maxStock) * 100;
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
                              <span className="text-xs text-muted-foreground">{item.sku}</span>
                            </div>
                          </td>
                          <td>
                            <Badge variant="glass">{item.category}</Badge>
                          </td>
                          <td>
                            <div className="w-40">
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="text-muted-foreground">
                                  {item.currentStock.toLocaleString()} {item.unit}
                                </span>
                                <span className="text-foreground font-medium">
                                  {Math.round(stockPercentage)}%
                                </span>
                              </div>
                              <Progress
                                value={stockPercentage}
                                className={cn(
                                  "h-2",
                                  item.status === "critical" && "[&>div]:bg-destructive",
                                  item.status === "low" && "[&>div]:bg-warning",
                                  item.status === "overstocked" && "[&>div]:bg-info"
                                )}
                              />
                              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                                <span>Min: {item.minStock.toLocaleString()}</span>
                                <span>Max: {item.maxStock.toLocaleString()}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="text-sm text-muted-foreground">{item.location}</span>
                          </td>
                          <td>
                            <Badge variant={statusConfig[item.status].variant}>
                              <StatusIcon className="mr-1 h-3 w-3" />
                              {statusConfig[item.status].label}
                            </Badge>
                            {aiRecommendations[item.id as keyof typeof aiRecommendations] && (
                              <div className="mt-1">
                                <Badge variant="outline" className="text-[10px] py-0 border-info/30 text-info bg-info/5 cursor-help" title={aiRecommendations[item.id as keyof typeof aiRecommendations].reason}>
                                  <ArrowUpRight className="h-2 w-2 mr-1" /> AI ADVICE
                                </Badge>
                              </div>
                            )}
                          </td>
                          <td>
                            <span className="text-sm text-muted-foreground">{item.lastUpdated}</span>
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
                                <DropdownMenuItem onClick={() => handleAdjustStock(item, 100)}>
                                  <Plus className="mr-2 h-4 w-4" />
                                  Add Stock (+100)
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleAdjustStock(item, -100)}>
                                  <RefreshCcw className="mr-2 h-4 w-4" />
                                  Remove Stock (-100)
                                </DropdownMenuItem>
                                {(item.status === "low" || item.status === "critical") && (
                                  <DropdownMenuItem onClick={() => handleReorder(item)}>
                                    <ShoppingCart className="mr-2 h-4 w-4" />
                                    Create Reorder
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem onClick={() => handleDeleteItem(item)} className="text-destructive">
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete Item
                                </DropdownMenuItem>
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
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Item Name</Label>
                      <Input
                        value={newItem.name}
                        onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                        placeholder="Enter item name"
                      />
                    </div>
                    <div>
                      <Label>SKU</Label>
                      <Input
                        value={newItem.sku}
                        onChange={(e) => setNewItem({ ...newItem, sku: e.target.value })}
                        placeholder="e.g., RM-XXX-001"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Category</Label>
                      <Select value={newItem.category} onValueChange={(v) => setNewItem({ ...newItem, category: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Raw Materials">Raw Materials</SelectItem>
                          <SelectItem value="Packaging">Packaging</SelectItem>
                          <SelectItem value="Finished Goods">Finished Goods</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Location</Label>
                      <Select value={newItem.location} onValueChange={(v) => setNewItem({ ...newItem, location: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {locations.map(loc => (
                            <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Current Stock</Label>
                      <Input
                        type="number"
                        value={newItem.currentStock}
                        onChange={(e) => setNewItem({ ...newItem, currentStock: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div>
                      <Label>Unit</Label>
                      <Select value={newItem.unit} onValueChange={(v) => setNewItem({ ...newItem, unit: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="units">Units</SelectItem>
                          <SelectItem value="kg">Kilograms</SelectItem>
                          <SelectItem value="L">Liters</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Min Stock</Label>
                      <Input
                        type="number"
                        value={newItem.minStock}
                        onChange={(e) => setNewItem({ ...newItem, minStock: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div>
                      <Label>Max Stock</Label>
                      <Input
                        type="number"
                        value={newItem.maxStock}
                        onChange={(e) => setNewItem({ ...newItem, maxStock: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button variant="outline" className="flex-1" onClick={() => setShowAddModal(false)}>
                      Cancel
                    </Button>
                    <Button className="flex-1" onClick={handleAddItem}>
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
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Item Name</Label>
                      <Input
                        value={selectedItem.name}
                        onChange={(e) => setSelectedItem({ ...selectedItem, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>SKU</Label>
                      <Input
                        value={selectedItem.sku}
                        onChange={(e) => setSelectedItem({ ...selectedItem, sku: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Category</Label>
                      <Select value={selectedItem.category} onValueChange={(v) => setSelectedItem({ ...selectedItem, category: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Raw Materials">Raw Materials</SelectItem>
                          <SelectItem value="Packaging">Packaging</SelectItem>
                          <SelectItem value="Finished Goods">Finished Goods</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Location</Label>
                      <Select value={selectedItem.location} onValueChange={(v) => setSelectedItem({ ...selectedItem, location: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {locations.map(loc => (
                            <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Current Stock</Label>
                      <Input
                        type="number"
                        value={selectedItem.currentStock}
                        onChange={(e) => setSelectedItem({ ...selectedItem, currentStock: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div>
                      <Label>Min Stock</Label>
                      <Input
                        type="number"
                        value={selectedItem.minStock}
                        onChange={(e) => setSelectedItem({ ...selectedItem, minStock: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div>
                      <Label>Max Stock</Label>
                      <Input
                        type="number"
                        value={selectedItem.maxStock}
                        onChange={(e) => setSelectedItem({ ...selectedItem, maxStock: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button variant="outline" className="flex-1" onClick={() => { setShowEditModal(false); setSelectedItem(null); }}>
                      Cancel
                    </Button>
                    <Button className="flex-1" onClick={handleEditItem}>
                      Save Changes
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
    </MainLayout>
  );
}
