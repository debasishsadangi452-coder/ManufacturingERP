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
  Tag,
  Pencil,
  Trash2,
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
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, {
  getVendors,
  getPurchaseOrders,
  createVendor,
  createPurchaseOrder,
  getItems,
  getWarehouses,
  getVendorPrices,
  createVendorPrice,
  updateVendorPrice,
  deleteVendorPrice,
} from "@/lib/api";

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
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canModifyProcurement = user?.role === 'admin' || user?.role === 'store';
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

  const getCatalogPrice = (vendorId: string, itemId: string): number => {
    const match = vendorPrices.find((p: any) =>
      p.vendor.toString() === vendorId && p.item.toString() === itemId && p.is_active
    );
    return match ? parseFloat(match.unit_price) : 0;
  };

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
      // Clean up poData
      const payload: any = {
        vendor: parseInt(poData.vendor),
        priority: poData.priority
      };
      if (poData.expected_delivery) {
        payload.expected_delivery = poData.expected_delivery;
      }
      
      const poResponse = await createPurchaseOrder(payload);
      const poId = poResponse.data.id;
      for (const item of orderItems) {
        await api.post('/api/procurement/purchase-order-items/', {
          purchase_order: poId,
          item: parseInt(item.item),
          quantity: item.quantity,
          unit_price: item.unit_price,
        });
      }
      const approvalResponse = await api.post(`/api/procurement/purchase-orders/${poId}/request_approval/`);
      return { po: poResponse.data, approval: approvalResponse.data };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      if (data.approval?.status === "approved") {
        toast.success("Order Created & Auto-Approved");
      } else {
        toast.success("Order Created", { description: "Sent to admin for approval." });
      }
      setShowNewOrderModal(false);
      setNewOrder({ vendor: "", priority: "normal", expected_delivery: "", items: [] });
      setNewItem({ item: "", quantity: 0, unit_price: 0 });
    },
    onError: (error: any) => {
      toast.error("Failed to create order", { description: error.message });
    }
  });

  const savePriceMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingPrice?.id) return (await updateVendorPrice(editingPrice.id, data)).data;
      return (await createVendorPrice(data)).data;
    },
    onSuccess: () => {
      refetchPrices();
      toast.success("Price saved to catalog");
      setShowPriceModal(false);
      setEditingPrice(null);
    }
  });

  const deletePriceMutation = useMutation({
    mutationFn: (id: number) => deleteVendorPrice(id),
    onSuccess: () => { refetchPrices(); toast.success("Price removed"); }
  });

  const handleSavePrice = () => {
    if (!priceForm.vendor || !priceForm.item || !priceForm.unit_price) {
      toast.error("Required fields missing");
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
    } catch (error) { toast.error("Approval failed"); }
  };

  const handleRequestApproval = async (orderId: number) => {
    try {
      const resp = await api.post(`/api/procurement/purchase-orders/${orderId}/request_approval/`);
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.info(resp.data.message);
    } catch (error) { toast.error("Request failed"); }
  };

  const handleSubmitOrder = async (orderId: number) => {
    try {
      await api.patch(`/api/procurement/purchase-orders/${orderId}/`, { status: "ordered" });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success("Order Submitted");
    } catch (error) { toast.error("Submit failed"); }
  };

  const handleReceiveOrder = async () => {
    if (!selectedWarehouse || !selectedOrder) return;
    try {
      await api.post(`/api/procurement/goods-receipts/`, {
        purchase_order: selectedOrder.id,
        warehouse: parseInt(selectedWarehouse)
      });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      toast.success("Goods Received");
      setShowReceiveModal(false);
    } catch (error) { toast.error("Receipt failed"); }
  };

  const handleCancelOrder = async (orderId: number) => {
    try {
      await api.patch(`/api/procurement/purchase-orders/${orderId}/`, { status: "cancelled" });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success("Order Cancelled");
    } catch (error) { toast.error("Cancel failed"); }
  };

  const handleExport = () => {
    const csv = [
      ["Order ID", "Vendor", "Total", "Status"],
      ...purchaseOrders.map((o: any) => [o.id, o.vendor_name, o.total_amount, o.status])
    ].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "orders.csv";
    a.click();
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
    <MainLayout title="Procurement Management" subtitle="Manage vendors, purchase orders, and goods receipts">
      <div className="space-y-6">
        {/* Budget Status */}
        {currentBudget && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="p-4 rounded-2xl bg-primary/5 border border-primary/20">
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold">{currentBudget.period_label} Budget Status</span>
              </div>
              <span className="text-xs font-bold text-success">${currentBudget.remaining.toLocaleString()} left</span>
            </div>
            <Progress value={currentBudget.utilization_pct} className="h-2" />
          </motion.div>
        )}

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Orders", value: stats.totalOrders, icon: FileText, color: "bg-muted/50" },
            { label: "Pending Approval", value: stats.pendingApproval, icon: Clock, color: "bg-warning/10 text-warning" },
            { label: "Monthly Spend", value: `$${stats.totalSpend.toLocaleString()}`, icon: DollarSign, color: "bg-primary/10 text-primary" },
            { label: "Active Vendors", value: stats.activeVendors, icon: Building2, color: "bg-success/10 text-success" },
          ].map((stat) => (
            <Card key={stat.label} variant="glass" className="p-4">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-xl font-bold mt-1">{stat.value}</p>
                </div>
                <div className={cn("p-2 rounded-lg", stat.color)}><stat.icon className="h-5 w-5" /></div>
              </div>
            </Card>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2">
            {[
              { id: "orders", label: "Orders", icon: FileText },
              { id: "vendors", label: "Vendors", icon: Building2 },
              { id: "prices", label: "Price Catalog", icon: Tag },
              { id: "analytics", label: "Analytics", icon: TrendingUp },
            ].map((tab) => (
              <Button key={tab.id} variant={activeTab === tab.id ? "default" : "ghost"} size="sm" onClick={() => setActiveTab(tab.id as any)} className="gap-2 shrink-0">
                <tab.icon className="h-4 w-4" /> {tab.label}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            {canModifyProcurement && (
              <>
                <Button variant="outline" size="sm" onClick={handleExport}><Download className="h-4 w-4 mr-2" /> Export</Button>
                <Button variant="premium" size="sm" onClick={() => setShowNewOrderModal(true)}><Plus className="h-4 w-4 mr-2" /> New Order</Button>
              </>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "orders" && (
            <motion.div key="orders" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="flex justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search orders..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
                </div>
              </div>

              <Card variant="glass">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Vendor</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((order: any) => (
                          <tr key={order.id}>
                            <td className="font-medium">{order.id}</td>
                            <td>{order.vendor_name}</td>
                            <td className="font-bold">${parseFloat(order.total_amount).toLocaleString()}</td>
                            <td><Badge className={statusConfig[order.status as keyof typeof statusConfig]?.color}>{statusConfig[order.status as keyof typeof statusConfig]?.label}</Badge></td>
                            <td className="text-right space-x-2">
                              {order.status === "draft" && <Button variant="outline" size="sm" onClick={() => handleRequestApproval(order.id)}>Request Approval</Button>}
                              {order.status === "pending" && user?.role === 'admin' && (
                                <Button variant="success" size="sm" onClick={() => handleApproveOrder(order.id)}>Approve</Button>
                              )}
                              {order.status === "approved" && <Button size="sm" onClick={() => handleSubmitOrder(order.id)}>Submit</Button>}
                              {order.status === "ordered" && <Button variant="success" size="sm" onClick={() => { setSelectedOrder(order); setShowReceiveModal(true); }}>Receive</Button>}
                              <Button variant="ghost" size="icon-sm" onClick={() => { setSelectedOrder(order); setShowViewOrderModal(true); }}><Eye className="h-4 w-4" /></Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeTab === "vendors" && (
            <motion.div key="vendors" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-4 sm:grid-cols-2">
               {filteredVendors.map((vendor) => (
                 <Card key={vendor.id} variant="glass" className="p-4 cursor-pointer hover:border-primary" onClick={() => setSelectedVendor(vendor)}>
                   <div className="flex justify-between items-start mb-4">
                     <div className="flex gap-3">
                       <div className="p-3 rounded-xl bg-primary/10"><Building2 className="h-6 w-6 text-primary" /></div>
                       <div>
                         <h4 className="font-bold">{vendor.name}</h4>
                         <Badge variant="glass">{vendor.category}</Badge>
                       </div>
                     </div>
                     <Badge variant="success">Active</Badge>
                   </div>
                   <div className="flex justify-between text-sm border-t pt-3">
                     <span className="text-muted-foreground">Rating: {vendor.rating || 'N/A'}</span>
                     <span className="font-medium">Total Spend: ${parseFloat(vendor.total_spend || 0).toLocaleString()}</span>
                   </div>
                 </Card>
               ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Receive Modal */}
        <AnimatePresence>
          {showReceiveModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
               <Card variant="glass" className="p-6 w-full max-w-sm">
                 <h3 className="text-lg font-bold mb-4">Receive Goods: PO-{selectedOrder?.id}</h3>
                 <Label>Select Destination Warehouse</Label>
                 <Select onValueChange={setSelectedWarehouse}>
                   <SelectTrigger><SelectValue placeholder="Select Warehouse" /></SelectTrigger>
                   <SelectContent>
                     {warehouses.map((w: any) => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}
                   </SelectContent>
                 </Select>
                 <div className="flex gap-2 mt-6">
                   <Button variant="outline" className="flex-1" onClick={() => setShowReceiveModal(false)}>Cancel</Button>
                   <Button className="flex-1" onClick={handleReceiveOrder}>Confirm Receipt</Button>
                 </div>
               </Card>
            </div>
          )}
        </AnimatePresence>

        {/* New Order Modal */}
        <AnimatePresence>
          {showNewOrderModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                <Card variant="glass" className="w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Create Purchase Order</CardTitle>
                      <CardDescription>Issue a new order to a vendor</CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setShowNewOrderModal(false)}><X className="h-4 w-4" /></Button>
                  </CardHeader>
                  <CardContent className="overflow-y-auto space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Vendor</Label>
                        <Select onValueChange={(val) => setNewOrder({ ...newOrder, vendor: val })}>
                          <SelectTrigger><SelectValue placeholder="Select Vendor" /></SelectTrigger>
                          <SelectContent>
                            {vendors.map((v: any) => <SelectItem key={v.id} value={v.id.toString()}>{v.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        {vendors.length === 0 && <p className="text-xs text-destructive mt-1">No vendors found. Please add a vendor first in the Vendors tab.</p>}
                      </div>
                      <div className="space-y-2">
                        <Label>Priority</Label>
                        <Select defaultValue="normal" onValueChange={(val: any) => setNewOrder({ ...newOrder, priority: val })}>
                          <SelectTrigger><SelectValue placeholder="Select Priority" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Expected Delivery</Label>
                        <Input type="date" value={newOrder.expected_delivery} onChange={(e) => setNewOrder({ ...newOrder, expected_delivery: e.target.value })} />
                      </div>
                      <div className="flex items-end pb-1">
                        <p className="text-xs text-muted-foreground italic">Optional: Leave blank for standard lead time.</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Items to Order</Label>
                      <div className="flex gap-2">
                        <Select onValueChange={(val) => {
                          const price = getCatalogPrice(newOrder.vendor, val);
                          setNewItem({ ...newItem, item: val, unit_price: price });
                        }}>
                          <SelectTrigger className="flex-1"><SelectValue placeholder="Select Item" /></SelectTrigger>
                          <SelectContent>
                            {items.map((i: any) => <SelectItem key={i.id} value={i.id.toString()}>{i.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <Input type="number" placeholder="Qty" className="w-24" value={newItem.quantity || ""} onChange={(e) => setNewItem({ ...newItem, quantity: parseFloat(e.target.value) })} />
                        <Button type="button" size="icon" onClick={() => {
                          if (!newItem.item || !newItem.quantity) return;
                          setNewOrder({ ...newOrder, items: [...newOrder.items, newItem] });
                          setNewItem({ item: "", quantity: 0, unit_price: 0 });
                        }}><Plus className="h-4 w-4" /></Button>
                      </div>
                      {items.length === 0 && <p className="text-xs text-destructive mt-1">No items found in inventory.</p>}
                      
                      <div className="border rounded-xl p-2 bg-muted/20 min-h-[100px] space-y-2">
                        {newOrder.items.length === 0 && <p className="text-xs text-muted-foreground text-center py-8">No items added yet</p>}
                        {newOrder.items.map((it, idx) => {
                          const itemObj = items.find((i: any) => i.id.toString() === it.item);
                          return (
                            <div key={idx} className="flex justify-between items-center bg-background/50 p-2 rounded-lg text-sm border border-primary/10">
                              <div>
                                <p className="font-semibold">{itemObj?.name || 'Unknown'}</p>
                                <p className="text-xs text-muted-foreground">{it.quantity} units @ ${it.unit_price}</p>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="font-bold">${(it.quantity * it.unit_price).toLocaleString()}</span>
                                <Button variant="ghost" size="icon-sm" onClick={() => {
                                  const updated = [...newOrder.items];
                                  updated.splice(idx, 1);
                                  setNewOrder({ ...newOrder, items: updated });
                                }}><X className="h-3 w-3" /></Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center p-4 rounded-xl bg-primary/10 border border-primary/20 mt-4">
                      <span className="font-semibold">Estimated Total</span>
                      <span className="text-xl font-bold text-primary">${orderTotal.toLocaleString()}</span>
                    </div>
                  </CardContent>
                  <div className="p-6 border-t flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => setShowNewOrderModal(false)}>Cancel</Button>
                    <Button className="flex-1" disabled={!newOrder.vendor || newOrder.items.length === 0 || createOrderMutation.isPending} onClick={() => createOrderMutation.mutate(newOrder)}>
                      {createOrderMutation.isPending ? "Creating..." : "Create Order"}
                    </Button>
                  </div>
                </Card>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* View Order Modal */}
        <AnimatePresence>
          {showViewOrderModal && selectedOrder && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
              <Card variant="glass" className="w-full max-w-md">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Order Details</CardTitle>
                    <CardDescription>PO-{selectedOrder.id}</CardDescription>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setShowViewOrderModal(false)}><X className="h-4 w-4" /></Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <Label className="text-muted-foreground">Vendor</Label>
                      <p className="font-semibold">{selectedOrder.vendor_name}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Status</Label>
                      <div><Badge className={statusConfig[selectedOrder.status as keyof typeof statusConfig]?.color}>{statusConfig[selectedOrder.status as keyof typeof statusConfig]?.label}</Badge></div>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Priority</Label>
                      <p className="capitalize">{selectedOrder.priority}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Total Amount</Label>
                      <p className="font-bold text-primary">${parseFloat(selectedOrder.total_amount).toLocaleString()}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                     <Label className="text-muted-foreground">Items</Label>
                     <div className="border rounded-xl overflow-hidden">
                        <table className="w-full text-sm">
                          <thead className="bg-muted/50">
                            <tr className="text-left">
                              <th className="p-2">Item</th>
                              <th className="p-2 text-center">Qty</th>
                              <th className="p-2 text-right">Price</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedOrder.items?.map((it: any, idx: number) => (
                              <tr key={idx} className="border-t">
                                <td className="p-2">{it.item_name}</td>
                                <td className="p-2 text-center">{it.quantity}</td>
                                <td className="p-2 text-right">${parseFloat(it.unit_price).toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                     </div>
                  </div>
                </CardContent>
                <div className="p-6 border-t">
                  <Button className="w-full" onClick={() => setShowViewOrderModal(false)}>Close</Button>
                </div>
              </Card>
            </div>
          )}
          </AnimatePresence>
      </div>
    </MainLayout>
  );
}
