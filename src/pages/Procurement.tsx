import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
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
  CheckCircle,
  Clock,
  AlertTriangle,
  DollarSign,
  Phone,
  Mail,
  Eye,
  Send,
  Package,
  RefreshCcw,
  X,
  ExternalLink,
  Info,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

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

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { getVendors, getPurchaseOrders, createVendor, createPurchaseOrder, getItems, getWarehouses, getVendorPrices, createVendorPrice, updateVendorPrice, deleteVendorPrice } from "@/lib/api";
import { Tag, Pencil, Trash2 } from "lucide-react";

export default function Procurement() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"orders" | "vendors" | "prices" | "analytics">("orders");
  const [selectedVendor, setSelectedVendor] = useState<any | null>(null);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [showNewVendorModal, setShowNewVendorModal] = useState(false);
  const [showViewOrderModal, setShowViewOrderModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [newOrder, setNewOrder] = useState({
    vendor: "",
    priority: "normal" as "normal" | "high" | "urgent",
    expected_delivery: "",
    items: [] as { item: string; quantity: number; unit_price: number }[],
  });
  const [newItem, setNewItem] = useState({ item: "", quantity: 0, unit_price: 0 });
  // Price catalog state
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [editingPrice, setEditingPrice] = useState<any | null>(null);
  const [priceForm, setPriceForm] = useState({ vendor: "", item: "", unit_price: "", currency: "USD", min_order_qty: "1", lead_time_days: "7", notes: "" });
  const [newVendor, setNewVendor] = useState({
    name: "",
    category: "raw_material",
    email: "",
    phone: "",
    address: "",
  });

  // Queries
  const { data: vendors = [], isLoading: vendorsLoading } = useQuery({
    queryKey: ['vendors'],
    queryFn: async () => (await getVendors()).data
  });

  const { data: purchaseOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['purchase-orders'],
    queryFn: async () => (await getPurchaseOrders()).data
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ['department-budgets'],
    queryFn: async () => (await api.get('/api/finance/budgets/')).data
  });

  // Find the budget for this department (Procurement/Inventory)
  const currentBudget = budgets.find((b: any) => 
    b.department === 'inventory' || b.department === 'procurement'
  );

  const { data: items = [] } = useQuery({
    queryKey: ['items'],
    queryFn: async () => (await getItems()).data
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => (await getWarehouses()).data
  });

  const { data: vendorPrices = [], refetch: refetchPrices } = useQuery({
    queryKey: ['vendor-prices'],
    queryFn: async () => (await getVendorPrices()).data
  });

  // Helper: get catalogued price for a vendor+item pair
  const getCatalogPrice = (vendorId: string, itemId: string): number => {
    const match = vendorPrices.find((p: any) =>
      p.vendor.toString() === vendorId && p.item.toString() === itemId && p.is_active
    );
    return match ? parseFloat(match.unit_price) : 0;
  };

  // Order line total
  const orderTotal = newOrder.items.reduce((sum, it) => sum + it.quantity * it.unit_price, 0);

  // Mutations
  const createVendorMutation = useMutation({
    mutationFn: createVendor,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      toast.success("Vendor Added");
      setShowNewVendorModal(false);
    }
  });

  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      const { items: orderItems, ...poData } = orderData;
      const poResponse = await createPurchaseOrder(poData);
      const poId = poResponse.data.id;
      // Create items WITH unit_price — backend auto-recalculates PO total
      for (const item of orderItems) {
        await api.post('/api/procurement/purchase-order-items/', {
          purchase_order: poId,
          item: parseInt(item.item),
          quantity: item.quantity,
          unit_price: item.unit_price,
        });
      }
      
      // Auto request approval after items are added and total is recalculated
      const approvalResponse = await api.post(`/api/procurement/purchase-orders/${poId}/request_approval/`);
      return { po: poResponse.data, approval: approvalResponse.data };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      
      if (data.approval?.status === "approved") {
        toast.success("Order Created & Auto-Approved", { description: "Order approved based on your limit." });
      } else {
        toast.success("Order Created", { description: "Order has been sent to the admin for approval." });
      }
      
      setShowNewOrderModal(false);
      setNewOrder({ vendor: "", priority: "normal", expected_delivery: "", items: [] });
      setNewItem({ item: "", quantity: 0, unit_price: 0 });
    },
    onError: (error: any) => {
      toast.error("Failed to create order", { description: error.message || "An error occurred." });
    }
  });

  // Price catalog mutations
  const savePriceMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingPrice?.id) {
        return (await updateVendorPrice(editingPrice.id, data)).data;
      }
      return (await createVendorPrice(data)).data;
    },
    onSuccess: () => {
      refetchPrices();
      queryClient.invalidateQueries({ queryKey: ['vendor-prices'] });
      toast.success(editingPrice?.id ? "Price updated" : "Price added to catalog");
      setShowPriceModal(false);
      setEditingPrice(null);
      setPriceForm({ vendor: "", item: "", unit_price: "", currency: "USD", min_order_qty: "1", lead_time_days: "7", notes: "" });
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || "Failed to save price")
  });

  const deletePriceMutation = useMutation({
    mutationFn: (id: number) => deleteVendorPrice(id),
    onSuccess: () => { refetchPrices(); toast.success("Price removed from catalog"); }
  });

  const handleSavePrice = () => {
    if (!priceForm.vendor || !priceForm.item || !priceForm.unit_price) {
      toast.error("Vendor, Item and Unit Price are required");
      return;
    }
    savePriceMutation.mutate({
      vendor: parseInt(priceForm.vendor),
      item: parseInt(priceForm.item),
      unit_price: parseFloat(priceForm.unit_price),
      currency: priceForm.currency,
      min_order_qty: parseFloat(priceForm.min_order_qty),
      lead_time_days: parseInt(priceForm.lead_time_days),
      notes: priceForm.notes,
    });
  };

  const handleApproveOrder = async (orderId: number) => {
    try {
      await api.patch(`/api/procurement/purchase-orders/${orderId}/`, { status: "approved" });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success("Order Approved");
    } catch (error) {
       toast.error("Failed to approve order");
    }
  };

  const handleRequestApproval = async (orderId: number) => {
    try {
      const response = await api.post(`/api/procurement/purchase-orders/${orderId}/request_approval/`);
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      if (response.data.status === "approved") {
        toast.success("Order Auto-Approved", { description: response.data.message });
      } else {
        toast.info("Approval Requested", { description: response.data.message });
      }
    } catch (error) {
       toast.error("Failed to request approval");
    }
  };

  const handleSubmitOrder = async (orderId: number) => {
     try {
      await api.patch(`/api/procurement/purchase-orders/${orderId}/`, { status: "ordered" });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success("Order Submitted");
    } catch (error) {
       toast.error("Failed to submit order");
    }
  };

  const handleReceiveOrder = async () => {
     if (!selectedWarehouse || !selectedOrder) {
       toast.error("Please select a warehouse");
       return;
     }
     try {
      await api.post(`/api/procurement/goods-receipts/`, {
        purchase_order: selectedOrder.id,
        warehouse: parseInt(selectedWarehouse)
      });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      toast.success("Goods Received", { description: "Inventory has been updated."});
      setShowReceiveModal(false);
      setSelectedOrder(null);
    } catch (error) {
       toast.error("Failed to receive goods");
    }
  };

  const handleCancelOrder = async (orderId: number) => {
     try {
      await api.patch(`/api/procurement/purchase-orders/${orderId}/`, { status: "cancelled" });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success("Order Cancelled");
    } catch (error) {
       toast.error("Failed to cancel order");
    }
  };

  const handleExport = () => {
    const csvContent = [
      ["Order ID", "Vendor", "Total Amount", "Status", "Priority", "Expected Delivery"],
      ...purchaseOrders.map((o: any) => [o.id, vendors.find((v: any) => v.id === o.vendor)?.name || "Unknown", o.total_amount, o.status, o.priority, o.expected_delivery])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "purchase_orders.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export Complete");
  };

  const handleCreateOrder = () => {
    if (!newOrder.vendor) {
      toast.error("Please select a vendor");
      return;
    }

    // Auto-add current item if it's filled but not yet in the list
    const finalItems = [...newOrder.items];
    if (newItem.item && newItem.quantity > 0) {
      // Avoid duplicate adding if already in list (optional but safer)
      const alreadyExists = finalItems.some(it => it.item === newItem.item && it.quantity === newItem.quantity);
      if (!alreadyExists) {
        finalItems.push(newItem);
      }
    }

    if (finalItems.length === 0) {
      toast.error("Please add at least one item using the '+' button");
      return;
    }
    createOrderMutation.mutate({ ...newOrder, items: finalItems });
  };

  const handleCreateVendor = () => {
    if (!newVendor.name) {
      toast.error("Please enter vendor name");
      return;
    }
    createVendorMutation.mutate(newVendor);
  };

  const stats = {
    totalOrders: purchaseOrders.length,
    pendingApproval: purchaseOrders.filter((o: any) => o.status === "pending").length,
    totalSpend: purchaseOrders.reduce((sum: number, o: any) => sum + parseFloat(o.total_amount || 0), 0),
    activeVendors: vendors.length,
  };

  const filteredOrders = purchaseOrders.filter((order: any) => {
    const vendor = vendors.find((v: any) => v.id === order.vendor);
    const vendorName = vendor?.name || "";
    const matchesSearch = order.id.toString().includes(searchQuery) ||
                         vendorName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === "all" || order.status === filterStatus;
    const matchesPriority = filterPriority === "all" || order.priority === filterPriority;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const filteredVendors = vendors.filter((vendor: any) =>
    vendor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    vendor.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <MainLayout title="Procurement" subtitle="Manage vendors, purchase orders, and supplier relationships">
      <div className="space-y-6">
        {/* Department Budget Status */}
        {currentBudget ? (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-2xl bg-primary/5 border border-primary/20 backdrop-blur-sm"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/20">
                  <DollarSign className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {currentBudget.period_label} Budget Status 
                    <span className="ml-2 text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                      {currentBudget.department}
                    </span>
                  </h3>
                  <p className="text-xs text-muted-foreground">Manage order procurement within your allocated monthly limit</p>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-6">
                {user?.auto_approve_limit > 0 && (
                  <>
                    <div className="space-y-1">
                      <p className="text-[10px] font-medium text-primary uppercase">Your Approval Limit</p>
                      <div className="flex items-center gap-1.5">
                        <p className="text-lg font-bold text-primary">${user.auto_approve_limit.toLocaleString()}</p>
                        <Badge variant="glass" className="h-5 text-[9px] px-1 bg-primary/20 text-primary border-none">AUTO-APPROVE</Badge>
                      </div>
                    </div>
                    <div className="h-8 w-[1px] bg-border hidden md:block" />
                  </>
                )}
                <div className="space-y-1">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase">Total Budget</p>
                  <p className="text-lg font-bold text-foreground">${currentBudget.total_budget.toLocaleString()}</p>
                </div>
                <div className="h-8 w-[1px] bg-border hidden md:block" />
                <div className="space-y-1">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase">Utilized</p>
                  <p className="text-lg font-bold text-warning">${currentBudget.spent.toLocaleString()}</p>
                </div>
                <div className="h-8 w-[1px] bg-border hidden md:block" />
                <div className="space-y-1">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase">Available Balance</p>
                  <div className="flex items-center gap-2">
                    <p className="text-lg font-bold text-success">${currentBudget.remaining.toLocaleString()}</p>
                    <div className="px-1.5 py-0.5 rounded bg-success/10 text-success text-[10px] font-bold">
                      {currentBudget.utilization_pct}% Used
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4">
              <Progress value={currentBudget.utilization_pct} className="h-1.5 bg-primary/10" indicatorClassName="bg-primary" />
            </div>
          </motion.div>
        ) : (
          <div className="p-4 rounded-2xl bg-muted/20 border border-dashed border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Info className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">No Budget Allocated</p>
                <p className="text-xs text-muted-foreground">Contact Admin to set a budget for the Inventory/Procurement department.</p>
              </div>
            </div>
            {user?.role === 'admin' && (
              <Button variant="outline" size="sm" onClick={() => window.location.href='/finance'}>
                Manage Budgets
              </Button>
            )}
          </div>
        )}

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
            { id: "prices", label: "Price Catalog", icon: Tag },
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
              {tab.id === "prices" && vendorPrices.length > 0 && (
                <span className="ml-1 text-xs bg-primary/20 text-primary rounded-full px-1.5">{vendorPrices.length}</span>
              )}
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
                  <Button variant="outline" size="sm" onClick={() => setShowFilterModal(true)}>
                    <Filter className="mr-2 h-4 w-4" />
                    Filter
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleExport}>
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </Button>
                  <Button variant="premium" size="sm" onClick={() => setShowNewOrderModal(true)}>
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
                        {filteredOrders.map((order: any, index: number) => {
                          const vendor = vendors.find((v: any) => v.id === order.vendor);
                          const orderItems = (order.items || []).map((oi: any) => {
                            const item = items.find((it: any) => it.id === oi.item);
                            return { ...oi, name: item?.name || `Item ${oi.item}` };
                          });

                          return (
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
                                  <span className="text-foreground">{vendor?.name || 'Unknown Vendor'}</span>
                                  <span className="block text-xs text-muted-foreground">ID: {order.vendor}</span>
                                </div>
                              </td>
                              <td>
                                <div className="max-w-[200px]">
                                  {orderItems.map((item: any, i: number) => (
                                    <span key={i} className="text-sm text-muted-foreground">
                                      {item.name} ({item.quantity})
                                      {i < orderItems.length - 1 && ", "}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="text-foreground font-medium">
                                ${parseFloat(order.total_amount || 0).toLocaleString()}
                              </td>
                              <td className="text-muted-foreground">{order.expected_delivery || 'N/A'}</td>
                              <td>
                                <Badge
                                  variant={
                                    order.priority === "urgent" ? "destructive" :
                                    order.priority === "high" ? "warning" : "glass"
                                  }
                                >
                                  {(order.priority || 'normal').charAt(0).toUpperCase() + (order.priority || 'normal').slice(1)}
                                </Badge>
                              </td>
                              <td>
                                <Badge className={statusConfig[order.status as keyof typeof statusConfig]?.color || ""}>
                                  {statusConfig[order.status as keyof typeof statusConfig]?.label || order.status}
                                </Badge>
                              </td>
                              <td className="text-right">
                                <div className="flex items-center justify-end gap-2">
                                  {order.status === "draft" && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleRequestApproval(order.id)}
                                    >
                                      Send for Approval
                                    </Button>
                                  )}
                                   {order.status === "pending" && user?.role === "admin" && (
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
                                    onClick={() => {
                                      setSelectedOrder(order);
                                      setShowReceiveModal(true);
                                    }}
                                  >
                                    <Package className="mr-1 h-3 w-3" />
                                    Receive
                                  </Button>
                                )}
                                <Button variant="ghost" size="icon-sm" onClick={() => { setSelectedOrder(order); setShowViewOrderModal(true); }}>
                                  <Eye className="h-4 w-4" />
                                </Button>
                                {order.status !== "received" && order.status !== "cancelled" && (
                                  <Button variant="ghost" size="icon-sm" onClick={() => handleCancelOrder(order.id)}>
                                    <X className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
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
                <Button variant="premium" size="sm" onClick={() => setShowNewVendorModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Vendor
                </Button>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {filteredVendors.map((vendor: any, index: number) => {
                  const vendorSpend = purchaseOrders
                    .filter((o: any) => o.vendor === vendor.id)
                    .reduce((sum: number, o: any) => sum + parseFloat(o.total_amount || 0), 0);
                  const vendorOrders = purchaseOrders.filter((o: any) => o.vendor === vendor.id).length;

                  return (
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
                                <Badge className="bg-success/10 text-success border-success/30">
                                  Active
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-primary fill-primary" />
                            <span className="font-semibold text-foreground">{vendor.rating || 0}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <div>
                            <p className="text-xs text-muted-foreground">On-Time Delivery</p>
                            <p className="text-sm font-semibold text-foreground">100%</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Quality Score</p>
                            <p className="text-sm font-semibold text-foreground">100%</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Total Orders</p>
                            <p className="text-sm font-semibold text-foreground">{vendorOrders}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-border">
                          <div className="text-sm text-muted-foreground">
                            Total spend: <span className="text-foreground font-medium">${(vendorSpend || 0).toLocaleString()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {vendor.phone && (
                              <Button variant="ghost" size="icon-sm">
                                <Phone className="h-4 w-4" />
                              </Button>
                            )}
                            {vendor.email && (
                              <Button variant="ghost" size="icon-sm">
                                <Mail className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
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
                  {vendors
                    .map((vendor: any) => ({
                      ...vendor,
                      totalSpend: purchaseOrders
                        .filter((o: any) => o.vendor === vendor.id)
                        .reduce((sum: number, o: any) => sum + parseFloat(o.total_amount || 0), 0)
                    }))
                    .sort((a, b) => b.totalSpend - a.totalSpend)
                    .slice(0, 5)
                    .map((vendor, i) => (
                      <div key={vendor.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-muted-foreground w-6">{i + 1}</span>
                          <span className="text-sm text-foreground">{vendor.name}</span>
                        </div>
                        <span className="text-sm font-medium text-foreground">
                          ${(vendor.totalSpend || 0).toLocaleString()}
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

          {/* ── Price Catalog Tab ─────────────────────────────────────────── */}
          {activeTab === "prices" && (
            <motion.div
              key="prices"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Vendor Price Catalog</h3>
                  <p className="text-sm text-muted-foreground">Set per-unit prices from each vendor. Prices auto-fill when you create a purchase order.</p>
                </div>
                <Button variant="premium" size="sm" onClick={() => { setEditingPrice(null); setPriceForm({ vendor: "", item: "", unit_price: "", currency: "USD", min_order_qty: "1", lead_time_days: "7", notes: "" }); setShowPriceModal(true); }}>
                  <Plus className="mr-2 h-4 w-4" />
                  Set Price
                </Button>
              </div>

              <Card variant="glass">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Vendor</th>
                          <th>Item</th>
                          <th>Unit</th>
                          <th>Unit Price</th>
                          <th>Currency</th>
                          <th>Min Qty</th>
                          <th>Lead Time</th>
                          <th>Status</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {vendorPrices.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="text-center py-12 text-muted-foreground">
                              <Tag className="h-8 w-8 mx-auto mb-2 opacity-40" />
                              <p>No prices set yet.</p>
                              <p className="text-xs mt-1">Click "Set Price" to add vendor pricing.</p>
                            </td>
                          </tr>
                        ) : (
                          vendorPrices.map((price: any, index: number) => (
                            <motion.tr
                              key={price.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.04 }}
                            >
                              <td>
                                <span className="font-medium text-foreground">{price.vendor_name}</span>
                              </td>
                              <td className="text-foreground">{price.item_name}</td>
                              <td className="text-muted-foreground">{price.item_unit}</td>
                              <td>
                                <span className="font-bold text-primary text-base">
                                  {price.currency} {parseFloat(price.unit_price).toFixed(2)}
                                </span>
                              </td>
                              <td className="text-muted-foreground">{price.currency}</td>
                              <td className="text-muted-foreground">{price.min_order_qty}</td>
                              <td className="text-muted-foreground">{price.lead_time_days} days</td>
                              <td>
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${price.is_active ? "bg-success/20 text-success" : "bg-muted text-muted-foreground"}`}>
                                  {price.is_active ? "Active" : "Inactive"}
                                </span>
                              </td>
                              <td className="text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => {
                                      setEditingPrice(price);
                                      setPriceForm({
                                        vendor: price.vendor.toString(),
                                        item: price.item.toString(),
                                        unit_price: price.unit_price,
                                        currency: price.currency,
                                        min_order_qty: price.min_order_qty.toString(),
                                        lead_time_days: price.lead_time_days.toString(),
                                        notes: price.notes || "",
                                      });
                                      setShowPriceModal(true);
                                    }}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() => {
                                      if (confirm(`Remove ${price.vendor_name} → ${price.item_name} price?`)) {
                                        deletePriceMutation.mutate(price.id);
                                      }
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </td>
                            </motion.tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Tip box */}
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3">
                <Tag className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">How pricing works: </span>
                  When creating a Purchase Order, select a vendor and then choose items — the unit price will <strong>auto-fill</strong> from this catalog. You can always override it manually before submitting.
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Set / Edit Price Modal ─────────────────────────────────────── */}
        <AnimatePresence>
          {showPriceModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setShowPriceModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-lg mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                        <Tag className="h-5 w-5 text-primary" />
                        {editingPrice ? "Edit Vendor Price" : "Set Vendor Price"}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-0.5">Define what a vendor charges per unit for an item</p>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowPriceModal(false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Vendor *</Label>
                        <Select value={priceForm.vendor} onValueChange={(v) => setPriceForm({ ...priceForm, vendor: v })}>
                          <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
                          <SelectContent>
                            {vendors.map((v: any) => (
                              <SelectItem key={v.id} value={v.id.toString()}>{v.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Item *</Label>
                        <Select value={priceForm.item} onValueChange={(v) => setPriceForm({ ...priceForm, item: v })}>
                          <SelectTrigger><SelectValue placeholder="Select item" /></SelectTrigger>
                          <SelectContent>
                            {items.filter((i: any) => i.category === "raw_material" || i.category === "raw_materials").map((i: any) => (
                              <SelectItem key={i.id} value={i.id.toString()}>{i.name} ({i.unit})</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Unit Price *</Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            className="pl-7"
                            value={priceForm.unit_price}
                            onChange={(e) => setPriceForm({ ...priceForm, unit_price: e.target.value })}
                          />
                        </div>
                      </div>
                      <div>
                        <Label>Currency</Label>
                        <Select value={priceForm.currency} onValueChange={(v) => setPriceForm({ ...priceForm, currency: v })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="USD">USD</SelectItem>
                            <SelectItem value="EUR">EUR</SelectItem>
                            <SelectItem value="GBP">GBP</SelectItem>
                            <SelectItem value="INR">INR</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Min Order Qty</Label>
                        <Input
                          type="number"
                          placeholder="1"
                          value={priceForm.min_order_qty}
                          onChange={(e) => setPriceForm({ ...priceForm, min_order_qty: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Lead Time (days)</Label>
                        <Input
                          type="number"
                          placeholder="7"
                          value={priceForm.lead_time_days}
                          onChange={(e) => setPriceForm({ ...priceForm, lead_time_days: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Notes (optional)</Label>
                      <Input
                        placeholder="e.g. Price valid until Mar 2026, bulk discount available"
                        value={priceForm.notes}
                        onChange={(e) => setPriceForm({ ...priceForm, notes: e.target.value })}
                      />
                    </div>

                    {priceForm.vendor && priceForm.item && priceForm.unit_price && (
                      <div className="p-3 rounded-lg bg-success/10 border border-success/20 text-sm">
                        <span className="font-medium text-success">Preview: </span>
                        <span className="text-foreground">
                          {vendors.find((v: any) => v.id.toString() === priceForm.vendor)?.name} →{" "}
                          {items.find((i: any) => i.id.toString() === priceForm.item)?.name} @{" "}
                          <strong>{priceForm.currency} {parseFloat(priceForm.unit_price || "0").toFixed(2)}</strong>/unit
                        </span>
                      </div>
                    )}

                    <div className="flex gap-3 pt-2">
                      <Button variant="outline" className="flex-1" onClick={() => setShowPriceModal(false)}>
                        Cancel
                      </Button>
                      <Button className="flex-1" onClick={handleSavePrice} disabled={savePriceMutation.isPending}>
                        {savePriceMutation.isPending ? "Saving..." : editingPrice ? "Update Price" : "Save to Catalog"}
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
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
                      <p className="text-xs text-muted-foreground mb-1">ID</p>
                      <p className="text-sm text-foreground">{selectedVendor.id}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Category</p>
                      <p className="text-sm text-foreground">{selectedVendor.category}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Email</p>
                      <p className="text-sm text-foreground">{selectedVendor.email}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Phone</p>
                      <p className="text-sm text-foreground">{selectedVendor.phone}</p>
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
                    <Button variant="outline" className="flex-1" onClick={() => { setSelectedVendor(null); setActiveTab("orders"); setSearchQuery(selectedVendor.name); }}>
                      <FileText className="mr-2 h-4 w-4" />
                      View Orders
                    </Button>
                    <Button variant="default" className="flex-1" onClick={() => { setNewOrder({...newOrder, vendor: selectedVendor.id}); setSelectedVendor(null); setShowNewOrderModal(true); }}>
                      <Plus className="mr-2 h-4 w-4" />
                      New Order
                    </Button>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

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
                    <h3 className="text-lg font-semibold text-foreground">Filter Orders</h3>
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
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="ordered">Ordered</SelectItem>
                          <SelectItem value="received">Received</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Priority</Label>
                      <Select value={filterPriority} onValueChange={setFilterPriority}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Priorities</SelectItem>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => { setFilterStatus("all"); setFilterPriority("all"); setShowFilterModal(false); }}>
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

        {/* New Order Modal */}
        <AnimatePresence>
          {showNewOrderModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setShowNewOrderModal(false)}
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
                    <h3 className="text-lg font-semibold text-foreground">Create Purchase Order</h3>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowNewOrderModal(false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <Label>Vendor</Label>
                      <Select value={newOrder.vendor} onValueChange={(v) => setNewOrder({...newOrder, vendor: v})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select vendor" />
                        </SelectTrigger>
                        <SelectContent>
                          {vendors.map((v: any) => (
                            <SelectItem key={v.id} value={v.id.toString()}>{v.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Expected Delivery</Label>
                        <Input 
                          type="date"
                          value={newOrder.expected_delivery}
                          onChange={(e) => setNewOrder({...newOrder, expected_delivery: e.target.value})}
                        />
                      </div>
                      <div>
                        <Label>Priority</Label>
                        <Select value={newOrder.priority} onValueChange={(v: "normal" | "high" | "urgent") => setNewOrder({...newOrder, priority: v})}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-3 p-4 rounded-xl bg-muted/20 border border-border/30">
                      <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Add Line Items</Label>
                      <div className="grid grid-cols-[1fr_70px_90px_auto] gap-2">
                        <Select value={newItem.item} onValueChange={(v) => {
                          // Auto-fill unit price from catalog when item changes
                          const catalogPrice = getCatalogPrice(newOrder.vendor, v);
                          setNewItem({ ...newItem, item: v, unit_price: catalogPrice });
                        }}>
                          <SelectTrigger><SelectValue placeholder="Select item" /></SelectTrigger>
                          <SelectContent>
                            {items.map((i: any) => (
                              <SelectItem key={i.id} value={i.id.toString()}>
                                {i.name}
                                {getCatalogPrice(newOrder.vendor, i.id.toString()) > 0 && (
                                  <span className="ml-2 text-xs text-primary">
                                    ${getCatalogPrice(newOrder.vendor, i.id.toString()).toFixed(2)}
                                  </span>
                                )}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input 
                          type="number" 
                          placeholder="Qty" 
                          value={newItem.quantity || ""} 
                          onChange={(e) => setNewItem({...newItem, quantity: parseFloat(e.target.value)})} 
                        />
                        <div className="relative">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                          <Input 
                            type="number"
                            step="0.01"
                            placeholder="Price"
                            className="pl-5"
                            value={newItem.unit_price || ""} 
                            onChange={(e) => setNewItem({...newItem, unit_price: parseFloat(e.target.value)})} 
                          />
                        </div>
                        <Button 
                          type="button"
                          variant="secondary" 
                          size="icon"
                          onClick={() => {
                            if (!newItem.item || newItem.quantity <= 0) {
                              toast.error("Select an item and enter quantity");
                              return;
                            }
                            setNewOrder({ ...newOrder, items: [...newOrder.items, newItem] });
                            setNewItem({ item: "", quantity: 0, unit_price: 0 });
                          }}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      {newItem.item && newOrder.vendor && getCatalogPrice(newOrder.vendor, newItem.item) > 0 && (
                        <p className="text-xs text-primary flex items-center gap-1">
                          <Tag className="h-3 w-3" />
                          Catalog price: ${getCatalogPrice(newOrder.vendor, newItem.item).toFixed(2)}/unit auto-filled
                        </p>
                      )}

                      {/* Item List Display */}
                      <div className="space-y-2 mt-3">
                        {newOrder.items.map((it, idx) => {
                          const itemObj = items.find((i: any) => i.id.toString() === it.item);
                          const lineTotal = it.quantity * it.unit_price;
                          return (
                            <div key={idx} className="flex items-center justify-between text-sm p-2 bg-background rounded-lg border border-border/50">
                              <div>
                                <span className="font-medium">{itemObj?.name || "Unknown"}</span>
                                <span className="block text-xs text-muted-foreground">
                                  {it.quantity} {itemObj?.unit} × ${it.unit_price.toFixed(2)}
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-bold text-primary">${lineTotal.toFixed(2)}</span>
                                <Button 
                                  variant="ghost" 
                                  size="icon-sm" 
                                  onClick={() => setNewOrder({
                                    ...newOrder,
                                    items: newOrder.items.filter((_, i) => i !== idx)
                                  })}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {newOrder.items.length > 0 && (
                      <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-between">
                        <span className="text-sm font-semibold text-foreground">Estimated Total</span>
                        <span className="text-lg font-bold text-primary">${orderTotal.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="p-3 rounded-lg bg-muted/30">
                      <p className="text-xs text-muted-foreground">💡 Prices auto-fill from the vendor's Price Catalog. You can override them manually.</p>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowNewOrderModal(false)}>
                        Cancel
                      </Button>
                      <Button className="flex-1" onClick={handleCreateOrder} disabled={createOrderMutation.isPending}>
                        {createOrderMutation.isPending ? "Creating..." : "Create Order"}
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* New Vendor Modal */}
        <AnimatePresence>
          {showNewVendorModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setShowNewVendorModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-lg mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-foreground">Add New Vendor</h3>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowNewVendorModal(false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Company Name</Label>
                        <Input 
                          value={newVendor.name}
                          onChange={(e) => setNewVendor({...newVendor, name: e.target.value})}
                          placeholder="Enter company name"
                        />
                      </div>
                      <div>
                        <Label>Category</Label>
                        <Select value={newVendor.category} onValueChange={(v) => setNewVendor({...newVendor, category: v})}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Raw Materials">Raw Materials</SelectItem>
                            <SelectItem value="Packaging">Packaging</SelectItem>
                            <SelectItem value="Equipment">Equipment</SelectItem>
                            <SelectItem value="Services">Services</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                      <div>
                        <Label>Email</Label>
                        <Input 
                          type="email"
                          value={newVendor.email}
                          onChange={(e) => setNewVendor({...newVendor, email: e.target.value})}
                          placeholder="email@company.com"
                        />
                      </div>
                      <div>
                        <Label>Phone</Label>
                        <Input 
                          value={newVendor.phone}
                          onChange={(e) => setNewVendor({...newVendor, phone: e.target.value})}
                          placeholder="+1-555-0000"
                        />
                      </div>
                    <div>
                      <Label>Address</Label>
                      <Input 
                        value={newVendor.address}
                        onChange={(e) => setNewVendor({...newVendor, address: e.target.value})}
                        placeholder="Full address"
                      />
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowNewVendorModal(false)}>
                        Cancel
                      </Button>
                      <Button className="flex-1" onClick={handleCreateVendor}>
                        Add Vendor
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* View Order Modal */}
        <AnimatePresence>
          {showViewOrderModal && selectedOrder && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => { setShowViewOrderModal(false); setSelectedOrder(null); }}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-lg mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-foreground">{selectedOrder.id}</h3>
                    <Button variant="ghost" size="icon-sm" onClick={() => { setShowViewOrderModal(false); setSelectedOrder(null); }}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Vendor</p>
                        <p className="text-sm font-semibold text-foreground">
                          {vendors.find((v: any) => v.id === selectedOrder.vendor)?.name || 'Unknown Vendor'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Status</p>
                        <Badge className={statusConfig[selectedOrder.status as keyof typeof statusConfig]?.color || ""}>
                          {statusConfig[selectedOrder.status as keyof typeof statusConfig]?.label || selectedOrder.status}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Created Date</p>
                        <p className="text-sm text-foreground">
                          {selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Expected Delivery</p>
                        <p className="text-sm text-foreground">{selectedOrder.expected_delivery || "N/A"}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-2">Items</p>
                      <div className="space-y-2">
                        {(selectedOrder.items || []).map((item: any, i: number) => (
                          <div key={i} className="flex justify-between p-2 rounded-lg bg-muted/30">
                            <span className="text-sm text-foreground">{items.find((it: any) => it.id === item.item)?.name || `Item ${item.item}`}</span>
                            <span className="text-sm text-muted-foreground">
                              {item.quantity} units
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-primary/10">
                      <p className="text-xs text-muted-foreground">Total Amount</p>
                      <p className="text-2xl font-bold text-foreground">
                        ${parseFloat(selectedOrder.total_amount || 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => { setShowViewOrderModal(false); setSelectedOrder(null); }}>
                        Close
                      </Button>
                      {selectedOrder.status === "draft" && (
                        <Button className="flex-1" onClick={() => { handleRequestApproval(selectedOrder.id); setShowViewOrderModal(false); setSelectedOrder(null); }}>
                          Submit for Approval
                        </Button>
                      )}
                      {selectedOrder.status === "pending" && (
                        <Button className="flex-1" onClick={() => { handleApproveOrder(selectedOrder.id); setShowViewOrderModal(false); setSelectedOrder(null); }}>
                          Approve Order
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Receive Goods Modal */}
        <AnimatePresence>
          {showReceiveModal && selectedOrder && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md p-6">
                <Card variant="glass">
                  <CardHeader>
                    <CardTitle>Receive Goods</CardTitle>
                    <CardDescription>Select destination warehouse for PO #{selectedOrder.id}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                       <Label>Warehouse</Label>
                       <Select onValueChange={(v) => setSelectedWarehouse(v)}>
                         <SelectTrigger><SelectValue placeholder="Select warehouse" /></SelectTrigger>
                         <SelectContent>
                            {warehouses.map((w: any) => (
                              <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>
                            ))}
                         </SelectContent>
                       </Select>
                    </div>

                    <div className="p-3 rounded-lg bg-info/10 border border-info/20 text-xs text-info flex gap-2">
                      <Info className="h-4 w-4 shrink-0" />
                      <p>Inventory for {(selectedOrder.items || []).length} items will be updated automatically across the system.</p>
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowReceiveModal(false)}>Cancel</Button>
                      <Button className="flex-1" onClick={handleReceiveOrder}>
                        Confirm Receipt
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}
