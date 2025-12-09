import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart,
  Building2,
  FileText,
  TrendingUp,
  Star,
  Plus,
  Search,
  Filter,
  Download,
  MoreHorizontal,
  CheckCircle,
  Clock,
  AlertTriangle,
  DollarSign,
  Calendar,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Edit2,
  Trash2,
  Eye,
  Send,
  Package,
  RefreshCcw,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Vendor {
  id: string;
  name: string;
  category: string;
  rating: number;
  onTimeDelivery: number;
  qualityScore: number;
  totalOrders: number;
  totalSpend: number;
  status: "active" | "pending" | "inactive";
  contact: { name: string; email: string; phone: string };
  address: string;
}

interface PurchaseOrder {
  id: string;
  vendorId: string;
  vendorName: string;
  items: { name: string; quantity: number; unitPrice: number }[];
  totalAmount: number;
  status: "draft" | "pending" | "approved" | "ordered" | "received" | "cancelled";
  createdDate: string;
  expectedDelivery: string;
  priority: "normal" | "high" | "urgent";
}

const vendorsData: Vendor[] = [
  { id: "V-001", name: "ChemSupply Co.", category: "Raw Materials", rating: 4.8, onTimeDelivery: 96, qualityScore: 98, totalOrders: 145, totalSpend: 285000, status: "active", contact: { name: "James Wilson", email: "j.wilson@chemsupply.com", phone: "+1-555-0201" }, address: "123 Chemical Ave, Industrial District" },
  { id: "V-002", name: "PackagingPro Inc.", category: "Packaging", rating: 4.6, onTimeDelivery: 94, qualityScore: 95, totalOrders: 89, totalSpend: 156000, status: "active", contact: { name: "Sarah Miller", email: "s.miller@packagingpro.com", phone: "+1-555-0202" }, address: "456 Packaging Blvd, Commerce Park" },
  { id: "V-003", name: "FlavorMasters Ltd.", category: "Raw Materials", rating: 4.9, onTimeDelivery: 98, qualityScore: 99, totalOrders: 67, totalSpend: 198000, status: "active", contact: { name: "Michael Chen", email: "m.chen@flavormasters.com", phone: "+1-555-0203" }, address: "789 Flavor Lane, Food Park" },
  { id: "V-004", name: "BottleCraft Corp.", category: "Packaging", rating: 4.3, onTimeDelivery: 88, qualityScore: 92, totalOrders: 45, totalSpend: 78000, status: "active", contact: { name: "Emily Brown", email: "e.brown@bottlecraft.com", phone: "+1-555-0204" }, address: "321 Glass Works, Manufacturing Zone" },
  { id: "V-005", name: "SweetSource Inc.", category: "Raw Materials", rating: 4.5, onTimeDelivery: 91, qualityScore: 94, totalOrders: 112, totalSpend: 345000, status: "active", contact: { name: "Robert Davis", email: "r.davis@sweetsource.com", phone: "+1-555-0205" }, address: "567 Sugar Mill Rd, Agricultural Area" },
  { id: "V-006", name: "EcoLabel Solutions", category: "Packaging", rating: 4.1, onTimeDelivery: 85, qualityScore: 90, totalOrders: 23, totalSpend: 34000, status: "pending", contact: { name: "Lisa Taylor", email: "l.taylor@ecolabel.com", phone: "+1-555-0206" }, address: "890 Green Way, Eco Park" },
];

