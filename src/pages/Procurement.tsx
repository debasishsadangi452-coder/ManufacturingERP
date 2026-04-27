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
  Activity,
  ArrowRight,
  GanttChartSquare,
  ShieldCheck,
  Truck,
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
  draft: { label: "Draft", color: "bg-slate-100 dark:bg-slate-800 text-slate-400" },
  pending: { label: "Pending", color: "bg-amber-500/10 text-amber-500 border-amber-500/20" },
  approved: { label: "Approved", color: "bg-blue-600/10 text-blue-600 border-blue-600/20" },
  ordered: { label: "Ordered", color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  received: { label: "Received", color: "bg-slate-100 dark:bg-slate-800 text-slate-500" },
  cancelled: { label: "Cancelled", color: "bg-rose-500/10 text-rose-500 border-rose-500/20" },
};

export default function Procurement() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canModifyProcurement = user?.role === 'admin' || user?.role === 'store';
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"orders" | "vendors" | "prices" | "analytics">("orders");
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [showViewOrderModal, setShowViewOrderModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("");
  
  const [newOrder, setNewOrder] = useState({
    vendor: "",
    priority: "normal" as "normal" | "high" | "urgent",
    expected_delivery: "",
    items: [] as { item: string; quantity: number; unit_price: number }[],
  });
  const [newItem, setNewItem] = useState({ item: "", quantity: 0, unit_price: 0 });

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

  const currentBudget = budgets.find((b: any) => b.department === 'inventory' || b.department === 'procurement');

  const { data: items = [] } = useQuery({
    queryKey: ['items'],
    queryFn: async () => (await getItems()).data
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => (await getWarehouses()).data
  });

  const { data: vendorPrices = [] } = useQuery({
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
  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      const { items: orderItems, ...poData } = orderData;
      const payload: any = {
        vendor: parseInt(poData.vendor),
        priority: poData.priority
      };
      if (poData.expected_delivery) payload.expected_delivery = poData.expected_delivery;
      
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
      await api.post(`/api/procurement/purchase-orders/${poId}/request_approval/`);
      return poResponse.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success("Order Created & Dispatched");
      setShowNewOrderModal(false);
      setNewOrder({ vendor: "", priority: "normal", expected_delivery: "", items: [] });
    }
  });

  const handleReceiveOrder = async () => {
    if (!selectedWarehouse || !selectedOrder) return;
    try {
      await api.post(`/api/procurement/goods-receipts/`, {
        purchase_order: selectedOrder.id,
        warehouse: parseInt(selectedWarehouse)
      });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      toast.success("Goods Ingested into Inventory");
      setShowReceiveModal(false);
    } catch (error) { toast.error("Receipt sequence failed"); }
  };

  const filteredOrders = purchaseOrders.filter((order: any) => {
    const vendorName = order.vendor_name || "";
    return order.id.toString().includes(searchQuery) || vendorName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <MainLayout title="Supply Intelligence" subtitle="Dynamic procurement & strategic vendor lifecycle management">
      <div className="space-y-8 pb-20">
        
        {/* Procurement Stats */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Active Orders", value: purchaseOrders.filter(o => o.status !== 'received').length, icon: ShoppingCart, trend: "Stable", trendColor: "text-blue-500" },
            { label: "Supply Chain Value", value: `$${purchaseOrders.reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0).toLocaleString()}`, icon: DollarSign, trend: "+12.5%", trendUp: true },
            { label: "Vendor Compliance", value: "98.4%", icon: ShieldCheck, trend: "Optimal", trendColor: "text-emerald-500" },
            { label: "Inbound Flow", value: "14 Items", icon: Truck, sub: "Expected in next 48h" },
          ].map((stat, index) => (
            <motion.div 
              key={stat.label} 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="relative group overflow-hidden hover:border-blue-500/50 transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{stat.label}</p>
                      <h3 className="text-2xl font-black tracking-tighter text-slate-900 dark:text-white">{stat.value}</h3>
                      {stat.trend && (
                        <p className={cn("text-[10px] font-bold uppercase", stat.trendColor || (stat.trendUp ? "text-emerald-500" : "text-rose-500"))}>
                          {stat.trend} <span className="text-slate-400">benchmark</span>
                        </p>
                      )}
                      {stat.sub && <p className="text-[10px] font-bold text-slate-400 uppercase">{stat.sub}</p>}
                    </div>
                    <div className="h-12 w-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center group-hover:rotate-12 transition-transform duration-500">
                      <stat.icon className="h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Action Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Search POs or Vendors..." 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
                className="pl-12 h-11 bg-slate-100 dark:bg-slate-950 border-transparent rounded-xl text-xs font-bold"
              />
            </div>
            
            <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              {[
                { id: "orders", label: "Orders", icon: FileText },
                { id: "vendors", label: "Vendors", icon: Building2 },
                { id: "prices", label: "Catalog", icon: Tag },
              ].map((tab) => (
                <Button 
                  key={tab.id} 
                  variant={activeTab === tab.id ? "default" : "ghost"} 
                  size="sm" 
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "rounded-lg px-4 h-9 text-[11px] font-black uppercase tracking-wider transition-all",
                    activeTab === tab.id ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-500"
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
              className="h-11 px-6 rounded-xl border-blue-100 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 font-black text-[10px] uppercase tracking-[0.2em] hover:bg-blue-50 dark:hover:bg-blue-900/20"
              onClick={() => toast.info("Exporting Procurement Manifest...")}
             >
                <Download className="mr-2 h-4 w-4" /> Export
             </Button>
             <Button 
              className="h-11 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-200 dark:shadow-none font-black text-[10px] uppercase tracking-[0.2em]"
              onClick={() => setShowNewOrderModal(true)}
             >
                <Plus className="mr-2 h-4 w-4" /> New PO
             </Button>
          </div>
        </div>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {activeTab === "orders" && (
            <motion.div 
              key="orders-grid"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              <Card variant="glass" className="overflow-hidden border-none shadow-none">
                <CardContent className="p-0 overflow-x-auto">
                  <div className="min-w-[1000px]">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Order ID</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Strategic Partner</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-center">Priority</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-right">Commitment</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Lifecycle State</th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {filteredOrders.map((order: any) => (
                          <motion.tr key={order.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors group">
                            <td className="px-6 py-5">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">PO-{order.id.toString().padStart(4, '0')}</span>
                            </td>
                            <td className="px-6 py-5">
                              <div className="flex flex-col">
                                <span className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">{order.vendor_name}</span>
                                <span className="text-[9px] font-bold text-blue-600/60 uppercase tracking-widest">Category: Supply</span>
                              </div>
                            </td>
                            <td className="px-6 py-5 text-center">
                              <Badge variant={order.priority === 'urgent' ? 'destructive' : 'glass'} className="h-4 px-1.5 text-[8px] font-black">
                                {order.priority}
                              </Badge>
                            </td>
                            <td className="px-6 py-5 text-right">
                              <span className="text-sm font-black text-slate-900 dark:text-white">${parseFloat(order.total_amount).toLocaleString()}</span>
                            </td>
                            <td className="px-6 py-5">
                               <div className={cn(
                                 "inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border",
                                 statusConfig[order.status as keyof typeof statusConfig]?.color
                               )}>
                                 {statusConfig[order.status as keyof typeof statusConfig]?.label}
                               </div>
                            </td>
                            <td className="px-6 py-5 text-right">
                               <div className="flex items-center justify-end gap-2">
                                 {order.status === 'ordered' && (
                                   <Button 
                                    size="sm" 
                                    className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[9px] uppercase tracking-widest"
                                    onClick={() => { setSelectedOrder(order); setShowReceiveModal(true); }}
                                   >
                                     <Package className="h-3 w-3 mr-2" /> Receive
                                   </Button>
                                 )}
                                 <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600" onClick={() => { setSelectedOrder(order); setShowViewOrderModal(true); }}>
                                   <Eye className="h-4 w-4" />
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

          {activeTab === "vendors" && (
            <motion.div 
              key="vendors-grid"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
            >
              {vendors.map((vendor: any) => (
                <Card key={vendor.id} variant="glass" className="group overflow-hidden hover:border-blue-500/30 transition-all duration-300">
                  <CardHeader className="p-6 bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-white dark:bg-slate-950 border border-blue-50 dark:border-blue-900/30 flex items-center justify-center text-blue-600 shadow-sm">
                          <Building2 className="h-6 w-6" />
                        </div>
                        <div className="space-y-0.5">
                          <CardTitle className="text-base font-black tracking-tight text-slate-900 dark:text-white uppercase">{vendor.name}</CardTitle>
                          <Badge variant="glass" className="text-[8px] h-4 font-black bg-blue-600/10 text-blue-600">{vendor.category}</Badge>
                        </div>
                      </div>
                      <Badge variant="success" className="h-5 px-2 text-[9px] font-black uppercase">Active</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Quality Rating</p>
                        <div className="flex items-center gap-1">
                           <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                           <span className="text-lg font-black text-slate-900 dark:text-white">{vendor.rating || '4.8'}</span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Total Volume</p>
                        <p className="text-lg font-black text-slate-900 dark:text-white">${parseFloat(vendor.total_spend || 0).toLocaleString()}</p>
                      </div>
                    </div>
                    
                    <div className="pt-4 border-t border-blue-50 dark:border-blue-900/10 grid grid-cols-2 gap-2">
                       <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase">
                          <Mail className="h-3 w-3" /> {vendor.email || 'N/A'}
                       </div>
                       <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase">
                          <Phone className="h-3 w-3" /> {vendor.phone || 'N/A'}
                       </div>
                    </div>
                  </CardContent>
                  <CardFooter className="p-4 bg-slate-50/50 dark:bg-slate-900/50 border-t border-blue-50 dark:border-blue-900/10 gap-2">
                     <Button variant="ghost" className="flex-1 h-9 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-500 hover:text-blue-600">
                        Profile
                     </Button>
                     <Button variant="ghost" className="flex-1 h-9 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-500 hover:text-blue-600">
                        Orders
                     </Button>
                  </CardFooter>
                </Card>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Receive Inbound Goods Modal */}
      <AnimatePresence>
        {showReceiveModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
             <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-sm">
                <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl">
                  <div className="flex justify-between items-center mb-8">
                    <div className="space-y-1">
                      <h3 className="text-xl font-black uppercase tracking-tight text-slate-900 dark:text-white">Goods Receipt</h3>
                      <p className="text-[10px] font-bold text-blue-600/60 uppercase tracking-widest">Ingest PO-{selectedOrder?.id} into Stock</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setShowReceiveModal(false)} className="rounded-full h-8 w-8 text-slate-400"><X className="h-4 w-4" /></Button>
                  </div>
                  
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Destination Facility</Label>
                      <Select onValueChange={setSelectedWarehouse}>
                        <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold">
                          <SelectValue placeholder="Select Warehouse" />
                        </SelectTrigger>
                        <SelectContent className="industrial-card">
                          {warehouses.map((w: any) => <SelectItem key={w.id} value={w.id.toString()} className="text-xs font-bold uppercase">{w.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="pt-4 flex gap-4">
                      <Button variant="ghost" className="flex-1 h-12 rounded-xl font-black uppercase text-xs text-slate-500" onClick={() => setShowReceiveModal(false)}>Abort</Button>
                      <Button 
                        className="flex-1 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-xs shadow-lg shadow-emerald-200"
                        onClick={handleReceiveOrder}
                      >
                        Confirm Receipt
                      </Button>
                    </div>
                  </div>
                </Card>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New Purchase Order Modal */}
      <AnimatePresence>
        {showNewOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
             <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-2xl">
                <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl">
                   <div className="flex justify-between items-center mb-8">
                    <div className="space-y-1">
                      <h3 className="text-2xl font-black uppercase tracking-tight text-slate-900 dark:text-white">New Procurement Cycle</h3>
                      <p className="text-[10px] font-bold text-blue-600/60 uppercase tracking-widest">Initialize external supply requisition</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setShowNewOrderModal(false)} className="rounded-full h-8 w-8 text-slate-400"><X className="h-4 w-4" /></Button>
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                     <div className="space-y-6">
                        <div className="space-y-2">
                           <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Strategic Partner</Label>
                           <Select onValueChange={(val) => setNewOrder({ ...newOrder, vendor: val })}>
                              <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold">
                                 <SelectValue placeholder="Select Vendor" />
                              </SelectTrigger>
                              <SelectContent className="industrial-card">
                                 {vendors.map((v: any) => <SelectItem key={v.id} value={v.id.toString()} className="text-xs font-bold uppercase">{v.name}</SelectItem>)}
                              </SelectContent>
                           </Select>
                        </div>
                        <div className="space-y-2">
                           <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Resource Selection</Label>
                           <div className="flex gap-2">
                              <Select onValueChange={(val) => {
                                 const price = getCatalogPrice(newOrder.vendor, val);
                                 setNewItem({ ...newItem, item: val, unit_price: price || 0 });
                              }}>
                                 <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold flex-1">
                                    <SelectValue placeholder="Resource" />
                                 </SelectTrigger>
                                 <SelectContent className="industrial-card">
                                    {items.map((i: any) => <SelectItem key={i.id} value={i.id.toString()} className="text-xs font-bold uppercase">{i.name}</SelectItem>)}
                                 </SelectContent>
                              </Select>
                              <Input 
                                 type="number" 
                                 placeholder="Qty" 
                                 className="w-24 h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold"
                                 value={newItem.quantity || ""} 
                                 onChange={(e) => setNewItem({ ...newItem, quantity: parseFloat(e.target.value) })}
                              />
                              <Button 
                                 type="button" 
                                 className="h-12 w-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
                                 onClick={() => {
                                    if (!newItem.item || !newItem.quantity) return;
                                    setNewOrder({ ...newOrder, items: [...newOrder.items, newItem] });
                                    setNewItem({ item: "", quantity: 0, unit_price: 0 });
                                 }}
                              >
                                 <Plus className="h-5 w-5" />
                              </Button>
                           </div>
                        </div>
                     </div>

                     <div className="space-y-6">
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 min-h-[160px] flex flex-col">
                           <h4 className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-3">Manifest Summary</h4>
                           <div className="flex-1 space-y-2 overflow-y-auto max-h-[120px] pr-2">
                              {newOrder.items.map((it, idx) => (
                                 <div key={idx} className="flex justify-between items-center text-[10px] font-bold uppercase">
                                    <span className="text-slate-500">{items.find(i => i.id.toString() === it.item)?.name}</span>
                                    <span className="text-slate-900 dark:text-white">{it.quantity}U</span>
                                 </div>
                              ))}
                              {newOrder.items.length === 0 && <p className="text-[10px] text-slate-400 italic text-center py-8">Manifest is empty</p>}
                           </div>
                           <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                              <span className="text-[11px] font-black uppercase tracking-tighter">Total Incurred</span>
                              <span className="text-lg font-black text-blue-600">${orderTotal.toLocaleString()}</span>
                           </div>
                        </div>
                        <Button 
                           className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest shadow-lg shadow-blue-200"
                           disabled={!newOrder.vendor || newOrder.items.length === 0}
                           onClick={() => createOrderMutation.mutate(newOrder)}
                        >
                           Initialize Procurement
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
