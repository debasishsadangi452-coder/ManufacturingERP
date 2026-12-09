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
  FileText,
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
import { QuotationsTab } from '@/components/sales/QuotationsTab';
import { OrderHandoffDialog, type HandoffKind } from '@/components/sales/OrderHandoffDialog';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  getCustomers,
  getSalesOrders,
  createSalesOrder,
  confirmSalesOrder,
  getAvailableInventory,
  getSalesShipments,
  createCustomer,
  fulfillOrder,
  markOrderReadyForProduction,
  createSalesOrderProductionPlan,
  partialFulfillOrder,
  closeSalesOrder,
  updateSalesShipment,
  getInvoices,
  generateInvoice,
  recordInvoicePayment,
  getPriceList,
  updateSellingPrice
} from "@/lib/api";
import { openDocument, traceChain } from "@/lib/trackB";
import { OrderAdjustments, adjustedTotals, emptyAdjustments, type OrderAdjustmentsValue } from "@/components/sales/OrderAdjustments";
import { SplitDeliveryDialog } from "@/components/sales/SplitDeliveryDialog";
import { SplitProductionDialog } from "@/components/sales/SplitProductionDialog";
import { SummaryInvoiceBar } from "@/components/sales/SummaryInvoiceBar";
import { UnitSelect } from "@/components/uom/UnitSelect";
import { setPriceListUnit } from "@/lib/erpExtras";
import { OrderFulfilmentPanel } from "@/components/sales/OrderFulfilmentPanel";
import { OrderDocumentsPanel } from "@/components/sales/OrderDocumentsPanel";
import { useAuth } from '@/contexts/AuthContext';

type SalesOrderBookItem = {
  id: number;
  item: number;
  item_name: string;
  quantity: number;
};

type SalesOrderBookProductionOrder = {
  id: number;
  order_number: string;
  product_id: number;
  product_name: string;
  quantity: number;
  produced_quantity: number;
  status: string;
  qa_status: string;
  current_operation: string | null;
};

type SalesOrderBookPlan = {
  id: number;
  plan_number: string;
  status: string;
};

type SalesOrderBookRequisition = {
  id: number;
  requisition_number: string;
  status: string;
  purchase_orders: Array<{ id: number; status: string }>;
};

type SalesOrderBookFulfillment = {
  order_item_id: number;
  ordered: number;
  allocated: number;
  picked: number;
  dispatched: number;
  invoiced: number;
  remaining: number;
  deliverable: number;
};

type SalesOrderBookRow = {
  id: number;
  customer: number;
  customer_name: string;
  status: string;
  source: string;
  created_at: string;
  customer_order_reference?: string;
  required_delivery_date?: string | null;
  priority?: string;
  total_amount: string;
  subtotal?: string;
  discount_amount?: string;
  tax_amount?: string;
  production_status?: string;
  items: SalesOrderBookItem[];
  production_plans: SalesOrderBookPlan[];
  production_orders: SalesOrderBookProductionOrder[];
  purchase_requisitions: SalesOrderBookRequisition[];
  fulfillment: SalesOrderBookFulfillment[];
  dispatches?: Array<{ id: number; dispatch_number: string; status: string; invoice: number | null }>;
};

type SalesOrderTraceRecord = {
  label: string;
  status?: string;
  shortage?: number;
  unit?: string;
};

type SalesOrderTraceStage = {
  key: string;
  label: string;
  complete: boolean;
  records: SalesOrderTraceRecord[];
};

type SalesOrderTraceResponse = {
  results: Array<{
    customer_order: { id: number } | null;
    stages: SalesOrderTraceStage[];
  }>;
};

