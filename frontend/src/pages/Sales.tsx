import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
  Search,
  Plus,
  ArrowRight,
  CheckCircle,
  Truck,
  Box,
  AlertTriangle,
  Loader2,
  Building2,
  Calendar,
  X,
  Target,
  BarChart3,
  Globe,
  Activity,
  Fingerprint,
  Layers,
  Sparkles,
  CreditCard,
  Briefcase,
  Filter,
  Download,
} from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getCustomers,
  getSalesOrders,
  createSalesOrder,
  getAvailableInventory,
  getSalesShipments,
  createCustomer,
  fulfillOrder,
  markOrderReadyForProduction,
  createSalesOrderProductionPlan,
  partialFulfillOrder,
  updateSalesShipment,
  getInvoices,
  generateInvoice,
  recordInvoicePayment,
  getPriceList,
  updateSellingPrice
} from "@/lib/api";
import { useAuth } from '@/contexts/AuthContext';

const Sales = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders' | 'billing' | 'crm' | 'logistics' | 'pricing'>('inventory');
  // Price List: inline selling-price editing (itemId -> draft value)
  const [editingPrice, setEditingPrice] = useState<Record<number, string>>({});
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [fulfillingOrderId, setFulfillingOrderId] = useState<number | null>(null);
  const [payingInvoice, setPayingInvoice] = useState<any>(null);
  const [payment, setPayment] = useState({ amount: "", method: "bank_transfer", reference: "" });
  
  // Form State for Sales Order
  const [newOrder, setNewOrder] = useState({
    customer: "",
    source: "manual",
    customer_order_reference: "",
    required_delivery_date: "",
    items: [{ item: "", quantity: 0 }]
  });

  const emptyCustomer = { name: "", email: "", phone: "", address: "", payment_terms: "" };
  const [newCustomer, setNewCustomer] = useState(emptyCustomer);
  // True when "Add Client" was opened from the New Sales Order form, so the
  // new client can be selected there straight away.
  const [addCustomerForOrder, setAddCustomerForOrder] = useState(false);

  // Queries
  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => (await getCustomers()).data
  });

  const { data: salesOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['sales-orders'],
    queryFn: async () => (await getSalesOrders()).data
  });

  const { data: inventory = [], isLoading: invLoading } = useQuery({
    queryKey: ['available-inventory'],
    queryFn: async () => (await getAvailableInventory()).data
  });

  const { data: shipments = [] } = useQuery({
    queryKey: ['sales-shipments'],
    queryFn: async () => (await getSalesShipments()).data
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ['invoices'],
    queryFn: async () => (await getInvoices()).data
  });

  const { data: priceList = [] } = useQuery({
    queryKey: ['price-list'],
    queryFn: async () => (await getPriceList()).data
  });

  const updatePriceMutation = useMutation({
    mutationFn: ({ id, price }: { id: number; price: number }) => updateSellingPrice(id, price),
    onSuccess: (res: any, vars) => {
      queryClient.invalidateQueries({ queryKey: ['price-list'] });
      setEditingPrice((prev) => { const n = { ...prev }; delete n[vars.id]; return n; });
      toast.success("Selling price updated", { description: `${res.data.name} now sells at $${parseFloat(res.data.selling_price).toFixed(2)}. Synced to QuickBooks if connected.` });
    },
    onError: (e: any) => toast.error("Could not update price", { description: e?.response?.data?.error || e.message })
  });

  // Base selling price per finished good (price-list rows are keyed by item id).
  const basePrice = (itemId: string | number) => {
    const row = priceList.find((p: any) => String(p.id) === String(itemId));
    return row ? parseFloat(row.selling_price) || 0 : 0;
  };
  // Store users can raise orders and see prices; only Sales, Finance and Admin set them.
  const canSetPrice = ["admin", "sales", "finance"].includes(user?.role || "");
  const missingPriceCount = priceList.filter((p: any) => !(parseFloat(p.selling_price) > 0)).length;
  const orderLines = newOrder.items.filter((i) => i.item && i.quantity > 0);
  const orderTotal = orderLines.reduce((sum, i) => sum + basePrice(i.item) * i.quantity, 0);
  const orderMissingPrice = orderLines.some((i) => !(basePrice(i.item) > 0));

  const savePrice = (id: number) => {
    const value = parseFloat(editingPrice[id]);
    if (isNaN(value) || value < 0) {
      toast.error("Enter a valid price");
      return;
    }
    updatePriceMutation.mutate({ id, price: value });
  };

  // Mutations
  const createOrderMutation = useMutation({
    mutationFn: createSalesOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success("Operational Order Authorized", { description: "Inventory and Production have been notified." });
      setShowCreateOrder(false);
      setNewOrder({ customer: "", source: "manual", customer_order_reference: "", required_delivery_date: "", items: [{ item: "", quantity: 0 }] });
      setActiveTab('orders');
    },
    onError: (e: any) => {
      const d = e?.response?.data;
      const msg = d?.items || d?.customer || d?.detail || d?.error || "Please pick a customer and valid products from this company.";
      toast.error("Could not create order", { description: Array.isArray(msg) ? msg.join(" · ") : String(msg) });
    }
  });

  const createCustomerMutation = useMutation({
    mutationFn: createCustomer,
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success("Client added", { description: `${res.data.name} is now available for sales orders.` });
      if (addCustomerForOrder) setNewOrder((o) => ({ ...o, customer: String(res.data.id) }));
      setShowAddCustomer(false);
      setNewCustomer(emptyCustomer);
    },
    onError: (e: any) => {
      const d = e?.response?.data || {};
      const fieldErrors = ["name", "email", "phone", "address", "payment_terms"]
        .filter((f) => d[f])
        .map((f) => `${f.replace("_", " ")}: ${[].concat(d[f]).join(" ")}`);
      toast.error("Could not add client", { description: fieldErrors.join(" · ") || d.detail || d.error || e.message });
    }
  });

  const openAddCustomer = (forOrder: boolean) => {
    setAddCustomerForOrder(forOrder);
    setNewCustomer(emptyCustomer);
    setShowAddCustomer(true);
  };

  const submitNewCustomer = () => {
    if (!newCustomer.name.trim()) {
      toast.error("Client name is required");
      return;
    }
    createCustomerMutation.mutate({ ...newCustomer, name: newCustomer.name.trim() });
  };

  const fulfillOrderMutation = useMutation({
    mutationFn: (id: number) => fulfillOrder(id),
    onMutate: (id) => { setFulfillingOrderId(id); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['available-inventory'] });
      toast.success("Shipment Initialized · Payment Received", { description: "Order delivered and its value added to revenue." });
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.details?.join(" · ") || e?.response?.data?.error || "Stock not available to ship yet.";
      toast.error("Cannot initialize shipment", { description: msg });
    },
    onSettled: () => { setFulfillingOrderId(null); },
  });

  // One click for a pending order: allocate stock (confirm) then ship (deliver),
  // so stock-available orders are completed without leaving the Sales tab.
  const initializeDeliveryMutation = useMutation({
    mutationFn: async (id: number) => {
      await markOrderReadyForProduction(id);
      return fulfillOrder(id);
    },
    onMutate: (id: number) => { setFulfillingOrderId(id); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['available-inventory'] });
      toast.success("Delivery Initialized · Payment Received", { description: "Order shipped and its value added to revenue." });
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.details?.join(" · ") || e?.response?.data?.error || "Stock not available to deliver yet.";
      toast.error("Cannot initialize delivery", { description: msg });
    },
    onSettled: () => { setFulfillingOrderId(null); },
  });

  const [planningOrderId, setPlanningOrderId] = useState<number | null>(null);

  const createPlanMutation = useMutation({
    mutationFn: (id: number) => createSalesOrderProductionPlan(id),
    onMutate: (id: number) => { setPlanningOrderId(id); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success("Production Plan Created", { description: "Production Plan Order raised. Check Production Plans tab." });
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.error || "Could not create production plan.";
      toast.error("Plan creation failed", { description: msg });
    },
    onSettled: () => { setPlanningOrderId(null); },
  });

  const generateInvoiceMutation = useMutation({
    mutationFn: (orderId: number) => generateInvoice(orderId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      const inv = res.data;
      toast.success(`Invoice INV-${inv.id} generated`, {
        description: inv.quickbooks_id
          ? `Synced to QuickBooks (#${inv.quickbooks_id})`
          : "Invoice created; QuickBooks sync pending.",
      });
      setActiveTab('billing');
    },
    onError: (e: any) => {
      toast.error("Could not generate invoice", { description: e?.response?.data?.error || "Try again." });
    }
  });

  const recordPaymentMutation = useMutation({
    mutationFn: ({ invoiceId, payload }: { invoiceId: number; payload: any }) =>
      recordInvoicePayment(invoiceId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      const inv = res.data?.invoice;
      toast.success("Payment recorded", {
        description: inv?.status === 'paid' ? `INV-${inv.id} is fully paid.` : `Balance due: $${inv?.balance_due}`,
      });
      setPayingInvoice(null);
      setPayment({ amount: "", method: "bank_transfer", reference: "" });
    },
    onError: (e: any) => {
      toast.error("Could not record payment", { description: e?.response?.data?.error || "Try again." });
    }
  });

  const invoiceStatusColors: any = {
    open: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    partial: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    paid: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    cancelled: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  };

  const statusColors: any = {
    pending: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    confirmed: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    shipped: "bg-indigo-500/10 text-indigo-500 border-indigo-500/20",
    delivered: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    cancelled: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  };

  const stats = {
    // Revenue = fulfilled orders (shipped/delivered); pipeline = still open
    totalRevenue: salesOrders.filter((o: any) => ["shipped", "delivered"].includes(o.status))
      .reduce((acc: number, o: any) => acc + parseFloat(o.total_amount || 0), 0),
    pipelineValue: salesOrders.filter((o: any) => ["pending", "confirmed"].includes(o.status))
      .reduce((acc: number, o: any) => acc + parseFloat(o.total_amount || 0), 0),
    activeOrders: salesOrders.filter((o: any) => o.status !== 'delivered' && o.status !== 'cancelled').length,
    vesselsAvailable: inventory.filter((i: any) => i.available_for_sales > 0).length,
    customersCount: customers.length,
  };

  return (
    <MainLayout title="Sales" subtitle="Orders, customers, and revenue tracking">
      <div className="space-y-8 pb-20">
        
        {/* Market Stats */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Revenue Realized", value: `$${(stats.totalRevenue / 1000).toFixed(1)}K`, icon: DollarSign, trend: `Pipeline: $${(stats.pipelineValue / 1000).toFixed(1)}K open`, trendColor: "text-emerald-500" },
            { label: "Active Commitments", value: stats.activeOrders, icon: ShoppingCart, trend: "Operational Load", trendColor: "text-blue-500" },
            { label: "Approved Stock", value: stats.vesselsAvailable, icon: Box, trend: "Supply Ready", trendColor: "text-blue-500" },
            { label: "Global Clients", value: stats.customersCount, icon: Globe, trend: "+4 this month", trendUp: true },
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
                      <p className="text-xs font-medium text-muted-foreground text-slate-400">{stat.label}</p>
                      <h3 className="kpi-value text-slate-900 dark:text-white">{stat.value}</h3>
                      <p className={cn("text-[10px] font-bold uppercase", stat.trendColor || (stat.trendUp ? "text-emerald-500" : "text-rose-500"))}>
                        {stat.trend} <span className="text-slate-400">indicator</span>
                      </p>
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

        {missingPriceCount > 0 && activeTab !== 'pricing' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-900/40 dark:bg-amber-900/10">
            <p className="text-sm text-amber-800 dark:text-amber-300">
              <AlertTriangle className="inline h-4 w-4 mr-1.5 -mt-0.5" />
              {missingPriceCount} finished {missingPriceCount === 1 ? "good has" : "goods have"} no base selling price, so
              orders and invoices for {missingPriceCount === 1 ? "it" : "them"} would total $0.
            </p>
            <Button size="sm" variant="outline" className="h-8" onClick={() => setActiveTab('pricing')}>
              Set up prices
            </Button>
          </div>
        )}

        {/* Operational Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
           <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              {[
                { id: 'inventory', label: 'Approved Stock', icon: Package },
                { id: 'orders', label: 'Sales Orders', icon: ShoppingCart },
                { id: 'billing', label: 'Invoices', icon: CreditCard },
                { id: 'logistics', label: 'Market Logistics', icon: Truck },
                { id: 'crm', label: 'Client Registry', icon: Users },
                { id: 'pricing', label: 'Price List', icon: DollarSign },
              ].map((tab) => (
                <Button 
                  key={tab.id} 
                  variant={activeTab === tab.id ? 'default' : 'ghost'} 
                  size="sm" 
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    "rounded-lg px-4 h-9 text-[11px] font-semibold uppercase tracking-wider transition-all",
                    activeTab === tab.id ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-500 hover:text-blue-500"
                  )}
                >
                  <tab.icon className="h-3.5 w-3.5 mr-2" />
                  {tab.label}
                </Button>
              ))}
           </div>

             <div className="flex items-center gap-3">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <Input 
                    placeholder="Universal ID Search..." 
                    value={searchQuery} 
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 w-48 text-[10px] font-bold bg-slate-100 dark:bg-slate-950 border-none rounded-lg" 
                  />
               </div>
               <Button 
                variant="outline" 
                className="h-9 px-4 rounded-lg border-blue-600/20 text-blue-600 font-bold text-[10px] uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all"
                onClick={() => {
                  const rows = [
                    ["Order ID", "Customer", "Amount", "Status", "Date"],
                    ...salesOrders.map((o: any) => [o.id, o.customer_name, o.total_amount, o.status, o.created_at]),
                  ];
                  const csv = rows.map((r) => r.join(",")).join("\n");
                  const blob = new Blob([csv], { type: "text/csv" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a"); a.href = url; a.download = `sales_ledger_${new Date().toISOString().split('T')[0]}.csv`; a.click();
                  toast.success("Sales Ledger Exported");
                }}
               >
                  <Download className="mr-2 h-4 w-4" /> Export Ledger
               </Button>
               <Button 
                className="h-9 px-6 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] uppercase tracking-widest shadow-lg shadow-blue-600/30"
                onClick={() => setShowCreateOrder(true)}
               >
                  <Plus className="mr-2 h-4 w-4" /> Initialize Order
               </Button>
            </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'inventory' && (
            <motion.div key="inventory" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {inventory.map((item: any, idx: number) => (
                <Card key={item.id} variant="glass" className="p-6 group hover:border-blue-500/30 transition-all duration-300 relative overflow-hidden">
                   <div className="flex justify-between items-start mb-6">
                      <div className="space-y-1">
                         <h4 className="text-base font-semibold uppercase tracking-tight text-foreground">{item.name}</h4>
                         <Badge variant="success" className="text-[9px] h-4 uppercase font-semibold bg-emerald-500/10 text-emerald-500">
                            Quality Passed
                         </Badge>
                      </div>
                      <div className="h-10 w-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                         <Box className="h-5 w-5" />
                      </div>
                   </div>
                   <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-blue-50 dark:border-blue-900/10 flex justify-between items-end">
                         <div className="space-y-0.5">
                            <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest">Commercial Availability</p>
                            <p className="text-2xl font-semibold text-foreground">{item.available_for_sales} Units</p>
                         </div>
                         {item.available_for_sales <= 0 && <Badge variant="glass" className="text-[8px] uppercase">Awaiting Production</Badge>}
                      </div>
                      <div className={cn(
                         "w-full h-10 rounded-xl flex items-center justify-center font-semibold uppercase text-[10px] tracking-widest",
                         item.available_for_sales > 0
                           ? "bg-emerald-500/10 text-emerald-600"
                           : "bg-slate-100 dark:bg-slate-900 text-slate-400"
                      )}>
                         {item.available_for_sales > 0 ? "Available to Commercialize" : "Awaiting Production"}
                      </div>
                   </div>
                </Card>
              ))}
            </motion.div>
          )}

          {activeTab === 'orders' && (
            <motion.div key="orders" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Order ID</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Consignee</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Manifest</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Commitment</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Cycle State</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {salesOrders.map((o: any) => (
                          <tr key={o.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                            <td className="px-6 py-5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-xs text-blue-600">SO-{o.id}</span>
                                {o.source && (
                                  <Badge variant="outline" className="text-[8px] h-4 px-1.5 uppercase font-mono tracking-tight text-slate-500 border-slate-300 dark:border-slate-700">
                                    {o.source}
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-5">
                               <div className="space-y-0.5">
                                 <span className="text-sm font-semibold text-foreground uppercase tracking-tight block">{o.customer_name}</span>
                                 {o.customer_order_reference && (
                                   <p className="text-[10px] text-muted-foreground font-mono">Ref: {o.customer_order_reference}</p>
                                 )}
                                 {o.required_delivery_date && (
                                   <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">Due: {o.required_delivery_date}</p>
                                 )}
                               </div>
                            </td>
                            <td className="px-6 py-5">
                               <div className="space-y-1">
                                  {o.items?.map((item: any) => (
                                    <p key={item.id} className="text-[10px] font-bold text-slate-500 uppercase">
                                       {item.item_name} <span className="text-blue-600">×{item.quantity}</span>
                                    </p>
                                  ))}
                                  {o.production_plans && o.production_plans.length > 0 && (
                                    <div className="flex flex-wrap gap-1 pt-1">
                                      {o.production_plans.map((p: any) => (
                                        <Badge
                                          key={p.id}
                                          variant="outline"
                                          className="text-[8px] h-4 px-1.5 font-mono uppercase bg-blue-50/70 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800"
                                        >
                                          Plan: {p.plan_number} ({p.status})
                                        </Badge>
                                      ))}
                                    </div>
                                  )}
                               </div>
                            </td>
                            <td className="px-6 py-5">
                               <span className="text-sm font-semibold text-foreground">${parseFloat(o.total_amount).toLocaleString()}</span>
                            </td>
                            <td className="px-6 py-5">
                               <Badge className={cn("text-[9px] h-5 font-semibold uppercase", statusColors[o.status])}>
                                  {o.status}
                               </Badge>
                            </td>
                            <td className="px-6 py-5 text-right space-x-2">
                               {o.status !== 'cancelled' && o.status !== 'delivered' && (!o.production_plans || o.production_plans.length === 0) && (
                                 <Button
                                   size="sm"
                                   variant="outline"
                                   className="h-8 rounded-lg border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950 font-semibold text-[9px] uppercase tracking-wider mr-2"
                                   disabled={planningOrderId === o.id}
                                   onClick={() => createPlanMutation.mutate(o.id)}
                                 >
                                   {planningOrderId === o.id ? "Planning..." : "Create Plan"}
                                 </Button>
                               )}
                               {o.status === 'pending' && (
                                 <Button size="sm" className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                   disabled={fulfillingOrderId === o.id}
                                   onClick={() => initializeDeliveryMutation.mutate(o.id)}>
                                   {fulfillingOrderId === o.id ? "Processing..." : "Initialize Delivery"}
                                 </Button>
                               )}
                               {o.status === 'confirmed' && (
                                 <Button size="sm" className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                   disabled={fulfillingOrderId === o.id}
                                   onClick={() => fulfillOrderMutation.mutate(o.id)}>
                                   {fulfillingOrderId === o.id ? "Shipping..." : "Initialize Shipment"}
                                 </Button>
                               )}
                               {o.status === 'delivered' && (() => {
                                 const inv = invoices.find((i: any) => i.sales_order === o.id && i.status !== 'cancelled');
                                 return inv ? (
                                   <button type="button" onClick={() => setActiveTab('billing')} title="Open in Invoices"
                                     className="inline-flex items-center rounded-md border border-emerald-500/30 bg-emerald-500/5 px-2 py-1 text-[10px] font-semibold uppercase text-emerald-600 hover:bg-emerald-500/10">
                                     INV-{inv.id} · {inv.status}{inv.status !== 'paid' && inv.balance_due != null ? ` · $${Number(inv.balance_due).toLocaleString()} due` : ""}
                                   </button>
                                 ) : (
                                   <Button size="sm" className="h-8 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                     disabled={generateInvoiceMutation.isPending}
                                     onClick={() => generateInvoiceMutation.mutate(o.id)}>
                                     Generate Invoice
                                   </Button>
                                 );
                               })()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
               </Card>
            </motion.div>
          )}

          {activeTab === 'billing' && (
            <motion.div key="billing" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Invoice</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Customer</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Due Date</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Total</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Balance Due</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Status</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">QuickBooks</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {invoices.length === 0 && (
                          <tr><td colSpan={8} className="px-6 py-10 text-center text-xs font-bold uppercase tracking-wide text-slate-400">
                            No invoices yet. Deliver a sales order and click "Generate Invoice".
                          </td></tr>
                        )}
                        {invoices.map((inv: any) => (
                          <tr key={inv.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                            <td className="px-6 py-5 font-semibold text-xs text-blue-600">
                              INV-{inv.id}
                              {inv.sales_order && <p className="text-[9px] font-bold text-slate-400 uppercase">SO-{inv.sales_order}</p>}
                            </td>
                            <td className="px-6 py-5 text-sm font-semibold text-foreground uppercase tracking-tight">{inv.customer_name}</td>
                            <td className="px-6 py-5 text-xs font-bold text-slate-500">{inv.due_date || "—"}</td>
                            <td className="px-6 py-5 text-sm font-semibold text-foreground">${parseFloat(inv.total_amount).toLocaleString()}</td>
                            <td className="px-6 py-5 text-sm font-semibold text-foreground">${parseFloat(inv.balance_due).toLocaleString()}</td>
                            <td className="px-6 py-5">
                               <Badge className={cn("text-[9px] h-5 font-semibold uppercase", invoiceStatusColors[inv.status])}>{inv.status}</Badge>
                            </td>
                            <td className="px-6 py-5">
                               <Badge variant="glass" className={cn("text-[9px] h-5 font-semibold uppercase", inv.quickbooks_id ? "text-emerald-500 border-emerald-500/20" : "text-slate-400")}>
                                  {inv.quickbooks_id ? `Synced #${inv.quickbooks_id}` : "Not synced"}
                               </Badge>
                            </td>
                            <td className="px-6 py-5 text-right">
                               {(inv.status === 'open' || inv.status === 'partial') && (
                                 <Button size="sm" className="h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[9px] uppercase tracking-widest"
                                   onClick={() => { setPayingInvoice(inv); setPayment({ amount: inv.balance_due != null ? String(inv.balance_due) : "", method: "bank_transfer", reference: "" }); }}>
                                   Record Payment
                                 </Button>
                               )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
               </Card>
            </motion.div>
          )}

          {activeTab === 'logistics' && (
            <motion.div key="logistics" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid gap-6 md:grid-cols-2">
               {shipments.map((ship: any) => (
                 <Card key={ship.id} variant="glass" className="p-8 group hover:border-blue-500/30 transition-all border-l-4 border-l-blue-600">
                    <div className="flex justify-between items-start mb-8">
                       <div className="space-y-1">
                          <h4 className="text-xl font-semibold uppercase tracking-tight text-foreground">Shipment #{ship.id}</h4>
                          <p className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-widest">Fulfillment SO-{ship.sales_order}</p>
                       </div>
                       <Badge variant="glass" className="bg-blue-600/10 text-blue-600 font-semibold text-[9px] h-5 uppercase border-blue-500/20">
                          {ship.status}
                       </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-6 mb-8">
                       <div className="space-y-1">
                          <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest">Consignee Site</p>
                          <div className="flex items-center gap-2">
                             <Building2 className="h-3.5 w-3.5 text-blue-500" />
                             <span className="text-xs font-semibold text-foreground uppercase truncate">{ship.warehouse_name || "Regional Hub"}</span>
                          </div>
                       </div>
                       <div className="space-y-1">
                          <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest">Operational Asset</p>
                          <div className="flex items-center gap-2">
                             <Truck className="h-3.5 w-3.5 text-blue-500" />
                             <span className="text-xs font-semibold text-foreground uppercase">{ship.vehicle || "Logistic Unit"}</span>
                          </div>
                       </div>
                    </div>
                    <div className="space-y-2">
                       <div className="flex justify-between text-xs font-medium text-muted-foreground">
                          <span className="text-slate-400">Transit Progress</span>
                          <span className="text-blue-600">{ship.progress}%</span>
                       </div>
                       <Progress value={ship.progress} className="h-2 [&>div]:bg-blue-600" />
                    </div>
                 </Card>
               ))}
               {shipments.length === 0 && (
                 <div className="col-span-full py-20 text-center opacity-40">
                    <Truck className="h-12 w-12 mx-auto mb-4" />
                    <p className="text-sm font-semibold uppercase tracking-widest">No active deployments</p>
                 </div>
               )}
            </motion.div>
          )}

          {activeTab === 'pricing' && (
            <motion.div key="pricing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
               <p className="text-sm text-muted-foreground">
                  The selling price of each finished good. It is used for new sales order totals and invoices;
                  orders already invoiced keep their price. Standard cost comes from the recipe's ingredient costs.
               </p>
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">Finished Good</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400">SKU</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400 text-right">Standard Cost</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400 text-right">Selling Price</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400 text-right">Margin</th>
                          <th className="px-6 py-4 text-xs font-medium text-slate-400 text-right w-44">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {priceList.length === 0 && (
                          <tr><td colSpan={6} className="px-6 py-12 text-center text-sm text-muted-foreground">
                            No finished goods yet. Add them in Inventory.
                          </td></tr>
                        )}
                        {priceList.map((p: any) => {
                          const isEditing = editingPrice[p.id] !== undefined;
                          const price = parseFloat(p.selling_price);
                          const cost = parseFloat(p.standard_cost);
                          const margin = price > 0 && cost > 0 ? ((price - cost) / price) * 100 : null;
                          return (
                            <tr key={p.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                              <td className="px-6 py-4 text-sm font-semibold text-foreground">
                                {p.name} <span className="text-xs font-normal text-muted-foreground">/ {p.unit}</span>
                              </td>
                              <td className="px-6 py-4 text-sm text-muted-foreground">{p.sku || "—"}</td>
                              <td className="px-6 py-4 text-sm text-right tabular-nums text-muted-foreground">
                                {cost > 0 ? `$${cost.toFixed(2)}` : "—"}
                              </td>
                              <td className="px-6 py-4 text-right">
                                {isEditing ? (
                                  <Input
                                    type="number" min="0" step="0.01" autoFocus
                                    aria-label={`Selling price for ${p.name}`}
                                    className="h-8 w-28 ml-auto text-sm text-right"
                                    value={editingPrice[p.id]}
                                    onChange={(e) => setEditingPrice((prev) => ({ ...prev, [p.id]: e.target.value }))}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") savePrice(p.id);
                                      if (e.key === "Escape") setEditingPrice((prev) => { const n = { ...prev }; delete n[p.id]; return n; });
                                    }}
                                  />
                                ) : (
                                  <span className={cn("text-sm font-semibold tabular-nums", price > 0 ? "text-foreground" : "text-amber-600")}>
                                    {price > 0 ? `$${price.toFixed(2)}` : "Not set"}
                                  </span>
                                )}
                              </td>
                              <td className={cn("px-6 py-4 text-sm text-right tabular-nums", margin === null ? "text-muted-foreground" : margin < 0 ? "text-rose-600" : "text-emerald-600")}>
                                {margin === null ? "—" : `${margin.toFixed(1)}%`}
                              </td>
                              <td className="px-6 py-4 text-right">
                                {isEditing ? (
                                  <div className="flex items-center justify-end gap-1">
                                    <Button size="sm" className="h-8" disabled={updatePriceMutation.isPending} onClick={() => savePrice(p.id)}>Save</Button>
                                    <Button size="sm" variant="ghost" className="h-8" onClick={() => setEditingPrice((prev) => { const n = { ...prev }; delete n[p.id]; return n; })}>Cancel</Button>
                                  </div>
                                ) : !canSetPrice ? (
                                  <span className="text-xs text-muted-foreground">View only</span>
                                ) : (
                                  <Button size="sm" variant="outline" className="h-8" onClick={() => setEditingPrice((prev) => ({ ...prev, [p.id]: price ? String(price) : "" }))}>
                                    {price > 0 ? "Edit price" : "Set price"}
                                  </Button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
               </Card>
            </motion.div>
          )}

          {activeTab === 'crm' && (
            <motion.div key="crm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
               <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">{customers.length} {customers.length === 1 ? "client" : "clients"}</p>
                  <Button className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-white" onClick={() => openAddCustomer(false)}>
                     <Plus className="h-4 w-4 mr-1.5" /> Add Client
                  </Button>
               </div>
               {customers.length === 0 && (
                  <div className="py-16 text-center border border-dashed border-border rounded-2xl">
                     <Users className="h-10 w-10 mx-auto mb-3 text-muted-foreground opacity-50" />
                     <p className="text-sm font-medium text-foreground">No clients yet</p>
                     <p className="text-xs text-muted-foreground mt-1">Add your first client to start taking sales orders.</p>
                  </div>
               )}
               {customers.length > 0 && (
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Customer Unit</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Communication Node</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Telemetry</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Lifecycle Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {customers.map((c: any) => (
                          <tr key={c.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                            <td className="px-6 py-5">
                               <div className="flex items-center gap-4">
                                  <div className="h-10 w-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600 font-semibold">
                                     {c.name.substring(0,2).toUpperCase()}
                                  </div>
                                  <span className="text-sm font-semibold text-foreground uppercase tracking-tight">{c.name}</span>
                               </div>
                            </td>
                            <td className="px-6 py-5">
                               <p className="text-xs font-bold text-slate-500">{c.email}</p>
                               <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">{c.phone}</p>
                            </td>
                            <td className="px-6 py-5">
                               <Badge variant="glass" className="text-[9px] font-semibold uppercase">
                                  {salesOrders.filter((o: any) => o.customer === c.id).length} Active Orders
                                </Badge>
                            </td>
                            <td className="px-6 py-5 text-right font-semibold text-blue-600">
                               High Affinity
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
               </Card>
               )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Record Payment Modal */}
      <AnimatePresence>
         {payingInvoice && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
               <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md">
                  <div className="bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
                     <div className="px-8 py-6 border-b border-border flex justify-between items-start">
                        <div>
                           <h3 className="text-lg font-bold text-foreground">Record Payment · INV-{payingInvoice.id}</h3>
                           <p className="text-sm text-muted-foreground mt-1">
                              {payingInvoice.customer_name} · Balance due ${parseFloat(payingInvoice.balance_due).toLocaleString()}
                           </p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => setPayingInvoice(null)}>
                           <X className="h-5 w-5" />
                        </Button>
                     </div>
                     <div className="p-8 space-y-5">
                        <div className="space-y-2">
                           <Label className="text-sm font-medium text-foreground">Amount</Label>
                           <Input type="number" className="h-10 bg-background border-border text-foreground" value={payment.amount ?? ""}
                              onChange={(e) => setPayment({ ...payment, amount: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                           <Label className="text-sm font-medium text-foreground">Method</Label>
                           <Select value={payment.method} onValueChange={(v) => setPayment({ ...payment, method: v })}>
                              <SelectTrigger className="h-10 bg-background border-border text-foreground">
                                 <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                                 {["bank_transfer", "cash", "card", "upi", "cheque", "other"].map(m => (
                                    <SelectItem key={m} value={m} className="text-sm text-foreground hover:bg-muted focus:bg-muted">
                                       {m.replace("_", " ").toUpperCase()}
                                    </SelectItem>
                                 ))}
                              </SelectContent>
                           </Select>
                        </div>
                        <div className="space-y-2">
                           <Label className="text-sm font-medium text-foreground">Reference (optional)</Label>
                           <Input className="h-10 bg-background border-border text-foreground" placeholder="NEFT / UTR / cheque no." value={payment.reference}
                              onChange={(e) => setPayment({ ...payment, reference: e.target.value })} />
                        </div>
                     </div>
                     <div className="px-8 py-5 border-t border-border flex gap-3">
                        <Button variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setPayingInvoice(null)}>Cancel</Button>
                        <Button className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
                           disabled={recordPaymentMutation.isPending || !parseFloat(payment.amount)}
                           onClick={() => recordPaymentMutation.mutate({
                              invoiceId: payingInvoice.id,
                              payload: { amount: parseFloat(payment.amount), method: payment.method, reference: payment.reference }
                           })}>
                           {recordPaymentMutation.isPending ? "Recording..." : "Record Payment"}
                        </Button>
                     </div>
                  </div>
               </motion.div>
            </div>
         )}
      </AnimatePresence>

      {/* Create Order Modal */}
      <AnimatePresence>
         {showCreateOrder && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
               <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-xl">
                  <div className="bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
                     <div className="px-8 py-6 border-b border-border flex justify-between items-start">
                        <div>
                           <h3 className="text-lg font-bold text-foreground">New Sales Order</h3>
                           <p className="text-sm text-muted-foreground mt-1">Select customer and add order items</p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => setShowCreateOrder(false)}>
                           <X className="h-5 w-5" />
                        </Button>
                     </div>
                     <div className="p-8 space-y-5">
                        <div className="space-y-2">
                           <div className="flex justify-between items-center">
                              <Label className="text-sm font-medium text-foreground">Customer</Label>
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" onClick={() => openAddCustomer(true)}>
                                 <Plus className="h-3.5 w-3.5 mr-1" /> New client
                              </Button>
                           </div>
                           <Select value={newOrder.customer} onValueChange={(v) => setNewOrder({...newOrder, customer: v})}>
                              <SelectTrigger className="h-10 bg-background border-border text-foreground">
                                 <SelectValue placeholder="Select customer..." />
                              </SelectTrigger>
                              <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                                 {customers.map((c: any) => (
                                    <SelectItem key={c.id} value={c.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{c.name}</SelectItem>
                                 ))}
                              </SelectContent>
                           </Select>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                           <div className="space-y-1.5">
                              <Label className="text-xs font-medium text-foreground">Order Channel / Source</Label>
                              <Select value={newOrder.source} onValueChange={(v) => setNewOrder({...newOrder, source: v})}>
                                 <SelectTrigger className="h-10 bg-background border-border text-foreground">
                                    <SelectValue placeholder="Source" />
                                 </SelectTrigger>
                                 <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                                    <SelectItem value="manual">Manual Entry</SelectItem>
                                    <SelectItem value="email">Email</SelectItem>
                                    <SelectItem value="phone">Phone</SelectItem>
                                    <SelectItem value="other">Other External</SelectItem>
                                 </SelectContent>
                              </Select>
                           </div>
                           <div className="space-y-1.5">
                              <Label className="text-xs font-medium text-foreground">Customer Ref / PO#</Label>
                              <Input
                                 type="text"
                                 placeholder="e.g. PO-89211"
                                 className="h-10 bg-background border-border text-foreground"
                                 value={newOrder.customer_order_reference}
                                 onChange={(e) => setNewOrder({...newOrder, customer_order_reference: e.target.value})}
                              />
                           </div>
                           <div className="space-y-1.5">
                              <Label className="text-xs font-medium text-foreground">Required Delivery</Label>
                              <Input
                                 type="date"
                                 className="h-10 bg-background border-border text-foreground"
                                 value={newOrder.required_delivery_date}
                                 onChange={(e) => setNewOrder({...newOrder, required_delivery_date: e.target.value})}
                              />
                           </div>
                        </div>
                        <div className="space-y-3">
                           <div className="flex justify-between items-center">
                              <Label className="text-sm font-medium text-foreground">Order Items</Label>
                              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setNewOrder({ ...newOrder, items: [...newOrder.items, { item: "", quantity: 0 }] })}>
                                 <Plus className="h-3.5 w-3.5 mr-1.5" /> Add Item
                              </Button>
                           </div>
                           <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
                              {newOrder.items.map((item, idx) => (
                                 <div key={idx} className="grid grid-cols-12 gap-3 items-end bg-muted/50 p-3 rounded-xl border border-border">
                                    <div className="col-span-7 space-y-1.5">
                                       <Label className="text-xs font-medium text-muted-foreground">Product</Label>
                                       <Select onValueChange={(v) => { const list = [...newOrder.items]; list[idx].item = v; setNewOrder({...newOrder, items: list}); }}>
                                          <SelectTrigger className="h-10 bg-background border-border text-foreground">
                                             <SelectValue placeholder="Select product" />
                                          </SelectTrigger>
                                          <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                                             {inventory.map((i: any) => (
                                                <SelectItem key={i.id} value={i.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{i.name} ({i.available_for_sales} avail)</SelectItem>
                                             ))}
                                          </SelectContent>
                                       </Select>
                                    </div>
                                    <div className="col-span-4 space-y-1.5">
                                       <Label className="text-xs font-medium text-muted-foreground">Qty</Label>
                                       <Input type="number" className="h-10 bg-background border-border text-foreground text-center" value={item.quantity} onChange={(e) => { const list = [...newOrder.items]; list[idx].quantity = parseFloat(e.target.value); setNewOrder({...newOrder, items: list}); }} />
                                    </div>
                                    <div className="col-span-1">
                                       <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-10 w-10" onClick={() => setNewOrder({...newOrder, items: newOrder.items.filter((_, i) => i !== idx)})}>
                                          <X className="h-4 w-4" />
                                       </Button>
                                    </div>
                                    {item.item && (() => {
                                       const id = Number(item.item);
                                       const price = basePrice(id);
                                       const editing = canSetPrice && (price <= 0 || editingPrice[id] !== undefined);
                                       return (
                                          <div className="col-span-12 flex flex-wrap items-center gap-2 text-xs">
                                             {price > 0 ? (
                                                <span className="text-muted-foreground">Base price ${price.toFixed(2)} / unit</span>
                                             ) : (
                                                <span className="text-amber-600">No base price set for this product{canSetPrice ? "." : " — ask Sales or Finance to set one."}</span>
                                             )}
                                             {editing ? (
                                                <>
                                                   <Input type="number" min="0" step="0.01" placeholder="Base price"
                                                      aria-label="Base selling price"
                                                      className="h-8 w-28 text-xs bg-background"
                                                      value={editingPrice[id] ?? ""}
                                                      onChange={(e) => setEditingPrice((prev) => ({ ...prev, [id]: e.target.value }))}
                                                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); savePrice(id); } }} />
                                                   <Button type="button" size="sm" className="h-8" disabled={updatePriceMutation.isPending} onClick={() => savePrice(id)}>
                                                      Set base price
                                                   </Button>
                                                   {price > 0 && (
                                                      <Button type="button" size="sm" variant="ghost" className="h-8"
                                                         onClick={() => setEditingPrice((prev) => { const n = { ...prev }; delete n[id]; return n; })}>
                                                         Cancel
                                                      </Button>
                                                   )}
                                                </>
                                             ) : canSetPrice && price > 0 ? (
                                                <button type="button" className="text-primary hover:underline"
                                                   onClick={() => setEditingPrice((prev) => ({ ...prev, [id]: String(price) }))}>
                                                   Change base price
                                                </button>
                                             ) : null}
                                             {price > 0 && item.quantity > 0 && (
                                                <span className="ml-auto font-semibold tabular-nums text-foreground">${(price * item.quantity).toFixed(2)}</span>
                                             )}
                                          </div>
                                       );
                                    })()}
                                 </div>
                              ))}
                           </div>
                        </div>
                     </div>
                     {orderLines.length > 0 && (
                        <div className="px-8 pb-4 flex items-center justify-between text-sm">
                           <span className="text-muted-foreground">
                              Order total at base prices{orderMissingPrice ? " (some products have no price yet)" : ""}
                           </span>
                           <span className="font-bold tabular-nums text-foreground">${orderTotal.toFixed(2)}</span>
                        </div>
                     )}
                     <div className="px-8 py-5 border-t border-border flex gap-3">
                        <Button variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setShowCreateOrder(false)}>Cancel</Button>
                        <Button className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary/90 text-white" onClick={() => createOrderMutation.mutate({
                           customer: parseInt(newOrder.customer),
                           source: newOrder.source || 'manual',
                           customer_order_reference: newOrder.customer_order_reference || '',
                           required_delivery_date: newOrder.required_delivery_date || null,
                           items: newOrder.items.filter(i => i.item && i.quantity > 0).map(i => ({ item: parseInt(i.item), quantity: i.quantity }))
                        })}>
                           Create Order
                        </Button>
                     </div>
                  </div>
               </motion.div>
            </div>
         )}
      </AnimatePresence>

      {/* Add Client Modal */}
      <AnimatePresence>
         {showAddCustomer && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
               <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-lg">
                  <form
                     className="bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
                     onSubmit={(e) => { e.preventDefault(); submitNewCustomer(); }}
                  >
                     <div className="px-8 py-6 border-b border-border flex justify-between items-start">
                        <div>
                           <h3 className="text-lg font-bold text-foreground">Add Client</h3>
                           <p className="text-sm text-muted-foreground mt-1">New customer for sales orders and invoices</p>
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => setShowAddCustomer(false)}>
                           <X className="h-5 w-5" />
                        </Button>
                     </div>
                     <div className="p-8 space-y-4">
                        <div className="space-y-1.5">
                           <Label htmlFor="client-name" className="text-sm font-medium text-foreground">Client name *</Label>
                           <Input id="client-name" autoFocus maxLength={200} className="h-10 bg-background border-border text-foreground" placeholder="e.g. Corner Store Ltd" value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           <div className="space-y-1.5">
                              <Label htmlFor="client-email" className="text-sm font-medium text-foreground">Email</Label>
                              <Input id="client-email" type="email" className="h-10 bg-background border-border text-foreground" placeholder="orders@client.com" value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} />
                           </div>
                           <div className="space-y-1.5">
                              <Label htmlFor="client-phone" className="text-sm font-medium text-foreground">Phone</Label>
                              <Input id="client-phone" maxLength={20} className="h-10 bg-background border-border text-foreground" placeholder="+91 98765 43210" value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
                           </div>
                        </div>
                        <div className="space-y-1.5">
                           <Label htmlFor="client-terms" className="text-sm font-medium text-foreground">Payment terms</Label>
                           <Input id="client-terms" maxLength={100} className="h-10 bg-background border-border text-foreground" placeholder="e.g. Net 30" value={newCustomer.payment_terms} onChange={(e) => setNewCustomer({ ...newCustomer, payment_terms: e.target.value })} />
                        </div>
                        <div className="space-y-1.5">
                           <Label htmlFor="client-address" className="text-sm font-medium text-foreground">Address</Label>
                           <textarea id="client-address" rows={3} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" placeholder="Billing / delivery address" value={newCustomer.address} onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })} />
                        </div>
                     </div>
                     <div className="px-8 py-5 border-t border-border flex gap-3">
                        <Button type="button" variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setShowAddCustomer(false)}>Cancel</Button>
                        <Button type="submit" disabled={createCustomerMutation.isPending} className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary/90 text-white">
                           {createCustomerMutation.isPending ? "Saving..." : "Add Client"}
                        </Button>
                     </div>
                  </form>
               </motion.div>
            </div>
         )}
      </AnimatePresence>
    </MainLayout>
  );
};

export default Sales;
