import { useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Filter,
  Download,
  Plus,
  Package,
  AlertTriangle,
  CheckCircle,
  ArrowUpDown,
  MoreHorizontal,
  Barcode,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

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

const inventoryData: InventoryItem[] = [
  { id: "1", name: "Refined Sugar", sku: "RM-SUG-001", category: "Raw Materials", currentStock: 15000, minStock: 5000, maxStock: 25000, unit: "kg", location: "Warehouse A", lastUpdated: "2 hours ago", status: "ok" },
  { id: "2", name: "Citric Acid", sku: "RM-CIT-001", category: "Raw Materials", currentStock: 800, minStock: 1000, maxStock: 5000, unit: "kg", location: "Warehouse A", lastUpdated: "1 day ago", status: "low" },
  { id: "3", name: "PET Bottles 500ml", sku: "PK-PET-500", category: "Packaging", currentStock: 2500, minStock: 10000, maxStock: 50000, unit: "units", location: "Warehouse B", lastUpdated: "5 hours ago", status: "critical" },
  { id: "4", name: "CO2 Cartridges", sku: "RM-CO2-001", category: "Raw Materials", currentStock: 450, minStock: 200, maxStock: 800, unit: "units", location: "Warehouse A", lastUpdated: "3 hours ago", status: "ok" },
  { id: "5", name: "Premium Cola 500ml", sku: "FG-COL-500", category: "Finished Goods", currentStock: 35000, minStock: 15000, maxStock: 100000, unit: "units", location: "Distribution Center", lastUpdated: "30 min ago", expiryDate: "2025-06-15", status: "ok" },
  { id: "6", name: "Orange Juice 1L", sku: "FG-ORJ-1000", category: "Finished Goods", currentStock: 12000, minStock: 8000, maxStock: 40000, unit: "units", location: "Distribution Center", lastUpdated: "1 hour ago", expiryDate: "2025-02-28", status: "ok" },
  { id: "7", name: "Natural Flavoring Extract", sku: "RM-FLV-001", category: "Raw Materials", currentStock: 120, minStock: 100, maxStock: 500, unit: "L", location: "Cold Storage", lastUpdated: "6 hours ago", status: "low" },
  { id: "8", name: "Aluminum Cans 330ml", sku: "PK-ALU-330", category: "Packaging", currentStock: 85000, minStock: 20000, maxStock: 80000, unit: "units", location: "Warehouse B", lastUpdated: "2 days ago", status: "overstocked" },
];

const categories = ["All", "Raw Materials", "Packaging", "Finished Goods"];

const statusConfig = {
  ok: { label: "In Stock", variant: "success" as const, icon: CheckCircle },
  low: { label: "Low Stock", variant: "warning" as const, icon: AlertTriangle },
  critical: { label: "Critical", variant: "destructive" as const, icon: AlertTriangle },
  overstocked: { label: "Overstocked", variant: "info" as const, icon: Package },
};

export default function Inventory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filteredItems = inventoryData.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const stats = {
    total: inventoryData.length,
    lowStock: inventoryData.filter((i) => i.status === "low").length,
    critical: inventoryData.filter((i) => i.status === "critical").length,
    overstocked: inventoryData.filter((i) => i.status === "overstocked").length,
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
            <Button variant="outline" size="sm">
              <Barcode className="mr-2 h-4 w-4" />
              Scan
            </Button>
            <Button variant="outline" size="sm">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            <Button variant="premium" size="sm">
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
                          </td>
                          <td>
                            <span className="text-sm text-muted-foreground">{item.lastUpdated}</span>
                          </td>
                          <td className="text-right">
                            <Button variant="ghost" size="icon-sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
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
    </MainLayout>
  );
}