const Sales = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders' | 'billing' | 'crm' | 'logistics' | 'pricing' | 'quotations'>('inventory');
  // Price List: inline selling-price editing (itemId -> draft value)
  const [editingPrice, setEditingPrice] = useState<Record<number, string>>({});
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderBookFilter, setOrderBookFilter] = useState("all");
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [fulfillingOrderId, setFulfillingOrderId] = useState<number | null>(null);
  const [payingInvoice, setPayingInvoice] = useState<any>(null);
  // Optional additions to the order book: split delivery / production, discounts & tax, summary invoices.
  const [splitDeliveryOrder, setSplitDeliveryOrder] = useState<SalesOrderBookRow | null>(null);
  const [splitProductionOrder, setSplitProductionOrder] = useState<SalesOrderBookRow | null>(null);
  // Full-or-partial choice shown when sending an order to production or delivery.
  const [handoff, setHandoff] = useState<{ order: SalesOrderBookRow; kind: HandoffKind } | null>(null);
  const [adjustments, setAdjustments] = useState<OrderAdjustmentsValue>(emptyAdjustments);
  const [selectedInvoices, setSelectedInvoices] = useState<number[]>([]);
  const [payment, setPayment] = useState({ amount: "", method: "bank_transfer", reference: "" });
  
  // Form State for Sales Order
  const [newOrder, setNewOrder] = useState({
    customer: "",
    source: "manual",
    customer_order_reference: "",
    required_delivery_date: "",
    priority: "normal",
    custom_specifications: "",
    delivery_requirements: "",
    items: [{ item: "", quantity: "" }]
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

  const { data: salesOrders = [], isLoading: ordersLoading } = useQuery<SalesOrderBookRow[]>({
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

  const {
    data: expandedOrderTrace,
    isFetching: expandedTraceLoading,
    error: expandedTraceError,
  } = useQuery<SalesOrderTraceResponse>({
    queryKey: ["sales-order-trace", expandedOrderId],
    queryFn: async () => (await traceChain("sales_order", String(expandedOrderId))).data,
    enabled: expandedOrderId !== null,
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
  const orderLines = newOrder.items.filter((i) => i.item && Number(i.quantity) > 0);
  const orderTotal = orderLines.reduce((sum, i) => sum + basePrice(i.item) * Number(i.quantity), 0);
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
      setNewOrder({ customer: "", source: "manual", customer_order_reference: "", required_delivery_date: "", priority: "normal", custom_specifications: "", delivery_requirements: "", items: [{ item: "", quantity: "" }] });
      setAdjustments(emptyAdjustments);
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

  const confirmOrderMutation = useMutation({
    mutationFn: confirmSalesOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
      toast.success("Customer order confirmed", { description: "The order is available for production planning." });
    },
    onError: (e: any) => toast.error("Could not confirm order", { description: e?.response?.data?.error || e.message }),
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

  const closeOrderMutation = useMutation({
    mutationFn: (id: number) => closeSalesOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success("Order closed", { description: "What was delivered stands; the undelivered balance is dropped. You can now invoice the delivered part." });
    },
    onError: (e: any) => toast.error("Could not close order", { description: e?.response?.data?.error || e.message }),
  });

  const createPlanMutation = useMutation({
    mutationFn: (id: number) => createSalesOrderProductionPlan(id),
    onMutate: (id: number) => { setPlanningOrderId(id); },
    onSuccess: (response) => {
      // Sales only hands the order over; the production team picks it up from
      // Production → Production Plan Orders. No redirect for the sales user.
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      const plan = response.data?.plans?.[0];
      toast.success("Sent to Production", {
        description: plan?.plan_number
          ? `Plan ${plan.plan_number} is now waiting in the production team's Production Plan Orders.`
          : "The production team will pick it up from Production Plan Orders.",
      });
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
  const orderStage = (order: SalesOrderBookRow) => {
    if (order.status === "cancelled") return "Cancelled";
    if (order.status === "delivered") return "Completed";
    if (order.status === "shipped") return order.fulfillment?.some((l: any) => l.ordered - l.dispatched > 1e-6) ? "Partially Dispatched" : "Dispatched";
    if (order.production_orders?.some((p: any) => p.qa_status === "pending" || p.qa_status === "partial")) return "Quality Check";
    if (order.production_status === "in_production") return "In Production";
    if (order.production_status === "produced") return "Ready to Dispatch";
    if (order.purchase_requisitions?.some((requisition) =>
      requisition.purchase_orders.some((purchaseOrder) => purchaseOrder.status !== "received" && purchaseOrder.status !== "cancelled")
      || ["draft", "submitted", "approved"].includes(requisition.status)
    )) return "Purchasing";
    if (order.production_plans?.length) return "Planning";
    if (order.status === "confirmed") return "Planning";
    return "Order Review";
  };
  const filteredOrders = salesOrders.filter((order) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query || [
      `so-${order.id}`, order.customer_name, order.customer_order_reference,
      ...order.items.map((line) => line.item_name),
    ].some((value) => String(value || "").toLowerCase().includes(query));
    const stage = orderStage(order);
    const matchesFilter = orderBookFilter === "all"
      || (orderBookFilter === "planning" && stage === "Planning")
      || (orderBookFilter === "purchasing" && stage === "Purchasing")
      || (orderBookFilter === "production" && stage === "In Production")
      || (orderBookFilter === "quality" && stage === "Quality Check")
      || (orderBookFilter === "ready" && stage === "Ready to Dispatch")
      || (orderBookFilter === "completed" && ["Dispatched", "Partially Dispatched", "Completed"].includes(stage));
    return matchesSearch && matchesFilter;
  });
  const orderMetrics = {
    active: salesOrders.filter((order) => !["delivered", "cancelled"].includes(order.status)).length,
    planning: salesOrders.filter((order) => orderStage(order) === "Planning").length,
    production: salesOrders.filter((order) => orderStage(order) === "In Production").length,
    overdue: salesOrders.filter((order) => order.required_delivery_date
      && new Date(`${order.required_delivery_date}T00:00:00`) < new Date(new Date().toDateString())
      && !["delivered", "shipped", "cancelled"].includes(order.status)).length,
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
                { id: 'quotations', label: 'Quotations', icon: FileText },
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
                    placeholder="Search SO, customer, product..."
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

          {activeTab === 'quotations' && (
            <motion.div key="quotations" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <QuotationsTab search={searchQuery} />
            </motion.div>
          )}

          {activeTab === 'orders' && (
            <motion.div key="orders" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: "Active orders", value: orderMetrics.active, icon: ShoppingCart, tone: "text-blue-600 bg-blue-600/10" },
                  { label: "Needs planning", value: orderMetrics.planning, icon: Activity, tone: "text-violet-600 bg-violet-600/10" },
                  { label: "In production", value: orderMetrics.production, icon: Package, tone: "text-amber-600 bg-amber-600/10" },
                  { label: "Past delivery date", value: orderMetrics.overdue, icon: AlertTriangle, tone: "text-rose-600 bg-rose-600/10" },
                ].map((metric) => (
                  <Card key={metric.label} variant="glass" className="border-border/70">
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <p className="text-xs text-muted-foreground">{metric.label}</p>
                        <p className="mt-1 text-2xl font-semibold text-foreground">{metric.value}</p>
                      </div>
                      <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", metric.tone)}>
                        <metric.icon className="h-5 w-5" />
                      </span>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card variant="glass" className="overflow-hidden border-border/70 shadow-sm">
                <div className="flex flex-col gap-4 border-b border-border p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Customer Order Book</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Track each confirmed order through planning, production, and fulfillment.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ["all", "All orders"],
                      ["planning", "Planning"],
                      ["purchasing", "Purchasing"],
                      ["production", "In production"],
                      ["quality", "Quality check"],
                      ["ready", "Ready to dispatch"],
                      ["completed", "Dispatched / completed"],
                    ].map(([value, label]) => (
                      <Button key={value} size="sm" variant={orderBookFilter === value ? "default" : "outline"}
                        className="h-8 rounded-full px-3 text-xs"
                        onClick={() => setOrderBookFilter(value)}>
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[950px] text-left">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        {["Order / source", "Customer", "Product & production", "Delivery", "Current stage", "Actions"].map((label) => (
                          <th key={label} className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {ordersLoading ? (
                        <tr><td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-foreground"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Loading customer orders…</td></tr>
                      ) : filteredOrders.length === 0 ? (
                        <tr><td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-foreground">No customer orders match this search or stage.</td></tr>
                      ) : filteredOrders.map((o) => {
                        const stage = orderStage(o);
                        const orderTrace = expandedOrderId === o.id
                          ? expandedOrderTrace?.results.find((result) => result.customer_order?.id === o.id)
                          : undefined;
                        const traceStages = orderTrace?.stages || [];
                        const mrpRecords = traceStages.find((traceStage) => traceStage.key === "mrp")?.records || [];
                        const shortageRecords = mrpRecords.filter((record) => record.status === "short");
                        const overdue = o.required_delivery_date
                          && new Date(`${o.required_delivery_date}T00:00:00`) < new Date(new Date().toDateString())
                          && !["delivered", "shipped", "cancelled"].includes(o.status);
                        const stageTone = stage === "In Production" ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                          : stage === "Quality Check" ? "bg-violet-500/10 text-violet-700 dark:text-violet-300"
                          : stage === "Partially Dispatched" ? "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                          : ["Completed", "Dispatched", "Ready to Dispatch"].includes(stage) ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : stage === "Cancelled" ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                          : "bg-blue-500/10 text-blue-700 dark:text-blue-300";
                        return (
                          <React.Fragment key={o.id}>
                            <tr className="transition-colors hover:bg-muted/30">
                              <td className="px-5 py-4 align-top">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-sm text-primary">SO-{o.id}</span>
                                  <Badge variant="outline" className="h-5 text-[9px] uppercase">{o.source || "manual"}</Badge>
                                </div>
                                {o.customer_order_reference && <p className="mt-1 text-xs text-muted-foreground">Ref: {o.customer_order_reference}</p>}
                              </td>
                              <td className="px-5 py-4 align-top">
                                <p className="text-sm font-medium text-foreground">{o.customer_name}</p>
                                <p className="mt-1 text-xs text-muted-foreground">{o.items?.length || 0} product line(s)</p>
                              </td>
                              <td className="px-5 py-4 align-top">
                                <div className="space-y-3">
                                  {o.items.map((line) => {
                                    const jobs = o.production_orders.filter((job) => job.product_id === line.item);
                                    const planned = jobs.reduce((sum, job) => sum + Number(job.quantity || 0), 0);
                                    const produced = jobs.reduce((sum, job) => sum + Number(job.produced_quantity || 0), 0);
                                    return (
                                      <div key={line.id} className="min-w-[190px]">
                                        <div className="flex items-baseline justify-between gap-3">
                                          <span className="max-w-[190px] truncate text-xs font-medium text-foreground">{line.item_name}</span>
                                          <span className="whitespace-nowrap text-[11px] text-muted-foreground">Order {Number(line.quantity).toLocaleString()}</span>
                                        </div>
                                        {(() => {
                                          const plans = (o.production_plans as any[]).filter((pl) => pl.item_id === line.item && pl.status !== "cancelled");
                                          const plannedQty = plans.reduce((sum, pl) => sum + Number(pl.planned_quantity || 0), 0);
                                          const ordered = Number(line.quantity || 0);
                                          const donePct = ordered > 0 ? Math.min(Math.round(produced / ordered * 100), 100) : 0;
                                          const label = jobs.find((job) => job.current_operation)?.current_operation
                                            || (produced > 0 ? "Production progress" : jobs.length > 0 ? "Work order created, not started"
                                              : plans.length > 0 ? "Planned, not started"
                                              : o.production_status === "produced" ? "Covered by available stock" : "Production not started");
                                          return (
                                            <div className="mt-1.5">
                                              <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
                                                <span>{label}</span>
                                                <span>{Number(produced).toLocaleString()} / {ordered.toLocaleString()} produced</span>
                                              </div>
                                              <Progress value={donePct} className="h-1.5" />
                                              {plans.length > 0 && (
                                                <p className="mt-1 text-[10px] text-muted-foreground">
                                                  {plannedQty.toLocaleString()} planned in {plans.length} run{plans.length === 1 ? "" : "s"}
                                                  {jobs.length > 0 ? ` · ${planned.toLocaleString()} on the shop floor` : ""}
                                                  {ordered - plannedQty > 1e-6 ? ` · ${(ordered - plannedQty).toLocaleString()} not planned yet` : ""}
                                                </p>
                                              )}
                                            </div>
                                          );
                                        })()}
                                        {(() => {
                                          const f = (o.fulfillment as any[]).find((x) => x.order_item_id === line.id);
                                          if (!f) return null;
                                          const pending = Math.max(f.ordered - f.dispatched, 0);
                                          return (
                                            <div className="mt-1.5">
                                              <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
                                                <span>{f.dispatched <= 0 ? "Delivery pending" : pending > 0 ? "Partly delivered" : "Delivered"}</span>
                                                <span>{Number(f.dispatched).toLocaleString()} / {Number(f.ordered).toLocaleString()}{pending > 0 ? ` · ${pending.toLocaleString()} pending` : ""}</span>
                                              </div>
                                              <Progress value={f.ordered > 0 ? Math.min(Math.round(f.dispatched / f.ordered * 100), 100) : 0} className="h-1.5 [&>div]:bg-sky-500" />
                                            </div>
                                          );
                                        })()}
                                      </div>
                                    );
                                  })}
                                  {o.production_plans.length > 0 && (
                                    <p className="text-[10px] text-muted-foreground">{o.production_plans.length} production plan(s): {o.production_plans.map((plan) => plan.plan_number).join(", ")}</p>
                                  )}
                                  {o.purchase_requisitions.length > 0 && (
                                    <p className="text-[10px] text-muted-foreground">
                                      Materials: {o.purchase_requisitions.map((r) => r.purchase_orders.length
                                        ? r.purchase_orders.map((po) => `PO-${po.id} ${po.status.replace("_", " ")}`).join(", ")
                                        : `${r.requisition_number} ${r.status}`).join(" · ")}
                                    </p>
                                  )}
                                </div>
                              </td>
                              <td className="px-5 py-4 align-top">
                                <p className={cn("text-sm", overdue ? "font-semibold text-rose-600" : "text-foreground")}>
                                  {o.required_delivery_date || "Not specified"}
                                </p>
                                {overdue ? (
                                  <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-rose-600"><AlertTriangle className="h-3 w-3" />Delivery date passed</p>
                                ) : (
                                  <p className="mt-1 text-[10px] text-muted-foreground">{o.priority || "normal"} priority</p>
                                )}
                              </td>
                              <td className="px-5 py-4 align-top">
                                <Badge className={cn("whitespace-nowrap border-0 text-[10px]", stageTone)}>{stage}</Badge>
                                <p className="mt-1 text-[10px] text-muted-foreground">Order: {o.status}</p>
                              </td>
                              <td className="px-5 py-4 text-right align-top">
                                <div className="flex flex-wrap justify-end gap-1.5">
                                  <Button size="sm" variant="ghost" className="h-8 text-xs"
                                    onClick={() => setExpandedOrderId(expandedOrderId === o.id ? null : o.id)}>
                                    {expandedOrderId === o.id ? "Close" : "Overview"}
                                  </Button>
                                  <Button size="icon" variant="ghost" className="h-8 w-8" title="Print customer order confirmation"
                                    onClick={() => openDocument("customer_order_confirmation", o.id).catch((e) => toast.error("Could not open confirmation", { description: e?.message }))}>
                                    <FileText className="h-4 w-4" />
                                  </Button>
                                  {["pending", "pending_approval", "draft"].includes(o.status) && (
                                    <Button size="sm" variant="outline" className="h-8 text-xs" disabled={confirmOrderMutation.isPending} onClick={() => confirmOrderMutation.mutate(o.id)}>Confirm</Button>
                                  )}
                                  {(() => {
                                    const lines: any[] = o.fulfillment || [];
                                    const plannedFor = (itemId: number) => (o.production_plans || [])
                                      .filter((p: any) => p.item_id === itemId && p.status !== "cancelled")
                                      .reduce((s: number, p: any) => s + Number(p.planned_quantity || 0), 0);
                                    const unplanned = lines.reduce((s: number, l: any) => {
                                      const itemId = o.items?.find((i: any) => i.id === l.order_item_id)?.item;
                                      return s + Math.max(l.ordered - l.dispatched - plannedFor(itemId), 0);
                                    }, 0);
                                    const pendingDelivery = lines.some((l: any) => l.ordered - l.dispatched > 1e-6);
                                    const partlyDelivered = lines.some((l: any) => l.dispatched > 1e-6) && pendingDelivery;
                                    return (
                                      <>
                                        {o.status === "confirmed" && unplanned > 0 && (
                                          <Button size="sm" variant="outline" className="h-8 text-xs" disabled={planningOrderId === o.id}
                                            onClick={() => setHandoff({ order: o, kind: "production" })}
                                            title="Send this order to the production team — in full or in part">
                                            {planningOrderId === o.id ? "Sending…" : o.production_plans.length > 0 ? "Partially sent to Production" : "Send to Production"}
                                          </Button>
                                        )}
                                        {o.status === "confirmed" && unplanned <= 0 && o.production_plans.length > 0 && (
                                          <span className="inline-flex h-8 items-center rounded-md bg-emerald-50 px-2 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                                            Sent to Production
                                          </span>
                                        )}
                                        {["pending", "confirmed", "shipped"].includes(o.status) && pendingDelivery && (
                                          <Button size="sm" className="h-8 text-xs" disabled={fulfillingOrderId === o.id}
                                            onClick={() => setHandoff({ order: o, kind: "delivery" })}
                                            title={partlyDelivered ? "Part of this order has been delivered — deliver the rest" : "Send this order to delivery — in full or in part"}>
                                            {fulfillingOrderId === o.id ? "Processing…" : partlyDelivered ? "Partially delivered" : "Send to Delivery"}
                                          </Button>
                                        )}
                                        {["pending", "confirmed", "shipped"].includes(o.status) && partlyDelivered && (
                                          <Button size="sm" variant="outline" className="h-8 text-xs" disabled={closeOrderMutation.isPending}
                                            title="Stop here: keep what was delivered and drop the rest of the order"
                                            onClick={() => { if (window.confirm(`Close SO-${o.id}? The undelivered balance will be dropped and cannot be delivered later.`)) closeOrderMutation.mutate(o.id); }}>
                                            Close order
                                          </Button>
                                        )}
                                      </>
                                    );
                                  })()}
                                  {o.status === "delivered" && (() => {
                                    const invoice = invoices.find((entry: any) => entry.sales_order === o.id && entry.status !== "cancelled");
                                    return invoice ? (
                                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setActiveTab("billing")}>INV-{invoice.id} · {invoice.status}</Button>
                                    ) : (
                                      <Button size="sm" className="h-8 text-xs" disabled={generateInvoiceMutation.isPending} onClick={() => generateInvoiceMutation.mutate(o.id)}>Invoice</Button>
                                    );
                                  })()}
                                </div>
                              </td>
                            </tr>
                            {expandedOrderId === o.id && (
                              <tr className="bg-primary/[0.025]">
                                <td colSpan={6} className="px-5 py-4">
                                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                    <div className="grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                      <div>
                                        <p className="text-[10px] font-semibold uppercase text-muted-foreground">Order value</p>
                                        <p className="mt-1 text-sm font-semibold">${Number(o.total_amount || 0).toLocaleString()}</p>
                                        {(Number(o.discount_amount) > 0 || Number(o.tax_amount) > 0) && (
                                          <p className="mt-0.5 text-[10px] text-muted-foreground">
                                            {Number(o.subtotal).toLocaleString()} subtotal
                                            {Number(o.discount_amount) > 0 && ` − ${Number(o.discount_amount).toLocaleString()} discount`}
                                            {Number(o.tax_amount) > 0 && ` + ${Number(o.tax_amount).toLocaleString()} tax`}
                                          </p>
                                        )}
                                      </div>
                                      <div>
                                        <p className="text-[10px] font-semibold uppercase text-muted-foreground">Material / MRP</p>
                                        {expandedTraceLoading ? (
                                          <p className="mt-1 text-sm text-muted-foreground">Checking requirements…</p>
                                        ) : expandedTraceError ? (
                                          <p className="mt-1 text-sm text-rose-600">Could not load MRP status</p>
                                        ) : mrpRecords.length ? (
                                          <>
                                            <p className={cn("mt-1 text-sm font-medium", shortageRecords.length ? "text-amber-700 dark:text-amber-300" : "text-emerald-700 dark:text-emerald-300")}>
                                              {shortageRecords.length ? `${shortageRecords.length} material shortage(s)` : "Materials covered"}
                                            </p>
                                            {shortageRecords.slice(0, 3).map((record) => (
                                              <p key={record.label} className="mt-1 text-[10px] text-muted-foreground">
                                                {record.label}: {Number(record.shortage || 0).toLocaleString()} {record.unit || ""}
                                              </p>
                                            ))}
                                          </>
                                        ) : (
                                          <p className="mt-1 text-sm text-muted-foreground">No MRP requirements recorded</p>
                                        )}
                                      </div>
                                      <div><p className="text-[10px] font-semibold uppercase text-muted-foreground">Fulfillment</p><p className="mt-1 text-sm">{o.fulfillment.map((line) => `${line.dispatched} / ${line.ordered} dispatched`).join(" · ") || "No fulfillment activity"}</p></div>
                                      <div><p className="text-[10px] font-semibold uppercase text-muted-foreground">Work orders</p><p className="mt-1 text-sm">{o.production_orders.length ? o.production_orders.map((job) => `${job.order_number}: ${job.status}${job.qa_status !== "not_started" ? ` · QA ${job.qa_status}` : ""}`).join(" · ") : "No production order yet"}</p></div>
                                      <div>
                                        <p className="text-[10px] font-semibold uppercase text-muted-foreground">Purchasing</p>
                                        <p className="mt-1 text-sm">
                                          {o.purchase_requisitions.length
                                            ? o.purchase_requisitions.map((requisition) =>
                                              `${requisition.requisition_number}: ${requisition.purchase_orders.length
                                                ? requisition.purchase_orders.map((purchaseOrder) => purchaseOrder.status).join(", ")
                                                : requisition.status}`
                                            ).join(" · ")
                                            : "No purchase requisition"}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                  {traceStages.length > 0 && (
                                    <div className="mt-4 flex gap-2 overflow-x-auto border-t border-border pt-4">
                                      {traceStages.filter((traceStage) => [
                                        "customer_order", "production_plan", "mrp", "purchasing", "production_order",
                                        "wip", "qa", "fg", "dispatch", "invoice",
                                      ].includes(traceStage.key)).map((traceStage) => (
                                        <div key={traceStage.key} className="flex min-w-fit items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5">
                                          <span className={cn("h-2 w-2 rounded-full", traceStage.complete ? "bg-emerald-500" : "bg-muted-foreground/40")} />
                                          <span className="text-[10px] font-medium text-foreground">{traceStage.label}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  <OrderFulfilmentPanel order={o} invoices={invoices}
                                  />
                                  <OrderDocumentsPanel order={o} invoices={invoices} />
                                  <div className="mt-4 flex justify-end border-t border-border pt-3">
                                    <Link to={`/order-trace?type=sales_order&value=${o.id}`} className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">
                                      Full order trace <ArrowRight className="h-3.5 w-3.5" />
                                    </Link>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>
          )}

          {activeTab === 'billing' && (
            <motion.div key="billing" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <SummaryInvoiceBar invoices={invoices} selected={selectedInvoices} onClear={() => setSelectedInvoices([])} />
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="w-10 px-4 py-4" aria-label="Select for summary invoice" />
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
                          <tr><td colSpan={9} className="px-6 py-10 text-center text-xs font-bold uppercase tracking-wide text-slate-400">
                            No invoices yet. Deliver a sales order and click "Generate Invoice".
                          </td></tr>
                        )}
                        {invoices.map((inv: any) => (
                          <tr key={inv.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                            <td className="px-4 py-5">
                              <input type="checkbox" aria-label={`Select INV-${inv.id}`}
                                disabled={inv.status === 'cancelled' || !!inv.summary_invoice}
                                title={inv.summary_invoice ? "Already in a summary invoice" : undefined}
                                checked={selectedInvoices.includes(inv.id)}
                                onChange={(e) => setSelectedInvoices((prev) => e.target.checked ? [...prev, inv.id] : prev.filter((x) => x !== inv.id))} />
                            </td>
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
                            <td className="px-6 py-5 text-right space-x-2">
                               <Button size="icon" variant="ghost" className="h-8 w-8" title="Print invoice"
                                 onClick={() => openDocument("invoice", inv.id).catch((e) => toast.error("Could not open invoice", { description: e?.message }))}>
                                 <FileText className="h-4 w-4" />
                               </Button>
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
                                {p.name}{" "}
                                {p.base_unit ? (
                                  <span className="text-xs font-normal text-muted-foreground" title="The unit is fixed once defined">/ {p.unit_code}</span>
                                ) : (
                                  <UnitSelect value={null} ariaLabel={`Define unit for ${p.name}`} className="ml-1 h-7 rounded border border-border bg-background px-1 text-xs"
                                    onChange={(u) => setPriceListUnit(p.id, u.id).then(() => queryClient.invalidateQueries({ queryKey: ['price-list'] }))
                                      .catch((e: any) => toast.error("Could not set unit", { description: e?.response?.data?.error || e.message }))} />
                                )}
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
               <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md max-h-[90dvh]">
                  <div className="bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
                     <div className="px-8 py-6 border-b border-border flex justify-between items-start shrink-0">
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
                     <div className="p-8 space-y-5 overflow-y-auto flex-1">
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
                     <div className="px-8 py-5 border-t border-border flex gap-3 shrink-0">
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
               <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-xl max-h-[90dvh]">
                  <div className="bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
                     <div className="px-8 py-6 border-b border-border flex justify-between items-start shrink-0">
                        <div>
                           <h3 className="text-lg font-bold text-foreground">New Sales Order</h3>
                           <p className="text-sm text-muted-foreground mt-1">Select customer and add order items</p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => setShowCreateOrder(false)}>
                           <X className="h-5 w-5" />
                        </Button>
                     </div>
                     <div className="p-8 space-y-5 overflow-y-auto flex-1">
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
                           <div className="space-y-1.5">
                              <Label className="text-xs font-medium text-foreground">Priority</Label>
                              <Select value={newOrder.priority} onValueChange={(v) => setNewOrder({...newOrder, priority: v})}>
                                 <SelectTrigger className="h-10 bg-background border-border text-foreground"><SelectValue /></SelectTrigger>
                                 <SelectContent>
                                    <SelectItem value="low">Low</SelectItem>
                                    <SelectItem value="normal">Normal</SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                    <SelectItem value="urgent">Urgent</SelectItem>
                                 </SelectContent>
                              </Select>
                           </div>
                           <div className="space-y-1.5 md:col-span-2">
                              <Label className="text-xs font-medium text-foreground">Custom Specifications</Label>
                              <textarea
                                 className="min-h-20 w-full rounded-md border border-border bg-background p-2 text-sm text-foreground"
                                 value={newOrder.custom_specifications}
                                 onChange={(e) => setNewOrder({...newOrder, custom_specifications: e.target.value})}
                              />
                           </div>
                           <div className="space-y-1.5 md:col-span-2">
                              <Label className="text-xs font-medium text-foreground">Delivery Requirements</Label>
                              <textarea
                                 className="min-h-20 w-full rounded-md border border-border bg-background p-2 text-sm text-foreground"
                                 value={newOrder.delivery_requirements}
                                 onChange={(e) => setNewOrder({...newOrder, delivery_requirements: e.target.value})}
                              />
                           </div>
                        </div>
                        <div className="space-y-3">
                           <div className="flex justify-between items-center">
                              <Label className="text-sm font-medium text-foreground">Order Items</Label>
                              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setNewOrder({ ...newOrder, items: [...newOrder.items, { item: "", quantity: "" }] })}>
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
                                       <Input type="number" min="0" step="any" className="h-10 bg-background border-border text-foreground text-center" value={item.quantity} onChange={(e) => { const list = [...newOrder.items]; list[idx].quantity = e.target.value; setNewOrder({...newOrder, items: list}); }} />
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
                                             {price > 0 && Number(item.quantity) > 0 && (
                                                <span className="ml-auto font-semibold tabular-nums text-foreground">${(price * Number(item.quantity)).toFixed(2)}</span>
                                             )}
                                          </div>
                                       );
                                    })()}
                                 </div>
                              ))}
                           </div>
                        </div>
                     </div>
                     {orderLines.length > 0 && !orderMissingPrice && (
                        <OrderAdjustments value={adjustments} onChange={setAdjustments} subtotal={orderTotal} />
                     )}
                     {orderLines.length > 0 && (
                        <div className="px-8 pb-4 flex items-center justify-between text-sm">
                           <span className="text-muted-foreground">
                              Order total at base prices{orderMissingPrice ? " (some products have no price yet)" : ""}
                           </span>
                           <span className="font-bold tabular-nums text-foreground">${adjustedTotals(orderTotal, adjustments).total.toFixed(2)}</span>
                        </div>
                     )}
                     <div className="px-8 py-5 border-t border-border flex gap-3 shrink-0">
                        <Button variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => setShowCreateOrder(false)}>Cancel</Button>
                        <Button className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary/90 text-white" onClick={() => createOrderMutation.mutate({
                           customer: parseInt(newOrder.customer),
                           source: newOrder.source || 'manual',
                           customer_order_reference: newOrder.customer_order_reference || '',
                           required_delivery_date: newOrder.required_delivery_date || null,
                           priority: newOrder.priority,
                           custom_specifications: newOrder.custom_specifications,
                           delivery_requirements: newOrder.delivery_requirements,
                           items: orderLines.map(i => ({ item: parseInt(i.item, 10), quantity: Number(i.quantity) })),
                           discounts: adjustments.discounts.filter((d) => Number(d.percent) > 0),
                           tax_amount: Number(adjustments.tax_amount) || 0,
                           tax_label: adjustments.tax_label,
                        })}>
                           Create Order
                        </Button>
                     </div>
                  </div>
               </motion.div>
            </div>
         )}
      </AnimatePresence>

      {handoff && (
        <OrderHandoffDialog
          order={handoff.order}
          kind={handoff.kind}
          onClose={() => setHandoff(null)}
          onFull={() => {
            const { order, kind } = handoff;
            setHandoff(null);
            if (kind === "production") createPlanMutation.mutate(order.id);
            else if (order.status === "pending") initializeDeliveryMutation.mutate(order.id);
            else fulfillOrderMutation.mutate(order.id);
          }}
          onPartial={() => {
            const { order, kind } = handoff;
            setHandoff(null);
            if (kind === "production") setSplitProductionOrder(order);
            else setSplitDeliveryOrder(order);
          }}
        />
      )}
      {splitDeliveryOrder && (
        <SplitDeliveryDialog order={splitDeliveryOrder} open onClose={() => setSplitDeliveryOrder(null)} />
      )}
      {splitProductionOrder && (
        <SplitProductionDialog order={splitProductionOrder} open onClose={() => setSplitProductionOrder(null)} />
      )}

      {/* Add Client Modal */}
      <AnimatePresence>
         {showAddCustomer && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
               <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-lg max-h-[90dvh]">
                  <form
                     className="bg-white dark:bg-card border border-border rounded-2xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
                     onSubmit={(e) => { e.preventDefault(); submitNewCustomer(); }}
                  >
                     <div className="px-8 py-6 border-b border-border flex justify-between items-start shrink-0">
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
                     <div className="px-8 py-5 border-t border-border flex gap-3 shrink-0">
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
