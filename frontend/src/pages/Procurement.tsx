import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart,
  Building2,
  FileText,
  Star,
  Plus,
  Search,
  Download,
  CheckCircle,
  Clock,
  AlertTriangle,
  DollarSign,
  Phone,
  Mail,
  Eye,
  Package,
  X,
  Tag,
  Truck,
  ShieldCheck,
  ChevronRight,
  MapPin,
  User,
  Edit2,
  Wallet,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  approvePurchaseOrder,
  getItems,
  updateItem,
  getWarehouses,
  createPurchaseOrderItem,
  requestPurchaseOrderApproval,
  createGoodsReceipt,
} from "@/lib/api";

const statusConfig: Record<string, { label: string; color: string }> = {
  draft:     { label: "Draft",     color: "bg-slate-100 text-slate-500 border-slate-200" },
  pending:   { label: "Pending",   color: "bg-amber-50 text-amber-700 border-amber-200" },
  approved:  { label: "Approved",  color: "bg-blue-50 text-blue-700 border-blue-200" },
  ordered:   { label: "Ordered",   color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  received:  { label: "Received",  color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { label: "Cancelled", color: "bg-red-50 text-red-700 border-red-200" },
};

const priorityConfig: Record<string, string> = {
  normal: "bg-slate-100 text-slate-600 border-slate-200",
  high:   "bg-amber-50 text-amber-700 border-amber-200",
  urgent: "bg-red-50 text-red-700 border-red-200",
};

export default function Procurement() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canModify = user?.role === "admin" || user?.role === "store";

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"orders" | "vendors" | "prices">("orders");

  // Order modal
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [showViewOrderModal, setShowViewOrderModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState("");
  const [newOrder, setNewOrder] = useState({
    vendor: "",
    priority: "normal" as "normal" | "high" | "urgent",
    expected_delivery: "",
    items: [] as { item: string; quantity: number; unit_price: number }[],
  });
  const [newItem, setNewItem] = useState({ item: "", quantity: 0, unit_price: 0 });

  // Vendor modal
  const [showAddVendorModal, setShowAddVendorModal] = useState(false);
  const [showVendorDetailModal, setShowVendorDetailModal] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<any>(null);
  const [newVendor, setNewVendor] = useState({
    name: "",
    category: "raw_materials",
    contact_name: "",
    email: "",
    phone: "",
    address: "",
    payment_terms: "net30",
  });

  const [approvingOrderId, setApprovingOrderId] = useState<number | null>(null);
  // Bulk selection on the orders table
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [bulkBusy, setBulkBusy] = useState<null | "approve" | "receive">(null);
  // When set, the Receive modal is confirming a batch instead of one order.
  const [receiveBatch, setReceiveBatch] = useState<any[] | null>(null);
  // Catalogue: inline per-item cost editing (itemId -> draft value)
  const [editingCost, setEditingCost] = useState<Record<number, string>>({});

  // Queries
  const { data: vendors = [], isLoading: vendorsLoading } = useQuery({ queryKey: ["vendors"], queryFn: async () => (await getVendors()).data });
  const { data: purchaseOrders = [], isLoading: ordersLoading } = useQuery({ queryKey: ["purchase-orders"], queryFn: async () => (await getPurchaseOrders()).data });
  const { data: items = [] } = useQuery({ queryKey: ["items"], queryFn: async () => (await getItems()).data });
  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: async () => (await getWarehouses()).data });

  // Procurement department budget (top panel)
  const { data: procurementBudgets = [] } = useQuery({
    queryKey: ["procurement-budget"],
    queryFn: async () => (await api.get("/api/finance/budgets/", { params: { department: "procurement", is_active: true } })).data,
    // Catches receipts made outside this page too (e.g. via the AI chat)
    refetchInterval: 30000,
  });
  const procBudget = procurementBudgets.find((b: any) => b.period === "monthly") || procurementBudgets[0];
  const [budgetTopUp, setBudgetTopUp] = useState("");
  const topUpBudget = useMutation({
    mutationFn: async () =>
      api.patch(`/api/finance/budgets/${procBudget.id}/`, {
        total_budget: (parseFloat(procBudget.total_budget) + parseFloat(budgetTopUp)).toFixed(2),
      }),
    onSuccess: () => {
      toast.success(`Budget increased by ${parseFloat(budgetTopUp).toLocaleString()}`);
      setBudgetTopUp("");
      queryClient.invalidateQueries({ queryKey: ["procurement-budget"] });
    },
    onError: () => toast.error("Failed to update budget"),
  });

  // Catalogue price is a per-item cost, independent of vendor. Whatever vendor
  // is chosen on the PO, the item's own catalogue/purchase cost is used.
  const getCatalogPrice = (itemId: string) => {
    const item = items.find((i: any) => i.id?.toString() === itemId);
    return item ? parseFloat(item.purchase_cost || 0) : 0;
  };

  const orderTotal = newOrder.items.reduce((s, it) => s + it.quantity * it.unit_price, 0);

  // Mutations
  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      const { items: orderItems, ...poData } = orderData;
      const payload: any = { vendor: parseInt(poData.vendor), priority: poData.priority };
      if (poData.expected_delivery) payload.expected_delivery = poData.expected_delivery;
      const poRes = await createPurchaseOrder(payload);
      const poId = poRes.data.id;
      for (const it of orderItems) {
        await createPurchaseOrderItem({
          purchase_order: poId, item: parseInt(it.item), quantity: it.quantity, unit_price: it.unit_price,
        });
      }
      await requestPurchaseOrderApproval(poId);
      return poRes.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      toast.success("Purchase order created and submitted for approval");
      setShowNewOrderModal(false);
      setNewOrder({ vendor: "", priority: "normal", expected_delivery: "", items: [] });
    },
    onError: () => toast.error("Failed to create purchase order"),
  });

  // Receives either the single selectedOrder or, when receiveBatch is set, the
  // whole batch into the same destination warehouse.
  const handleReceiveOrder = async () => {
    const targets = receiveBatch ?? (selectedOrder ? [selectedOrder] : []);
    if (!selectedWarehouse || targets.length === 0) { toast.error("Please select a destination warehouse"); return; }

    const warehouse = parseInt(selectedWarehouse);
    if (receiveBatch) setBulkBusy("receive");
    let succeeded = 0;
    const failures: string[] = [];
    for (const order of targets) {
      try {
        await createGoodsReceipt({ purchase_order: order.id, warehouse });
        succeeded += 1;
      } catch (err: any) {
        const msg = err?.response?.data?.error || err?.response?.data?.detail || "Receipt failed";
        failures.push(`PO-${String(order.id).padStart(4, "0")}: ${msg}`);
      }
    }

    queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
    queryClient.invalidateQueries({ queryKey: ["stock"] });
    queryClient.invalidateQueries({ queryKey: ["procurement-budget"] });
    setBulkBusy(null);

    if (succeeded > 0) {
      toast.success(
        targets.length === 1
          ? "Goods received and added to inventory"
          : `${succeeded} order${succeeded === 1 ? "" : "s"} received into inventory`
      );
      setSelectedOrderIds((prev) => prev.filter((id) => !targets.some((o) => o.id === id)));
    }
    if (failures.length > 0) {
      toast.error(`${failures.length} order${failures.length === 1 ? "" : "s"} could not be received`, {
        description: failures.slice(0, 3).join(" • "),
      });
    }
    if (failures.length === 0 || succeeded > 0) {
      setShowReceiveModal(false);
      setSelectedOrder(null);
      setReceiveBatch(null);
      setSelectedWarehouse("");
    }
  };

  const approveOrderMutation = useMutation({
    mutationFn: (id: number) => approvePurchaseOrder(id),
    onMutate: (id) => { setApprovingOrderId(id); },
    onSuccess: (_, id) => {
      queryClient.setQueryData(["purchase-orders"], (old: any[] = []) =>
        old.map((o) => o.id === id ? { ...o, status: "ordered" } : o)
      );
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      toast.success("Purchase Order Approved", { description: "Status updated to Ordered." });
    },
    onError: () => toast.error("Failed to approve order"),
    onSettled: () => { setApprovingOrderId(null); },
  });

  // Approves each selected order that is still awaiting approval.
  const handleApproveSelected = async (orders: any[]) => {
    if (orders.length === 0) return;
    setBulkBusy("approve");
    let succeeded = 0;
    const failures: string[] = [];
    for (const order of orders) {
      try {
        await approvePurchaseOrder(order.id);
        succeeded += 1;
      } catch (err: any) {
        const msg = err?.response?.data?.error || err?.response?.data?.detail || "Approval failed";
        failures.push(`PO-${String(order.id).padStart(4, "0")}: ${msg}`);
      }
    }
    queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
    setBulkBusy(null);

    if (succeeded > 0) {
      toast.success("Purchase Orders Approved", {
        description: `${succeeded} order${succeeded === 1 ? "" : "s"} moved to Ordered.`,
      });
    }
    if (failures.length > 0) {
      toast.error(`${failures.length} order${failures.length === 1 ? "" : "s"} could not be approved`, {
        description: failures.slice(0, 3).join(" • "),
      });
    }
  };

  const createVendorMutation = useMutation({
    mutationFn: (data: any) => createVendor(data),
    onSuccess: (response, variables) => {
      const newVendorData = response?.data || { id: Date.now(), ...variables, rating: 4.5, orders_count: 0 };
      queryClient.setQueryData(["vendors"], (old: any[] = []) => [...old, newVendorData]);
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
      toast.success("Vendor added", { description: `${variables.name} is now registered as a supplier.` });
      setShowAddVendorModal(false);
      setNewVendor({ name: "", category: "raw_materials", contact_name: "", email: "", phone: "", address: "", payment_terms: "net30" });
    },
    onError: () => toast.error("Failed to add vendor"),
  });

  // Catalogue is a per-item cost stored on the item itself (no vendor).
  const updateItemCostMutation = useMutation({
    mutationFn: ({ id, purchase_cost }: { id: number; purchase_cost: number }) =>
      updateItem(id, { purchase_cost }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["items"] });
      setEditingCost((prev) => {
        const next = { ...prev };
        delete next[vars.id];
        return next;
      });
      // The backend auto-mirrors item changes to QuickBooks when connected,
      // so the new PurchaseCost is pushed to the linked QB item.
      toast.success("Catalogue price updated", {
        description: "Synced to QuickBooks if connected.",
      });
    },
    onError: () => toast.error("Failed to update catalogue price"),
  });

  const saveItemCost = (item: any) => {
    const raw = editingCost[item.id];
    if (raw === undefined) return;
    const value = parseFloat(raw);
    if (isNaN(value) || value < 0) {
      toast.error("Enter a valid price");
      return;
    }
    updateItemCostMutation.mutate({ id: item.id, purchase_cost: value });
  };

  const handleExport = () => {
    const rows = [
      ["PO ID", "Vendor", "Priority", "Total", "Status"],
      ...purchaseOrders.map((o: any) => [
        `PO-${o.id}`, o.vendor_name, o.priority, o.total_amount, o.status,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "procurement_orders.csv"; a.click();
    toast.success("Exported to CSV");
  };

  const filteredOrders = purchaseOrders.filter((o: any) =>
    o.id?.toString().includes(searchQuery) ||
    o.vendor_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Only rows with an action available can be checked, so "select all" never
  // picks up already-received or cancelled orders.
  const isApprovable = (o: any) => o.status === "pending" || o.status === "draft";
  const isReceivable = (o: any) => o.status === "approved" || o.status === "ordered";
  const selectableOrders = filteredOrders.filter((o: any) => isApprovable(o) || isReceivable(o));
  const selectedOrders = purchaseOrders.filter((o: any) => selectedOrderIds.includes(o.id));
  const selectedApprovable = selectedOrders.filter(isApprovable);
  const selectedReceivable = selectedOrders.filter(isReceivable);
  const allSelectableChecked =
    selectableOrders.length > 0 && selectableOrders.every((o: any) => selectedOrderIds.includes(o.id));

  const toggleOrderSelected = (id: number) =>
    setSelectedOrderIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleSelectAll = () =>
    setSelectedOrderIds(allSelectableChecked ? [] : selectableOrders.map((o: any) => o.id));

  const filteredVendors = vendors.filter((v: any) =>
    v.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const vendorOrderCounts = purchaseOrders.reduce((acc: any, o: any) => {
    acc[o.vendor] = (acc[o.vendor] || 0) + 1; return acc;
  }, {});

  return (
    <MainLayout 
      title="Procurement" 
      subtitle="Purchase orders, supplier management, and approvals"
      isLoading={vendorsLoading || ordersLoading}
    >
      <div className="space-y-6 pb-10">

        {/* Department budget panel */}
        {procBudget && (
          <Card className="border-primary/20">
            <CardContent className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Wallet className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold leading-tight">Procurement Budget — {procBudget.period_label}</p>
                    <p className="text-xs text-muted-foreground">
                      Auto-approve limit: {parseFloat(procBudget.auto_approve_limit || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Allocated</p>
                    <p className="font-semibold">{parseFloat(procBudget.total_budget).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Spent</p>
                    <p className="font-semibold text-amber-600">{parseFloat(procBudget.spent).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Remaining</p>
                    <p className={cn("font-semibold", parseFloat(procBudget.remaining) < 0 ? "text-destructive" : "text-emerald-600")}>
                      {parseFloat(procBudget.remaining).toLocaleString()}
                    </p>
                  </div>
                  <div className="w-40">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Utilization</span>
                      <span>{Math.round(procBudget.utilization_pct)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all",
                          procBudget.utilization_pct > 90 ? "bg-destructive" : procBudget.utilization_pct > 70 ? "bg-amber-500" : "bg-primary")}
                        style={{ width: `${Math.min(100, procBudget.utilization_pct)}%` }}
                      />
                    </div>
                  </div>
                </div>
                {user?.role === "admin" && (
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      placeholder="Add amount"
                      value={budgetTopUp}
                      onChange={(e) => setBudgetTopUp(e.target.value)}
                      className="w-32 h-9"
                    />
                    <Button
                      size="sm"
                      disabled={!budgetTopUp || parseFloat(budgetTopUp) <= 0 || topUpBudget.isPending}
                      onClick={() => topUpBudget.mutate()}
                    >
                      <Plus className="h-4 w-4 mr-1" /> Assign Budget
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Active Orders", value: purchaseOrders.filter((o: any) => !["received","cancelled"].includes(o.status)).length, icon: ShoppingCart, variant: "primary" },
            { label: "Total Vendors", value: vendors.length, icon: Building2, variant: "info" },
            { label: "Pending Approval", value: purchaseOrders.filter((o: any) => o.status === "pending").length, icon: Clock, variant: "warning" },
            { label: "Received This Month", value: purchaseOrders.filter((o: any) => o.status === "received").length, icon: CheckCircle, variant: "success" },
          ].map((kpi) => (
            <div key={kpi.label} className={cn(
              "bg-white dark:bg-card border border-border rounded-md shadow-sm p-4 flex items-start gap-3 border-l-2",
              kpi.variant === "primary" ? "border-l-primary" : kpi.variant === "info" ? "border-l-blue-500" :
              kpi.variant === "warning" ? "border-l-amber-500" : "border-l-emerald-500"
            )}>
              <div className={cn("h-9 w-9 shrink-0 rounded flex items-center justify-center",
                kpi.variant === "primary" ? "bg-primary/10 text-primary" : kpi.variant === "info" ? "bg-blue-50 text-blue-600" :
                kpi.variant === "warning" ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
              )}>
                <kpi.icon className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">{kpi.label}</p>
                <p className="text-2xl font-semibold tabular-nums text-foreground mt-0.5">{kpi.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-card border border-border rounded-md p-3 shadow-sm">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search orders or vendors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 w-52 text-sm bg-muted border-0"
              />
            </div>
            <div className="flex rounded border border-border overflow-hidden">
              {([
                { id: "orders", label: "Orders", icon: FileText },
                { id: "vendors", label: "Vendors", icon: Building2 },
                { id: "prices", label: "Catalog", icon: Tag },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors",
                    activeTab === tab.id
                      ? "bg-primary text-white"
                      : "bg-white dark:bg-card text-muted-foreground hover:bg-muted"
                  )}
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExport} className="h-8 text-xs gap-1.5">
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            {activeTab === "vendors" ? (
              <Button size="sm" onClick={() => setShowAddVendorModal(true)} className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90">
                <Plus className="h-3.5 w-3.5" /> Add Vendor
              </Button>
            ) : activeTab === "prices" ? null : (
              <Button size="sm" onClick={() => setShowNewOrderModal(true)} className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90">
                <Plus className="h-3.5 w-3.5" /> New PO
              </Button>
            )}
          </div>
        </div>

        {/* ── ORDERS TAB ── */}
        {activeTab === "orders" && (
          <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm overflow-hidden">
            {canModify && selectedOrderIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-primary/5 px-4 py-2.5">
                <p className="text-xs font-medium text-foreground">
                  {selectedOrderIds.length} order{selectedOrderIds.length === 1 ? "" : "s"} selected
                  <button onClick={() => setSelectedOrderIds([])} className="ml-2 text-muted-foreground hover:text-primary underline">Clear</button>
                </p>
                <div className="flex items-center gap-2">
                  <Button size="sm" className="h-7 px-2 text-xs bg-primary hover:bg-primary/90 text-white"
                    disabled={selectedApprovable.length === 0 || bulkBusy !== null}
                    onClick={() => handleApproveSelected(selectedApprovable)}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                    {bulkBusy === "approve" ? "Approving..." : `Order All (${selectedApprovable.length})`}
                  </Button>
                  <Button size="sm" className="h-7 px-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                    disabled={selectedReceivable.length === 0 || bulkBusy !== null}
                    onClick={() => { setReceiveBatch(selectedReceivable); setSelectedOrder(null); setShowReceiveModal(true); }}>
                    <Package className="h-3 w-3 mr-1" />
                    {bulkBusy === "receive" ? "Receiving..." : `Receive All (${selectedReceivable.length})`}
                  </Button>
                </div>
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    {canModify && (
                      <th className="px-4 py-3 w-10">
                        <input
                          type="checkbox"
                          aria-label="Select all orders"
                          className="h-3.5 w-3.5 cursor-pointer accent-primary align-middle"
                          disabled={selectableOrders.length === 0}
                          checked={allSelectableChecked}
                          onChange={toggleSelectAll}
                        />
                      </th>
                    )}
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">PO ID</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Vendor</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Priority</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Total</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredOrders.length === 0 && (
                    <tr><td colSpan={canModify ? 7 : 6} className="px-4 py-10 text-center text-sm text-muted-foreground">No orders found</td></tr>
                  )}
                  {filteredOrders.map((order: any) => {
                    const sc = statusConfig[order.status] || statusConfig.draft;
                    const pc = priorityConfig[order.priority] || priorityConfig.normal;
                    return (
                      <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                        {canModify && (
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              aria-label={`Select PO-${String(order.id).padStart(4, "0")}`}
                              className="h-3.5 w-3.5 cursor-pointer accent-primary align-middle disabled:cursor-not-allowed disabled:opacity-40"
                              disabled={!isApprovable(order) && !isReceivable(order)}
                              checked={selectedOrderIds.includes(order.id)}
                              onChange={() => toggleOrderSelected(order.id)}
                            />
                          </td>
                        )}
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">PO-{String(order.id).padStart(4, "0")}</td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-foreground">{order.vendor_name}</p>
                          <p className="text-xs text-muted-foreground">Category: Supply</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded border capitalize", pc)}>{order.priority}</span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          ${parseFloat(order.total_amount || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded border", sc.color)}>{sc.label}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {(order.status === "pending" || order.status === "draft") && (
                              <Button size="sm" className="h-7 px-2 text-xs bg-primary hover:bg-primary/90 text-white"
                                disabled={approvingOrderId === order.id || bulkBusy !== null}
                                onClick={() => approveOrderMutation.mutate(order.id)}>
                                <CheckCircle className="h-3 w-3 mr-1" /> {approvingOrderId === order.id ? "Approving..." : "Approve"}
                              </Button>
                            )}
                            {(order.status === "approved" || order.status === "ordered") && (
                              <Button size="sm" className="h-7 px-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                disabled={bulkBusy !== null}
                                onClick={() => { setSelectedOrder(order); setReceiveBatch(null); setShowReceiveModal(true); }}>
                                <Package className="h-3 w-3 mr-1" /> Receive
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary"
                              onClick={() => { setSelectedOrder(order); setShowViewOrderModal(true); }}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── VENDORS TAB ── */}
        {activeTab === "vendors" && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredVendors.length === 0 && (
              <div className="col-span-3 py-16 text-center text-muted-foreground text-sm">
                No vendors found. <button onClick={() => setShowAddVendorModal(true)} className="text-primary hover:underline ml-1">Add one</button>
              </div>
            )}
            {filteredVendors.map((vendor: any) => (
              <div key={vendor.id} className="bg-white dark:bg-card border border-border rounded-md shadow-sm">
                <div className="flex items-start justify-between p-4 border-b border-border">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm shrink-0">
                      {vendor.name?.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{vendor.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{vendor.category?.replace("_", " ") || "Supplier"}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">Active</span>
                </div>

                <div className="p-4 space-y-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] text-muted-foreground font-medium">Quality Rating</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                        <span className="text-sm font-semibold text-foreground">{vendor.rating || "4.8"}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground font-medium">Total Orders</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">{vendorOrderCounts[vendor.id] || 0}</p>
                    </div>
                  </div>
                  <div className="space-y-1 pt-2 border-t border-border">
                    {vendor.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{vendor.email}</span>
                      </div>
                    )}
                    {vendor.phone && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 shrink-0" /> {vendor.phone}
                      </div>
                    )}
                    {vendor.contact_name && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <User className="h-3.5 w-3.5 shrink-0" /> {vendor.contact_name}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex border-t border-border divide-x divide-border">
                  <button
                    onClick={() => { setSelectedVendor(vendor); setShowVendorDetailModal(true); }}
                    className="flex-1 py-2 text-xs font-medium text-primary hover:bg-muted/50 transition-colors flex items-center justify-center gap-1"
                  >
                    <Eye className="h-3.5 w-3.5" /> View Profile
                  </button>
                  <button
                    onClick={() => { setActiveTab("orders"); setSearchQuery(vendor.name); }}
                    className="flex-1 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 transition-colors flex items-center justify-center gap-1"
                  >
                    <FileText className="h-3.5 w-3.5" /> Orders ({vendorOrderCounts[vendor.id] || 0})
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── CATALOG / PRICES TAB (per-item cost, vendor-independent) ── */}
        {activeTab === "prices" && (
          <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm overflow-hidden">
            <div className="flex items-start gap-2 px-4 py-3 border-b border-border bg-muted/30">
              <Tag className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <p className="text-xs text-muted-foreground">
                The catalogue price is each item's cost, independent of vendor. It's pulled from
                QuickBooks, and editing it here pushes the updated cost back to the linked QuickBooks
                item. When you create a purchase order, this price auto-fills as the cost — for
                whichever vendor you choose — and can still be edited on the order.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Item / Material</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">SKU</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Catalogue Cost</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground w-40">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.filter((i: any) => i.category === "raw_material").length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-10 text-center text-sm text-muted-foreground">
                      No raw-material items yet.
                    </td></tr>
                  )}
                  {items
                    .filter((i: any) => i.category === "raw_material")
                    .map((item: any) => {
                      const isEditing = editingCost[item.id] !== undefined;
                      const savedCost = parseFloat(item.purchase_cost || 0);
                      return (
                        <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-medium text-foreground">{item.name}</td>
                          <td className="px-4 py-3 text-muted-foreground">{item.sku || "—"}</td>
                          <td className="px-4 py-3 text-right">
                            {isEditing ? (
                              <div className="flex items-center justify-end gap-1">
                                <span className="text-muted-foreground">$</span>
                                <Input
                                  type="number"
                                  step="0.01"
                                  autoFocus
                                  className="h-8 w-28 text-sm text-right"
                                  value={editingCost[item.id]}
                                  onChange={(e) =>
                                    setEditingCost((prev) => ({ ...prev, [item.id]: e.target.value }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") saveItemCost(item);
                                    if (e.key === "Escape")
                                      setEditingCost((prev) => {
                                        const n = { ...prev };
                                        delete n[item.id];
                                        return n;
                                      });
                                  }}
                                />
                              </div>
                            ) : (
                              <span className="font-semibold tabular-nums">
                                ${savedCost.toFixed(2)}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {isEditing ? (
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  size="sm"
                                  className="h-8 gap-1 bg-primary hover:bg-primary/90"
                                  disabled={updateItemCostMutation.isPending}
                                  onClick={() => saveItemCost(item)}
                                >
                                  <CheckCircle className="h-3.5 w-3.5" /> Save
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8"
                                  onClick={() =>
                                    setEditingCost((prev) => {
                                      const n = { ...prev };
                                      delete n[item.id];
                                      return n;
                                    })
                                  }
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1.5"
                                onClick={() =>
                                  setEditingCost((prev) => ({
                                    ...prev,
                                    [item.id]: savedCost ? String(savedCost) : "",
                                  }))
                                }
                              >
                                <Edit2 className="h-3.5 w-3.5" /> Edit price
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ── MODAL: Receive Goods ── */}
      <AnimatePresence>
        {showReceiveModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-card border border-border rounded-md shadow-xl p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Receive Goods</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {receiveBatch
                      ? `${receiveBatch.length} order${receiveBatch.length === 1 ? "" : "s"} · ${receiveBatch.map((o: any) => `PO-${String(o.id).padStart(4, "0")}`).join(", ")}`
                      : `PO-${String(selectedOrder?.id).padStart(4, "0")} · ${selectedOrder?.vendor_name}`}
                  </p>
                </div>
                <button onClick={() => { setShowReceiveModal(false); setReceiveBatch(null); }} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Destination Warehouse</Label>
                  <Select onValueChange={setSelectedWarehouse} value={selectedWarehouse}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select warehouse" /></SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {warehouses.map((w: any) => <SelectItem key={w.id} value={w.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{w.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button variant="outline" className="flex-1 h-9 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white" onClick={() => { setShowReceiveModal(false); setReceiveBatch(null); }}>Cancel</Button>
                  <Button className="flex-1 h-9 text-sm bg-emerald-600 hover:bg-emerald-700 text-white" disabled={bulkBusy === "receive"} onClick={handleReceiveOrder}>
                    {bulkBusy === "receive" ? "Receiving..." : "Confirm Receipt"}
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: View Order ── */}
      <AnimatePresence>
        {showViewOrderModal && selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-card border border-border rounded-md shadow-xl">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div>
                  <h3 className="text-base font-semibold text-foreground">PO-{String(selectedOrder.id).padStart(4, "0")}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{selectedOrder.vendor_name}</p>
                </div>
                <button onClick={() => setShowViewOrderModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Status", value: statusConfig[selectedOrder.status]?.label || selectedOrder.status },
                    { label: "Priority", value: selectedOrder.priority },
                    { label: "Total", value: `$${parseFloat(selectedOrder.total_amount || 0).toLocaleString()}` },
                    { label: "Expected Delivery", value: selectedOrder.expected_delivery || "—" },
                  ].map((f) => (
                    <div key={f.label}>
                      <p className="text-[10px] text-muted-foreground font-medium">{f.label}</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5 capitalize">{f.value}</p>
                    </div>
                  ))}
                </div>
                {selectedOrder.items?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Line Items</p>
                    <div className="border border-border rounded divide-y divide-border">
                      {selectedOrder.items.map((it: any, i: number) => (
                        <div key={i} className="flex justify-between px-3 py-2 text-xs">
                          <span className="text-foreground">{it.item_name || `Item #${it.item}`}</span>
                          <span className="tabular-nums text-muted-foreground">{it.quantity} × ${it.unit_price}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="p-5 border-t border-border">
                <Button variant="outline" className="w-full h-9 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white" onClick={() => setShowViewOrderModal(false)}>Close</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: New Purchase Order ── */}
      <AnimatePresence>
        {showNewOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl bg-white dark:bg-card border border-border rounded-md shadow-xl">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div>
                  <h3 className="text-base font-semibold text-foreground">New Purchase Order</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Create and submit for approval</p>
                </div>
                <button onClick={() => setShowNewOrderModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-6">
                {/* Left column */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Vendor *</Label>
                    <Select onValueChange={(val) => setNewOrder({ ...newOrder, vendor: val })} value={newOrder.vendor}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select vendor" /></SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        {vendors.map((v: any) => <SelectItem key={v.id} value={v.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{v.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Priority</Label>
                    <Select onValueChange={(val: any) => setNewOrder({ ...newOrder, priority: val })} value={newOrder.priority}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        <SelectItem value="normal" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Normal</SelectItem>
                        <SelectItem value="high" className="text-sm text-foreground hover:bg-muted focus:bg-muted">High</SelectItem>
                        <SelectItem value="urgent" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Expected Delivery</Label>
                    <Input type="date" className="h-9 text-sm" value={newOrder.expected_delivery}
                      onChange={(e) => setNewOrder({ ...newOrder, expected_delivery: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Add Line Item</Label>
                    <div className="flex gap-2">
                      <Select onValueChange={(val) => {
                        const price = getCatalogPrice(val);
                        setNewItem({ ...newItem, item: val, unit_price: price });
                      }} value={newItem.item}>
                        <SelectTrigger className="h-9 text-sm flex-1"><SelectValue placeholder="Item" /></SelectTrigger>
                        <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                          {items.filter((i: any) => i.category === "raw_material").map((i: any) => <SelectItem key={i.id} value={i.id.toString()} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{i.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Input type="number" placeholder="Qty" className="h-9 text-sm w-16"
                        value={newItem.quantity || ""} onChange={(e) => setNewItem({ ...newItem, quantity: parseFloat(e.target.value) || 0 })} />
                      <Button type="button" size="icon" className="h-9 w-9 shrink-0 bg-primary hover:bg-primary/90"
                        onClick={() => {
                          if (!newItem.item || !newItem.quantity) { toast.error("Select an item and enter quantity"); return; }
                          setNewOrder({ ...newOrder, items: [...newOrder.items, { ...newItem }] });
                          setNewItem({ item: "", quantity: 0, unit_price: 0 });
                        }}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {/* Unit price — pre-filled from the catalogue, editable */}
                    <div className="flex items-center gap-2 mt-2">
                      <Label className="text-xs text-muted-foreground whitespace-nowrap">Unit Price ($)</Label>
                      <div className="relative flex-1">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="h-9 text-sm pl-5"
                          value={newItem.unit_price || ""}
                          onChange={(e) =>
                            setNewItem({ ...newItem, unit_price: parseFloat(e.target.value) || 0 })
                          }
                        />
                      </div>
                      {newItem.item && (
                        <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                          catalogue ${getCatalogPrice(newItem.item).toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right column — manifest */}
                <div className="space-y-4">
                  <div className="border border-border rounded-md overflow-hidden">
                    <div className="px-3 py-2 bg-muted/40 border-b border-border">
                      <p className="text-xs font-semibold text-foreground">Order Manifest</p>
                    </div>
                    <div className="min-h-[140px] divide-y divide-border">
                      {newOrder.items.length === 0 && (
                        <p className="text-xs text-muted-foreground text-center py-10">No items added yet</p>
                      )}
                      {newOrder.items.map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between px-3 py-2 text-xs group">
                          <span className="text-foreground truncate mr-2">{items.find((i: any) => i.id.toString() === it.item)?.name || it.item}</span>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="tabular-nums text-muted-foreground">
                              {it.quantity} × ${Number(it.unit_price || 0).toFixed(2)}
                            </span>
                            <span className="tabular-nums font-medium text-foreground w-14 text-right">
                              ${(it.quantity * Number(it.unit_price || 0)).toFixed(2)}
                            </span>
                            <button onClick={() => setNewOrder({ ...newOrder, items: newOrder.items.filter((_, i) => i !== idx) })}
                              className="text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="px-3 py-2 border-t border-border bg-muted/20 flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">Estimated Total</span>
                      <span className="text-sm font-semibold tabular-nums text-foreground">
                        ${orderTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                  <Button className="w-full h-9 text-sm bg-primary hover:bg-primary/90 text-white"
                    disabled={!newOrder.vendor || newOrder.items.length === 0 || createOrderMutation.isPending}
                    onClick={() => createOrderMutation.mutate(newOrder)}>
                    {createOrderMutation.isPending ? "Submitting..." : "Create & Submit for Approval"}
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: Add Vendor ── */}
      <AnimatePresence>
        {showAddVendorModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-card border border-border rounded-md shadow-xl">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Add Vendor</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Register a new supplier in the system</p>
                </div>
                <button onClick={() => setShowAddVendorModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-xs font-medium">Company Name *</Label>
                    <Input className="h-9 text-sm" placeholder="e.g. AluTech Packaging Ltd."
                      value={newVendor.name} onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Category *</Label>
                    <Select value={newVendor.category} onValueChange={(val) => setNewVendor({ ...newVendor, category: val })}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        <SelectItem value="raw_materials" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Raw Materials</SelectItem>
                        <SelectItem value="packaging" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Packaging</SelectItem>
                        <SelectItem value="chemicals" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Chemicals</SelectItem>
                        <SelectItem value="equipment" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Equipment</SelectItem>
                        <SelectItem value="logistics" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Logistics</SelectItem>
                        <SelectItem value="other" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Payment Terms</Label>
                    <Select value={newVendor.payment_terms} onValueChange={(val) => setNewVendor({ ...newVendor, payment_terms: val })}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        <SelectItem value="immediate" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Immediate</SelectItem>
                        <SelectItem value="net15" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Net 15</SelectItem>
                        <SelectItem value="net30" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Net 30</SelectItem>
                        <SelectItem value="net60" className="text-sm text-foreground hover:bg-muted focus:bg-muted">Net 60</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Contact Name</Label>
                    <Input className="h-9 text-sm" placeholder="Full name"
                      value={newVendor.contact_name} onChange={(e) => setNewVendor({ ...newVendor, contact_name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Phone</Label>
                    <Input className="h-9 text-sm" placeholder="+91 98765 43210"
                      value={newVendor.phone} onChange={(e) => setNewVendor({ ...newVendor, phone: e.target.value })} />
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-xs font-medium">Email</Label>
                    <Input type="email" className="h-9 text-sm" placeholder="vendor@company.com"
                      value={newVendor.email} onChange={(e) => setNewVendor({ ...newVendor, email: e.target.value })} />
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-xs font-medium">Address</Label>
                    <Input className="h-9 text-sm" placeholder="Street, City, State"
                      value={newVendor.address} onChange={(e) => setNewVendor({ ...newVendor, address: e.target.value })} />
                  </div>
                </div>
              </div>

              <div className="flex gap-2 p-5 border-t border-border">
                <Button variant="outline" className="flex-1 h-9 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white" onClick={() => setShowAddVendorModal(false)}>Cancel</Button>
                <Button className="flex-1 h-9 text-sm bg-primary hover:bg-primary/90 text-white"
                  disabled={!newVendor.name || createVendorMutation.isPending}
                  onClick={() => createVendorMutation.mutate(newVendor)}>
                  {createVendorMutation.isPending ? "Saving..." : "Add Vendor"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: Vendor Detail ── */}
      <AnimatePresence>
        {showVendorDetailModal && selectedVendor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-card border border-border rounded-md shadow-xl">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div>
                  <h3 className="text-base font-semibold text-foreground">{selectedVendor.name}</h3>
                  <p className="text-xs text-muted-foreground capitalize mt-0.5">{selectedVendor.category?.replace("_", " ") || "Supplier"}</p>
                </div>
                <button onClick={() => setShowVendorDetailModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Quality Rating", value: `${selectedVendor.rating || "4.8"} / 5.0` },
                    { label: "Total Orders", value: vendorOrderCounts[selectedVendor.id] || 0 },
                    { label: "Payment Terms", value: selectedVendor.payment_terms || "Net 30" },
                    { label: "Status", value: "Active" },
                  ].map((f) => (
                    <div key={f.label}>
                      <p className="text-[10px] text-muted-foreground font-medium">{f.label}</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">{f.value}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 pt-3 border-t border-border">
                  {selectedVendor.contact_name && <div className="flex items-center gap-2 text-sm"><User className="h-4 w-4 text-muted-foreground" />{selectedVendor.contact_name}</div>}
                  {selectedVendor.email && <div className="flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-muted-foreground" />{selectedVendor.email}</div>}
                  {selectedVendor.phone && <div className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-muted-foreground" />{selectedVendor.phone}</div>}
                  {selectedVendor.address && <div className="flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 text-muted-foreground" />{selectedVendor.address}</div>}
                </div>
              </div>
              <div className="flex gap-2 p-5 border-t border-border">
                <Button variant="outline" className="flex-1 h-9 text-sm" onClick={() => setShowVendorDetailModal(false)}>Close</Button>
                <Button className="flex-1 h-9 text-sm bg-primary hover:bg-primary/90 text-white"
                  onClick={() => { setShowVendorDetailModal(false); setNewOrder({ ...newOrder, vendor: selectedVendor.id.toString() }); setShowNewOrderModal(true); }}>
                  Create PO for this Vendor
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </MainLayout>
  );
}