const purchaseOrdersData: PurchaseOrder[] = [
  { id: "PO-2024-001", vendorId: "V-001", vendorName: "ChemSupply Co.", items: [{ name: "Citric Acid", quantity: 500, unitPrice: 5.50 }, { name: "Sodium Benzoate", quantity: 200, unitPrice: 8.25 }], totalAmount: 4400, status: "ordered", createdDate: "Dec 5, 2024", expectedDelivery: "Dec 12, 2024", priority: "normal" },
  { id: "PO-2024-002", vendorId: "V-002", vendorName: "PackagingPro Inc.", items: [{ name: "PET Bottles 500ml", quantity: 15000, unitPrice: 0.12 }], totalAmount: 1800, status: "pending", createdDate: "Dec 6, 2024", expectedDelivery: "Dec 15, 2024", priority: "high" },
  { id: "PO-2024-003", vendorId: "V-003", vendorName: "FlavorMasters Ltd.", items: [{ name: "Natural Flavoring Extract", quantity: 50, unitPrice: 45.00 }], totalAmount: 2250, status: "approved", createdDate: "Dec 7, 2024", expectedDelivery: "Dec 18, 2024", priority: "normal" },
  { id: "PO-2024-004", vendorId: "V-005", vendorName: "SweetSource Inc.", items: [{ name: "Refined Sugar", quantity: 10000, unitPrice: 0.85 }], totalAmount: 8500, status: "received", createdDate: "Dec 1, 2024", expectedDelivery: "Dec 8, 2024", priority: "urgent" },
  { id: "PO-2024-005", vendorId: "V-004", vendorName: "BottleCraft Corp.", items: [{ name: "Glass Bottles 750ml", quantity: 5000, unitPrice: 0.45 }], totalAmount: 2250, status: "draft", createdDate: "Dec 8, 2024", expectedDelivery: "Dec 20, 2024", priority: "normal" },
];

const statusConfig = {
  draft: { label: "Draft", color: "bg-muted text-muted-foreground" },
  pending: { label: "Pending Approval", color: "bg-warning/20 text-warning" },
  approved: { label: "Approved", color: "bg-success/20 text-success" },
  ordered: { label: "Ordered", color: "bg-info/20 text-info" },
  received: { label: "Received", color: "bg-success/20 text-success" },
  cancelled: { label: "Cancelled", color: "bg-destructive/20 text-destructive" },
};

const vendorStatusConfig = {
  active: { label: "Active", color: "bg-success/20 text-success" },
  pending: { label: "Pending Review", color: "bg-warning/20 text-warning" },
  inactive: { label: "Inactive", color: "bg-muted text-muted-foreground" },
};

export default function Procurement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"orders" | "vendors" | "analytics">("orders");
  const [purchaseOrders, setPurchaseOrders] = useState(purchaseOrdersData);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);

  const stats = {
    totalOrders: purchaseOrders.length,
    pendingApproval: purchaseOrders.filter((o) => o.status === "pending").length,
    totalSpend: purchaseOrders.reduce((sum, o) => sum + o.totalAmount, 0),
    activeVendors: vendorsData.filter((v) => v.status === "active").length,
  };

  const handleApproveOrder = (orderId: string) => {
    setPurchaseOrders(purchaseOrders.map(o => 
      o.id === orderId ? { ...o, status: "approved" as const } : o
    ));
    toast.success("Order Approved", {
      description: `Purchase order ${orderId} has been approved`,
    });
  };

  const handleSubmitOrder = (orderId: string) => {
    setPurchaseOrders(purchaseOrders.map(o => 
      o.id === orderId ? { ...o, status: "ordered" as const } : o
    ));
    toast.success("Order Submitted", {
      description: `Purchase order ${orderId} has been sent to vendor`,
    });
  };

  const handleReceiveOrder = (orderId: string) => {
    setPurchaseOrders(purchaseOrders.map(o => 
      o.id === orderId ? { ...o, status: "received" as const } : o
    ));
    toast.success("Order Received", {
      description: `Purchase order ${orderId} has been marked as received`,
    });
  };

  const filteredOrders = purchaseOrders.filter((order) =>
    order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.vendorName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredVendors = vendorsData.filter((vendor) =>
    vendor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    vendor.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <MainLayout title="Procurement" subtitle="Manage vendors, purchase orders, and supplier relationships">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Orders", value: stats.totalOrders, icon: FileText, color: "text-muted-foreground bg-muted/50" },
            { label: "Pending Approval", value: stats.pendingApproval, icon: Clock, color: "text-warning bg-warning/10" },
            { label: "Monthly Spend", value: `$${stats.totalSpend.toLocaleString()}`, icon: DollarSign, color: "text-primary bg-primary/10" },
            { label: "Active Vendors", value: stats.activeVendors, icon: Building2, color: "text-success bg-success/10" },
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
                  <div className={cn("rounded-xl p-3", stat.color)}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-2">
          {[
            { id: "orders", label: "Purchase Orders", icon: FileText },
            { id: "vendors", label: "Vendors", icon: Building2 },
            { id: "analytics", label: "Analytics", icon: TrendingUp },
          ].map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className="gap-2"
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </Button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* Purchase Orders Tab */}
          {activeTab === "orders" && (
            <motion.div
              key="orders"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="relative w-72">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search orders..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-card/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm">
                    <Filter className="mr-2 h-4 w-4" />
                    Filter
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </Button>
                  <Button variant="premium" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    New Order
                  </Button>
                </div>
              </div>

              <Card variant="glass">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Vendor</th>
                          <th>Items</th>
                          <th>Amount</th>
                          <th>Expected Delivery</th>
                          <th>Priority</th>
                          <th>Status</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((order, index) => (
                          <motion.tr
                            key={order.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                          >
                            <td>
                              <span className="font-medium text-foreground">{order.id}</span>
                            </td>
                            <td>
                              <div>
                                <span className="text-foreground">{order.vendorName}</span>
                                <span className="block text-xs text-muted-foreground">{order.vendorId}</span>
                              </div>
                            </td>
                            <td>
                              <div className="max-w-[200px]">
                                {order.items.map((item, i) => (
                                  <span key={i} className="text-sm text-muted-foreground">
                                    {item.name} ({item.quantity})
                                    {i < order.items.length - 1 && ", "}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="text-foreground font-medium">
                              ${order.totalAmount.toLocaleString()}
                            </td>
                            <td className="text-muted-foreground">{order.expectedDelivery}</td>
                            <td>
                              <Badge
                                variant={
                                  order.priority === "urgent" ? "destructive" :
                                  order.priority === "high" ? "warning" : "glass"
                                }
                              >
                                {order.priority.charAt(0).toUpperCase() + order.priority.slice(1)}
                              </Badge>
                            </td>
                            <td>
                              <Badge className={statusConfig[order.status].color}>
                                {statusConfig[order.status].label}
                              </Badge>
                            </td>
                            <td className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                {order.status === "pending" && (
                                  <Button
                                    variant="success"
                                    size="sm"
                                    onClick={() => handleApproveOrder(order.id)}
                                  >
                                    <CheckCircle className="mr-1 h-3 w-3" />
                                    Approve
                                  </Button>
                                )}
                                {order.status === "approved" && (
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => handleSubmitOrder(order.id)}
                                  >
                                    <Send className="mr-1 h-3 w-3" />
                                    Send
                                  </Button>
                                )}
                                {order.status === "ordered" && (
                                  <Button
                                    variant="success"
                                    size="sm"
                                    onClick={() => handleReceiveOrder(order.id)}
                                  >
                                    <Package className="mr-1 h-3 w-3" />
                                    Receive
                                  </Button>
                                )}
                                <Button variant="ghost" size="icon-sm">
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon-sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Vendors Tab */}
          {activeTab === "vendors" && (
            <motion.div
              key="vendors"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="relative w-72">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search vendors..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-card/50"
                  />
                </div>
                <Button variant="premium" size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Vendor
                </Button>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {filteredVendors.map((vendor, index) => (
                  <motion.div
                    key={vendor.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card 
                      variant="glass" 
                      className="p-4 cursor-pointer hover:border-primary/30 transition-all"
                      onClick={() => setSelectedVendor(vendor)}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                            <Building2 className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-foreground">{vendor.name}</h4>
                            <div className="flex items-center gap-2">
                              <Badge variant="glass">{vendor.category}</Badge>
                              <Badge className={vendorStatusConfig[vendor.status].color}>
                                {vendorStatusConfig[vendor.status].label}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 text-primary fill-primary" />
                          <span className="font-semibold text-foreground">{vendor.rating}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 mb-4">
                        <div>
                          <p className="text-xs text-muted-foreground">On-Time Delivery</p>
                          <p className="text-sm font-semibold text-foreground">{vendor.onTimeDelivery}%</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Quality Score</p>
                          <p className="text-sm font-semibold text-foreground">{vendor.qualityScore}%</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Total Orders</p>
                          <p className="text-sm font-semibold text-foreground">{vendor.totalOrders}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-border">
                        <div className="text-sm text-muted-foreground">
                          Total spend: <span className="text-foreground font-medium">${vendor.totalSpend.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="icon-sm">
                            <Phone className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon-sm">
                            <Mail className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon-sm">
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Analytics Tab */}
          {activeTab === "analytics" && (
            <motion.div
              key="analytics"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid gap-4 lg:grid-cols-2"
            >
              {/* Spend by Category */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Spend by Category</h4>
                <div className="space-y-4">
                  {[
                    { category: "Raw Materials", amount: 828000, percent: 65 },
                    { category: "Packaging", amount: 268000, percent: 25 },
                    { category: "Equipment", amount: 85000, percent: 8 },
                    { category: "Services", amount: 19000, percent: 2 },
                  ].map((item) => (
                    <div key={item.category}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-foreground">{item.category}</span>
                        <span className="text-muted-foreground">${item.amount.toLocaleString()}</span>
                      </div>
                      <Progress value={item.percent} className="h-2" />
                    </div>
                  ))}
                </div>
              </Card>

              {/* Top Vendors */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Top Vendors by Spend</h4>
                <div className="space-y-3">
                  {vendorsData
                    .sort((a, b) => b.totalSpend - a.totalSpend)
                    .slice(0, 5)
                    .map((vendor, i) => (
                      <div key={vendor.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-muted-foreground w-6">{i + 1}</span>
                          <span className="text-sm text-foreground">{vendor.name}</span>
                        </div>
                        <span className="text-sm font-medium text-foreground">
                          ${vendor.totalSpend.toLocaleString()}
                        </span>
                      </div>
                    ))}
                </div>
              </Card>

              {/* Order Trends */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Monthly Order Trends</h4>
                <div className="h-48 flex items-end justify-between gap-2">
                  {["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => {
                    const heights = [60, 75, 55, 80, 90, 85];
                    return (
                      <div key={month} className="flex-1 flex flex-col items-center gap-2">
                        <div 
                          className="w-full bg-primary/20 rounded-t-lg transition-all hover:bg-primary/30"
                          style={{ height: `${heights[i]}%` }}
                        />
                        <span className="text-xs text-muted-foreground">{month}</span>
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* Savings Summary */}
              <Card variant="glass" className="p-6">
                <h4 className="font-semibold text-foreground mb-4">Cost Savings</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-success/10 border border-success/20">
                    <p className="text-2xl font-bold text-success">$45,200</p>
                    <p className="text-sm text-muted-foreground">Bulk order discounts</p>
                  </div>
                  <div className="p-4 rounded-lg bg-info/10 border border-info/20">
                    <p className="text-2xl font-bold text-info">$12,800</p>
                    <p className="text-sm text-muted-foreground">Early payment savings</p>
                  </div>
                  <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
                    <p className="text-2xl font-bold text-primary">$8,500</p>
                    <p className="text-sm text-muted-foreground">Vendor negotiations</p>
                  </div>
                  <div className="p-4 rounded-lg bg-warning/10 border border-warning/20">
                    <p className="text-2xl font-bold text-warning">3.2%</p>
                    <p className="text-sm text-muted-foreground">Overall savings rate</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Vendor Detail Modal */}
        <AnimatePresence>
          {selectedVendor && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setSelectedVendor(null)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-lg mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                <Card variant="glass" className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-8 w-8 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-foreground">{selectedVendor.name}</h3>
                        <Badge className={vendorStatusConfig[selectedVendor.status].color}>
                          {vendorStatusConfig[selectedVendor.status].label}
                        </Badge>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={() => setSelectedVendor(null)}>
                      <RefreshCcw className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Contact Person</p>
                      <p className="text-sm text-foreground">{selectedVendor.contact.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Category</p>
                      <p className="text-sm text-foreground">{selectedVendor.category}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Email</p>
                      <p className="text-sm text-foreground">{selectedVendor.contact.email}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Phone</p>
                      <p className="text-sm text-foreground">{selectedVendor.contact.phone}</p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <p className="text-xs text-muted-foreground mb-1">Address</p>
                    <p className="text-sm text-foreground">{selectedVendor.address}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-4 p-4 rounded-lg bg-muted/30">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">{selectedVendor.rating}</p>
                      <p className="text-xs text-muted-foreground">Rating</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">{selectedVendor.onTimeDelivery}%</p>
                      <p className="text-xs text-muted-foreground">On-Time</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-foreground">{selectedVendor.qualityScore}%</p>
                      <p className="text-xs text-muted-foreground">Quality</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-4 border-t border-border">
                    <Button variant="outline" className="flex-1">
                      <FileText className="mr-2 h-4 w-4" />
                      View Orders
                    </Button>
                    <Button variant="default" className="flex-1">
                      <Plus className="mr-2 h-4 w-4" />
                      New Order
                    </Button>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}
