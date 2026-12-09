import { useState, useMemo } from "react";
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
  Trash2,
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
  getVendorEmails,
  updatePurchaseOrder,
  bulkOrderPurchaseOrders,
  bulkDeleteVendorEmails,
  payPurchaseOrderBill,
  getVendorPrices,
  createVendorPrice,
  updateVendorPrice,
  deleteVendorPrice,
  getPurchaseRequisitions,
  convertRequisitionToPO,
  approvePurchaseRequisition,
} from "@/lib/api";
import { EmailEditor } from "@/components/procurement/EmailEditor";
import { ScheduledOrdersPanel } from "@/components/procurement/ScheduledOrdersPanel";
import { UnitSelect, useUnits } from "@/components/uom/UnitSelect";
import { ReceiveGoodsLines, receiveQuantity } from "@/components/procurement/ReceiveGoodsLines";

const money = (v: any) => `$${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const shortDate = (d?: string | null) =>
  d ? new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "";

/** Vendor bill / payment status of a purchase order (from its `billing` summary). */
function PaymentBadge({ billing }: { billing?: any }) {
  const state = billing?.state || "not_billed";
  const styles: Record<string, [string, string]> = {
    not_billed: ["Not billed", "bg-slate-50 text-slate-500 border-slate-200"],
    open: [billing?.due_date ? `Unpaid · due ${shortDate(billing.due_date)}` : "Unpaid", "bg-amber-50 text-amber-700 border-amber-200"],
    partial: [`Part paid · ${money(billing?.balance_due)} due`, "bg-blue-50 text-blue-700 border-blue-200"],
    overdue: [`Overdue · due ${shortDate(billing?.due_date)}`, "bg-red-50 text-red-700 border-red-200"],
    paid: [billing?.last_payment_date ? `Paid ${shortDate(billing.last_payment_date)}` : "Paid", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  };
  const [label, color] = styles[state] || styles.not_billed;
  return <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap", color)}>{label}</span>;
}

const isPayable = (billing?: any) => ["open", "partial", "overdue"].includes(billing?.state);

const statusConfig: Record<string, { label: string; color: string }> = {
  draft:     { label: "Draft",     color: "bg-slate-100 text-slate-500 border-slate-200" },
  pending:   { label: "Pending",   color: "bg-amber-50 text-amber-700 border-amber-200" },
  approved:  { label: "Approved",  color: "bg-blue-50 text-blue-700 border-blue-200" },
  ordered:   { label: "Ordered",   color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  partially_received: { label: "Partially Received", color: "bg-orange-50 text-orange-700 border-orange-200" },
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
  const [activeTab, setActiveTab] = useState<"orders" | "requisitions" | "history" | "mail" | "vendors" | "prices" | "scheduled">("orders");
  const [selectedReqForModal, setSelectedReqForModal] = useState<any>(null);
  const [convertingReqId, setConvertingReqId] = useState<number | null>(null);
  // Mail Center filters
  const [mailStatusFilter, setMailStatusFilter] = useState<"all" | "draft" | "sent">("all");
  const [mailVendorFilter, setMailVendorFilter] = useState<string>("all");

  // Order modal
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [showViewOrderModal, setShowViewOrderModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  // Paying an order's vendor bill (admins only; the server enforces it too).
  const isAdmin = user?.role === "admin";
  const [payingOrder, setPayingOrder] = useState<any>(null);
  const [payForm, setPayForm] = useState({ amount: "", method: "bank_transfer", reference: "", payment_date: "" });
  const [selectedWarehouse, setSelectedWarehouse] = useState("");
  // Quantity typed per PO line when receiving part of an order (po item id -> value).
  const [receiveQty, setReceiveQty] = useState<Record<number, string>>({});
  const [newOrder, setNewOrder] = useState({
    vendor: "",
    priority: "normal" as "normal" | "high" | "urgent",
    expected_delivery: "",
    items: [] as { item: string; quantity: number; unit_price: number; unit?: number | null }[],
  });
  const [newItem, setNewItem] = useState<{ item: string; quantity: number; unit_price: number; unit?: number | null }>({ item: "", quantity: 0, unit_price: 0, unit: null });
  const { data: unitList = [] } = useUnits();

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

  // Order detail modal: tab, notes draft, and which email is open
  const [orderTab, setOrderTab] = useState<"details" | "emails">("details");
  const [orderNotes, setOrderNotes] = useState("");
  const [notesDirty, setNotesDirty] = useState(false);
  const [activeEmailId, setActiveEmailId] = useState<number | null>(null);
  // Mail Center opens an email in its own modal, independent of the order modal.
  const [mailCenterEmailId, setMailCenterEmailId] = useState<number | null>(null);
  const [selectedEmailIds, setSelectedEmailIds] = useState<number[]>([]);
  // Confirmation for destructive clears: null, an id, or "selected"/"all".
  const [confirmDelete, setConfirmDelete] = useState<null | number | "selected" | "all">(null);

  const [approvingOrderId, setApprovingOrderId] = useState<number | null>(null);
  // Bulk selection on the orders table
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [bulkBusy, setBulkBusy] = useState<null | "approve" | "receive">(null);
  // When set, the Receive modal is confirming a batch instead of one order.
  const [receiveBatch, setReceiveBatch] = useState<any[] | null>(null);
  // Catalogue: inline per-item cost editing (itemId -> draft value)
  const [editingCost, setEditingCost] = useState<Record<number, string>>({});
  // Catalogue: vendor assignment form (null = closed). id is set when editing.
  const [vendorAssign, setVendorAssign] = useState<null | {
    item: any; id?: number; vendor: string; unit_price: string; min_order_qty: string; lead_time_days: string;
  }>(null);

  // Queries
  const { data: vendors = [], isLoading: vendorsLoading } = useQuery({ queryKey: ["vendors"], queryFn: async () => (await getVendors()).data });
  const { data: purchaseOrders = [], isLoading: ordersLoading } = useQuery({ queryKey: ["purchase-orders"], queryFn: async () => (await getPurchaseOrders()).data });
  const { data: items = [] } = useQuery({ queryKey: ["items"], queryFn: async () => (await getItems()).data });
  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: async () => (await getWarehouses()).data });
  const { data: vendorPrices = [] } = useQuery({
    queryKey: ["vendor-prices"],
    queryFn: async () => (await getVendorPrices()).data,
    enabled: activeTab === "prices",
  });

  const { data: requisitions = [], isLoading: requisitionsLoading, refetch: refetchRequisitions } = useQuery({
    queryKey: ["purchase-requisitions"],
    queryFn: async () => {
      const res = await getPurchaseRequisitions();
      return Array.isArray(res.data) ? res.data : (res.data?.results || []);
    },
  });

  const convertRequisitionMutation = useMutation({
    mutationFn: async ({ id, vendor_id }: { id: number; vendor_id?: number }) => {
      const payload: any = vendor_id ? { vendor_id } : {};
      return convertRequisitionToPO(id, payload);
    },
    onSuccess: (res) => {
      toast.success(res.data?.message || "Requisition converted to Purchase Order successfully!");
      refetchRequisitions();
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
      setSelectedReqForModal(null);
      setConvertingReqId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to convert requisition to Purchase Order");
      setConvertingReqId(null);
    },
  });

  const approveRequisitionMutation = useMutation({
    mutationFn: async (id: number) => {
      return approvePurchaseRequisition(id);
    },
    onSuccess: (res) => {
      toast.success(`Requisition ${res.data?.requisition_number} approved!`);
      refetchRequisitions();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to approve requisition");
    },
  });

  const pendingRequisitionsCount = useMemo(() => {
    return requisitions.filter((r: any) => r.status !== "converted" && r.status !== "cancelled").length;
  }, [requisitions]);

  const filteredRequisitions = useMemo(() => {
    return requisitions.filter((r: any) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        r.requisition_number?.toLowerCase().includes(q) ||
        r.production_plan_number?.toLowerCase().includes(q) ||
        r.sales_order_number?.toLowerCase().includes(q) ||
        r.warehouse_name?.toLowerCase().includes(q) ||
        r.status?.toLowerCase().includes(q)
      );
    });
  }, [requisitions, searchQuery]);

  // All vendor emails, for both the order-detail Emails tab and the Mail Center.
  const { data: vendorEmails = [] } = useQuery({
    queryKey: ["vendor-emails"],
    queryFn: async () => (await getVendorEmails()).data,
  });

  // Emails covering the order currently open in the detail modal. An email can
  // cover several orders, so match on membership rather than equality.
  const orderEmails = useMemo(
    () =>
      selectedOrder
        ? vendorEmails.filter((em: any) =>
            (em.purchase_orders ?? []).includes(selectedOrder.id))
        : [],
    [vendorEmails, selectedOrder]
  );
  const activeEmail = vendorEmails.find((em: any) => em.id === activeEmailId) ?? null;
  const mailCenterEmail = vendorEmails.find((em: any) => em.id === mailCenterEmailId) ?? null;

  const openOrderModal = (order: any) => {
    setSelectedOrder(order);
    setOrderTab("details");
    setOrderNotes(order.notes || "");
    setNotesDirty(false);
    const first = vendorEmails.find((em: any) => (em.purchase_orders ?? []).includes(order.id));
    setActiveEmailId(first?.id ?? null);
    setShowViewOrderModal(true);
  };

  const closeOrderModal = () => {
    setShowViewOrderModal(false);
    setActiveEmailId(null);
    setNotesDirty(false);
  };

  // Mail Center list: searchable by subject, vendor or PO number, then filtered
  // by status and vendor.
  const filteredEmails = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return vendorEmails.filter((em: any) => {
      if (mailStatusFilter !== "all" && em.status !== mailStatusFilter) return false;
      if (mailVendorFilter !== "all" && String(em.vendor) !== mailVendorFilter) return false;
      if (!q) return true;
      return (
        em.subject?.toLowerCase().includes(q) ||
        em.vendor_name?.toLowerCase().includes(q) ||
        em.to_email?.toLowerCase().includes(q) ||
        (em.purchase_order_numbers ?? []).some((n: string) => n.toLowerCase().includes(q))
      );
    });
  }, [vendorEmails, searchQuery, mailStatusFilter, mailVendorFilter]);

  const draftCount = vendorEmails.filter((em: any) => em.status === "draft").length;

  // Only drafts are deletable; sent mail is part of the order's record.
  const selectedDeletableEmails = filteredEmails.filter(
    (em: any) => em.status !== "sent" && selectedEmailIds.includes(em.id)
  );
  const deletableInView = filteredEmails.filter((em: any) => em.status !== "sent");
  const allEmailsChecked =
    deletableInView.length > 0 &&
    deletableInView.every((em: any) => selectedEmailIds.includes(em.id));

  const toggleEmailSelected = (id: number) =>
    setSelectedEmailIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const toggleSelectAllEmails = () =>
    setSelectedEmailIds(allEmailsChecked ? [] : deletableInView.map((em: any) => em.id));

  const deleteEmailsMutation = useMutation({
    mutationFn: (payload: { ids?: number[]; all_drafts?: boolean }) =>
      bulkDeleteVendorEmails(payload),
    onSuccess: (res: any) => {
      const { deleted = 0, protected_sent = [] } = res.data ?? {};
      queryClient.invalidateQueries({ queryKey: ["vendor-emails"] });
      setSelectedEmailIds([]);
      setMailCenterEmailId(null);
      toast.success(`${deleted} draft${deleted === 1 ? "" : "s"} deleted`, {
        description: protected_sent.length
          ? `${protected_sent.length} sent email${protected_sent.length === 1 ? "" : "s"} kept — sent mail cannot be deleted.`
          : undefined,
      });
    },
    onError: (err: any) =>
      toast.error("Could not delete", {
        description: err?.response?.data?.error || "Unknown error",
      }),
  });

  const saveNotesMutation = useMutation({
    mutationFn: () => updatePurchaseOrder(selectedOrder.id, { notes: orderNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      setNotesDirty(false);
      toast.success("Note saved");
    },
    onError: () => toast.error("Could not save note"),
  });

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

  const missingBasePriceCount = items.filter(
    (i: any) => i.category === "raw_material" && !(parseFloat(i.purchase_cost || 0) > 0)
  ).length;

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
          ...(it.unit ? { unit_of_measure: it.unit } : {}),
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
    let heldForQc = 0;
    const failures: string[] = [];
    for (const order of targets) {
      try {
        // One order: the quantities typed in the modal. A batch receives everything outstanding.
        const lines = !receiveBatch
          ? (order.items || [])
              .filter((l: any) => Number(l.remaining_quantity ?? l.quantity) > 0)
              .map((l: any) => ({ po_item: l.id, quantity: receiveQuantity(l, receiveQty) }))
              .filter((l: any) => l.quantity > 0)
          : undefined;
        if (lines && lines.length === 0) throw { response: { data: { error: "Enter a quantity to receive." } } };
        const res = await createGoodsReceipt({ purchase_order: order.id, warehouse, ...(lines ? { lines } : {}) });
        succeeded += 1;
        if (res?.data?.held_for_qc) heldForQc += 1;
      } catch (err: any) {
        const data = err?.response?.data;
        const msg = data?.error || data?.lines || data?.detail || "Receipt failed";
        failures.push(`PO-${String(order.id).padStart(4, "0")}: ${msg}`);
      }
    }

    queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
    queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
    queryClient.invalidateQueries({ queryKey: ["stock"] });
    queryClient.invalidateQueries({ queryKey: ["procurement-budget"] });
    setBulkBusy(null);

    if (succeeded > 0) {
      if (heldForQc > 0) {
        // Incoming QC is required: received goods are held until Quality approves.
        toast.success(
          targets.length === 1 ? "Goods received — waiting for incoming QC" : `${succeeded} order${succeeded === 1 ? "" : "s"} received — waiting for incoming QC`,
          { description: "They will be added to inventory when Quality approves the incoming inspection (Quality page).", duration: 8000 },
        );
      } else {
        toast.success(
          targets.length === 1
            ? "Goods received and added to inventory"
            : `${succeeded} order${succeeded === 1 ? "" : "s"} received into inventory`
        );
      }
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
      setReceiveQty({});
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
      queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
      // Placing a single order is its own ordering action and drafts its own
      // email, so the Mail Center list needs refreshing too.
      queryClient.invalidateQueries({ queryKey: ["vendor-emails"] });
      toast.success("Purchase Order Placed", { description: "Draft email created for the vendor." });
    },
    onError: () => toast.error("Failed to approve order"),
    onSettled: () => { setApprovingOrderId(null); },
  });

  // Places the selected orders in ONE request, so the server groups them into a
  // single email per vendor. Sending them one at a time would produce a separate
  // email per order, since each request cannot see the rest of the selection.
  const handleApproveSelected = async (orders: any[]) => {
    if (orders.length === 0) return;
    setBulkBusy("approve");
    try {
      const res = await bulkOrderPurchaseOrders(orders.map((o) => o.id));
      const { ordered = [], rejected = [], emails_created = [] } = res.data ?? {};

      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
      queryClient.invalidateQueries({ queryKey: ["vendor-emails"] });
      setSelectedOrderIds([]);

      if (ordered.length > 0) {
        // Report the grouping explicitly — it is the whole point of the batch
        // call, and otherwise invisible until the user opens Mail Center.
        const emailNote =
          emails_created.length === 0
            ? "No vendor emails drafted (check vendor email addresses)."
            : emails_created.length === 1
              ? `1 draft email created for ${emails_created[0].vendor}.`
              : `${emails_created.length} draft emails created, one per vendor.`;
        toast.success(
          `${ordered.length} order${ordered.length === 1 ? "" : "s"} placed`,
          { description: emailNote }
        );
      }
      if (rejected.length > 0) {
        toast.error(`${rejected.length} order${rejected.length === 1 ? "" : "s"} could not be placed`, {
          description: rejected
            .slice(0, 3)
            .map((r: any) => `PO-${String(r.id).padStart(4, "0")}: ${r.error}`)
            .join(" • "),
        });
      }
    } catch (err: any) {
      toast.error("Could not place orders", {
        description: err?.response?.data?.error || err?.response?.data?.detail || "Unknown error",
      });
    } finally {
      setBulkBusy(null);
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

  const saveVendorAssignMutation = useMutation({
    mutationFn: (f: NonNullable<typeof vendorAssign>) => {
      const payload = {
        vendor: parseInt(f.vendor),
        item: f.item.id,
        unit_price: parseFloat(f.unit_price),
        min_order_qty: parseFloat(f.min_order_qty || "1"),
        lead_time_days: parseInt(f.lead_time_days || "7"),
        is_active: true,
      };
      return f.id ? updateVendorPrice(f.id, payload) : createVendorPrice(payload);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["vendor-prices"] });
      toast.success("Vendor assigned", {
        description: `${res.data.vendor_name} supplies ${res.data.item_name} at $${parseFloat(res.data.unit_price).toFixed(2)}.`,
      });
      setVendorAssign(null);
    },
    onError: (e: any) => {
      const d = e?.response?.data || {};
      const msg = d.vendor || d.item || d.unit_price || d.non_field_errors || d.detail || e.message;
      toast.error("Could not assign vendor", { description: [].concat(msg).join(" ") });
    },
  });

  const removeVendorAssignMutation = useMutation({
    mutationFn: (id: number) => deleteVendorPrice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-prices"] });
      toast.success("Vendor removed from this ingredient");
    },
    onError: () => toast.error("Could not remove vendor"),
  });

  const openVendorAssign = (item: any, existing?: any) => {
    setVendorAssign({
      item,
      id: existing?.id,
      vendor: existing ? String(existing.vendor) : "",
      unit_price: existing ? String(parseFloat(existing.unit_price)) : (parseFloat(item.purchase_cost || 0) ? String(parseFloat(item.purchase_cost)) : ""),
      min_order_qty: existing ? String(existing.min_order_qty) : "1",
      lead_time_days: existing ? String(existing.lead_time_days) : "7",
    });
  };

  // Picking a vendor that already supplies this ingredient edits that entry
  // instead of creating a duplicate (one price per vendor per ingredient).
  const pickAssignVendor = (vendorId: string) => {
    if (!vendorAssign) return;
    const existing = vendorPrices.find(
      (vp: any) => vp.item === vendorAssign.item.id && String(vp.vendor) === vendorId
    );
    if (existing) openVendorAssign(vendorAssign.item, existing);
    else setVendorAssign({ ...vendorAssign, id: undefined, vendor: vendorId });
  };

  const submitVendorAssign = () => {
    if (!vendorAssign) return;
    const price = parseFloat(vendorAssign.unit_price);
    if (!vendorAssign.vendor) return toast.error("Choose a vendor");
    if (isNaN(price) || price < 0) return toast.error("Enter a valid unit price");
    saveVendorAssignMutation.mutate(vendorAssign);
  };

  const openPayBill = (order: any) => {
    setPayingOrder(order);
    setPayForm({
      amount: order.billing?.balance_due || "",
      method: "bank_transfer",
      reference: "",
      payment_date: new Date().toISOString().slice(0, 10),
    });
  };

  const payBillMutation = useMutation({
    mutationFn: () => payPurchaseOrderBill(payingOrder.id, payForm),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      if (selectedOrder?.id === res.data.id) setSelectedOrder(res.data);
      toast.success(`Payment recorded for PO-${String(res.data.id).padStart(4, "0")}`, {
        description: `${money(payForm.amount)} paid to ${res.data.vendor_name}. Accounts Payable and the ledger are updated.`,
      });
      setPayingOrder(null);
    },
    onError: (e: any) => toast.error("Payment failed", { description: e?.response?.data?.error || e.message }),
  });

  const submitPayBill = () => {
    const amount = parseFloat(payForm.amount);
    const balance = parseFloat(payingOrder?.billing?.balance_due || "0");
    if (!(amount > 0)) return void toast.error("Enter an amount greater than zero");
    if (amount > balance) return void toast.error(`Amount exceeds the balance due (${money(balance)})`);
    payBillMutation.mutate();
  };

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

  const matchesSearch = (o: any) =>
    o.id?.toString().includes(searchQuery) ||
    o.vendor_name?.toLowerCase().includes(searchQuery.toLowerCase());

  // Only rows with an action available can be checked, so "select all" never
  // picks up already-received or cancelled orders.
  const isApprovable = (o: any) => o.status === "pending" || o.status === "draft";
  const isReceivable = (o: any) => o.status === "approved" || o.status === "ordered" || o.status === "partially_received";

  // An order leaves the working queue once it is received or cancelled —
  // there is nothing left to do on it, so it belongs in History. Anything
  // still awaiting approval or delivery stays on the Orders tab.
  const isHistorical = (o: any) => o.status === "received" || o.status === "cancelled";

  const activeOrders = purchaseOrders.filter((o: any) => !isHistorical(o));
  const historyOrders = purchaseOrders
    .filter(isHistorical)
    .sort((a: any, b: any) => (b.id ?? 0) - (a.id ?? 0));

  const filteredOrders = activeOrders.filter(matchesSearch);
  const filteredHistory = historyOrders.filter(matchesSearch);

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

        {missingBasePriceCount > 0 && activeTab !== "prices" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-900/40 dark:bg-amber-900/10">
            <p className="text-sm text-amber-800 dark:text-amber-300">
              <AlertTriangle className="inline h-4 w-4 mr-1.5 -mt-0.5" />
              {missingBasePriceCount} {missingBasePriceCount === 1 ? "ingredient has" : "ingredients have"} no base
              price, so purchase orders, inventory value and production cost for {missingBasePriceCount === 1 ? "it" : "them"} start at $0.
            </p>
            <Button size="sm" variant="outline" className="h-8" onClick={() => setActiveTab("prices")}>
              Set up prices
            </Button>
          </div>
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
                { id: "orders", label: "Orders", icon: FileText, count: activeOrders.length },
                { id: "requisitions", label: "Requisitions", icon: ShoppingCart, count: pendingRequisitionsCount },
                { id: "history", label: "History", icon: Clock, count: historyOrders.length },
                { id: "mail", label: "Mail Center", icon: Mail, count: draftCount },
                { id: "vendors", label: "Vendors", icon: Building2, count: null },
                { id: "prices", label: "Catalog", icon: Tag, count: null },
                { id: "scheduled", label: "Scheduled", icon: Clock, count: null },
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
                  {tab.count !== null && tab.count > 0 && (
                    <span className={cn(
                      "text-[10px] font-semibold rounded px-1",
                      activeTab === tab.id ? "bg-white/20" : "bg-muted"
                    )}>
                      {tab.count}
                    </span>
                  )}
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
            ) : !canModify || activeTab === "prices" || activeTab === "history" || activeTab === "mail" || activeTab === "requisitions" || activeTab === "scheduled" ? null : (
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
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Payment</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredOrders.length === 0 && (
                    <tr><td colSpan={canModify ? 8 : 7} className="px-4 py-10 text-center text-sm text-muted-foreground">No orders found</td></tr>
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
                          {order.status === "received" && (order.awaiting_qc || []).length > 0 && (
                            <span
                              className="ml-1 text-[10px] font-semibold px-2 py-0.5 rounded border bg-amber-50 text-amber-700 border-amber-200"
                              title={`Held at incoming QC, not in stock yet: ${(order.awaiting_qc || []).map((l: any) => `${l.quantity} ${l.unit} ${l.item}`).join(", ")}. Quality must approve it.`}
                            >
                              Awaiting QC
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <PaymentBadge billing={order.billing} />
                            {isAdmin && isPayable(order.billing) && (
                              <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => openPayBill(order)}>
                                <Wallet className="h-3 w-3 mr-1" /> Pay
                              </Button>
                            )}
                          </div>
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
                            {(order.status === "approved" || order.status === "ordered" || order.status === "partially_received") && (
                              <Button size="sm" className="h-7 px-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                disabled={bulkBusy !== null}
                                onClick={() => { setSelectedOrder(order); setReceiveBatch(null); setReceiveQty({}); setShowReceiveModal(true); }}>
                                <Package className="h-3 w-3 mr-1" /> {order.status === "partially_received" ? "Receive more" : "Receive"}
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary"
                              onClick={() => openOrderModal(order)}>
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

        {/* ── REQUISITIONS TAB ── */}
        {activeTab === "requisitions" && (
          <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Requisition #</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Plan / Source</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Warehouse</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Shortage Items</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Created</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Linked PO</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRequisitions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">
                        {requisitionsLoading ? "Loading purchase requisitions..." : "No purchase requisitions found"}
                      </td>
                    </tr>
                  ) : (
                    filteredRequisitions.map((req: any) => {
                      const isConverted = req.status === "converted";
                      const isApproved = req.status === "approved";
                      const isDraft = req.status === "draft" || req.status === "submitted";
                      return (
                        <tr key={req.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">
                            {req.requisition_number}
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-xs font-medium text-foreground">
                              {req.production_plan_number || (req.production_plan ? `Plan #${req.production_plan}` : "Manual")}
                            </p>
                            {req.sales_order_number && (
                              <p className="text-[10px] text-muted-foreground">SO: {req.sales_order_number}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {req.warehouse_name || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-xs text-foreground font-medium">
                              {(req.items || []).length} item{(req.items || []).length === 1 ? "" : "s"}
                            </div>
                            <div className="text-[10px] text-muted-foreground truncate max-w-[200px]">
                              {(req.items || []).map((it: any) => `${it.shortage_quantity} ${it.uom || ''} ${it.item_name || ''}`).join(", ") || "—"}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {req.created_at ? new Date(req.created_at).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span className={cn(
                              "text-[10px] font-semibold px-2 py-0.5 rounded border capitalize",
                              isConverted ? "bg-purple-50 text-purple-700 border-purple-200"
                              : isApproved ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : req.status === "cancelled" ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                            )}>
                              {req.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                            {req.linked_po_id ? `PO-${String(req.linked_po_id).padStart(4, "0")}` : "—"}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {canModify && !isConverted && req.status !== "cancelled" && (
                                <>
                                  {isDraft && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 px-2 text-xs"
                                      disabled={approveRequisitionMutation.isPending}
                                      onClick={() => approveRequisitionMutation.mutate(req.id)}
                                    >
                                      Approve
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    className="h-7 px-2.5 text-xs bg-primary hover:bg-primary/90 text-white font-medium gap-1"
                                    disabled={convertingReqId === req.id}
                                    onClick={() => {
                                      setConvertingReqId(req.id);
                                      convertRequisitionMutation.mutate({ id: req.id });
                                    }}
                                  >
                                    <ShoppingCart className="h-3 w-3" />
                                    {convertingReqId === req.id ? "Converting..." : "Convert to PO"}
                                  </Button>
                                </>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-primary"
                                onClick={() => setSelectedReqForModal(req)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── HISTORY TAB ── */}
        {/* Completed work: received and cancelled orders, newest first. Read-only
            by design — these have no remaining action, so no selection column. */}
        {activeTab === "history" && (
          <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">PO ID</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Vendor</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Items</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Ordered</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Total</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Payment</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredHistory.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center">
                        <Clock className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                        <p className="text-sm text-muted-foreground">No completed orders yet</p>
                        <p className="text-xs text-muted-foreground/70 mt-1">
                          Orders move here once received or cancelled.
                        </p>
                      </td>
                    </tr>
                  )}
                  {filteredHistory.map((order: any) => {
                    const sc = statusConfig[order.status] || statusConfig.draft;
                    const itemCount = order.items?.length ?? 0;
                    return (
                      <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">PO-{String(order.id).padStart(4, "0")}</td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-foreground">{order.vendor_name}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {itemCount > 0
                            ? `${itemCount} line${itemCount === 1 ? "" : "s"}`
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                          {order.created_at
                            ? new Date(order.created_at).toLocaleDateString(undefined, {
                                day: "2-digit", month: "short", year: "numeric",
                              })
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          ${parseFloat(order.total_amount || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded border", sc.color)}>{sc.label}</span>
                          {order.status === "received" && (order.awaiting_qc || []).length > 0 && (
                            <span
                              className="ml-1 text-[10px] font-semibold px-2 py-0.5 rounded border bg-amber-50 text-amber-700 border-amber-200"
                              title={`Held at incoming QC, not in stock yet: ${(order.awaiting_qc || []).map((l: any) => `${l.quantity} ${l.unit} ${l.item}`).join(", ")}. Quality must approve it.`}
                            >
                              Awaiting QC
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <PaymentBadge billing={order.billing} />
                            {isAdmin && isPayable(order.billing) && (
                              <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => openPayBill(order)}>
                                <Wallet className="h-3 w-3 mr-1" /> Pay
                              </Button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary"
                              onClick={() => openOrderModal(order)}>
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

        {/* ── MAIL CENTER TAB ── */}
        {activeTab === "mail" && (
          <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-border bg-muted/30">
              <span className="text-xs font-medium text-muted-foreground mr-1">Status</span>
              {(["all", "draft", "sent"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setMailStatusFilter(s)}
                  className={cn(
                    "text-xs px-2 py-1 rounded border capitalize transition-colors",
                    mailStatusFilter === s
                      ? "bg-primary text-white border-primary"
                      : "bg-white dark:bg-card text-muted-foreground border-border hover:bg-muted"
                  )}
                >
                  {s}
                </button>
              ))}
              <span className="text-xs font-medium text-muted-foreground ml-3 mr-1">Vendor</span>
              <select
                value={mailVendorFilter}
                onChange={(e) => setMailVendorFilter(e.target.value)}
                className="text-xs h-7 rounded border border-border bg-white dark:bg-card px-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="all">All vendors</option>
                {vendors.map((v: any) => (
                  <option key={v.id} value={String(v.id)}>{v.name}</option>
                ))}
              </select>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {filteredEmails.length} email{filteredEmails.length === 1 ? "" : "s"}
                </span>
                {canModify && selectedDeletableEmails.length > 0 && (
                  <Button size="sm" variant="outline"
                    className="h-7 px-2 text-xs border-red-200 text-red-600 hover:bg-red-50"
                    disabled={deleteEmailsMutation.isPending}
                    onClick={() => setConfirmDelete("selected")}>
                    <Trash2 className="h-3 w-3 mr-1" />
                    Delete Selected ({selectedDeletableEmails.length})
                  </Button>
                )}
                {canModify && draftCount > 0 && selectedDeletableEmails.length === 0 && (
                  <Button size="sm" variant="outline"
                    className="h-7 px-2 text-xs border-red-200 text-red-600 hover:bg-red-50"
                    disabled={deleteEmailsMutation.isPending}
                    onClick={() => setConfirmDelete("all")}>
                    <Trash2 className="h-3 w-3 mr-1" />
                    Clear All Drafts ({draftCount})
                  </Button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    {canModify && (
                      <th className="px-4 py-3 w-10">
                        <input
                          type="checkbox"
                          aria-label="Select all drafts"
                          className="h-3.5 w-3.5 cursor-pointer accent-primary align-middle disabled:cursor-not-allowed disabled:opacity-40"
                          disabled={deletableInView.length === 0}
                          checked={allEmailsChecked}
                          onChange={toggleSelectAllEmails}
                        />
                      </th>
                    )}
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Subject</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Vendor</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Recipient</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Orders</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredEmails.length === 0 && (
                    <tr>
                      <td colSpan={canModify ? 8 : 7} className="px-4 py-12 text-center">
                        <Mail className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                        <p className="text-sm text-muted-foreground">No emails found</p>
                        <p className="text-xs text-muted-foreground/70 mt-1">
                          Drafts are created automatically when purchase orders are placed.
                        </p>
                      </td>
                    </tr>
                  )}
                  {filteredEmails.map((em: any) => (
                    <tr key={em.id} className="hover:bg-muted/30 transition-colors">
                      {canModify && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select email ${em.subject || em.id}`}
                            className="h-3.5 w-3.5 cursor-pointer accent-primary align-middle disabled:cursor-not-allowed disabled:opacity-40"
                            disabled={em.status === "sent"}
                            title={em.status === "sent" ? "Sent emails cannot be deleted" : undefined}
                            checked={selectedEmailIds.includes(em.id)}
                            onChange={() => toggleEmailSelected(em.id)}
                          />
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-foreground truncate max-w-xs">
                          {em.subject || "Untitled draft"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground">{em.vendor_name}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{em.to_email || "—"}</td>
                      <td className="px-4 py-3 text-xs font-mono text-muted-foreground">
                        {(em.purchase_order_numbers ?? []).join(", ") || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                        {new Date(em.created_at).toLocaleDateString(undefined, {
                          day: "2-digit", month: "short", year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          "text-[10px] font-semibold px-2 py-0.5 rounded border capitalize",
                          em.status === "sent"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : em.status === "failed"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                        )}>{em.status}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground hover:text-primary"
                            onClick={() => setMailCenterEmailId(em.id)}>
                            <Eye className="h-3.5 w-3.5 mr-1" /> Open
                          </Button>
                          {canModify && em.status !== "sent" && (
                            <Button variant="ghost" size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-red-600"
                              title="Delete draft"
                              disabled={deleteEmailsMutation.isPending}
                              onClick={() => setConfirmDelete(em.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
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

        {activeTab === "scheduled" && <ScheduledOrdersPanel />}

        {/* ── CATALOG / PRICES TAB (per-item cost, vendor-independent) ── */}
        {activeTab === "prices" && (
          <div className="bg-white dark:bg-card border border-border rounded-md shadow-sm overflow-hidden">
            <div className="flex items-start gap-2 px-4 py-3 border-b border-border bg-muted/30">
              <Tag className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <p className="text-xs text-muted-foreground">
                The catalogue price is each item's cost, independent of vendor. It's pulled from
                QuickBooks, and editing it here pushes the updated cost back to the linked QuickBooks
                item. When you create a purchase order, this price auto-fills as the cost — for
                whichever vendor you choose — and can still be edited on the order. Use{" "}
                <span className="font-medium text-foreground">Assign vendor</span> to record which
                vendors supply each ingredient, with their quoted price, minimum order and lead time.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Item / Material</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">SKU</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Vendors</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Catalogue Cost</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground w-40">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.filter((i: any) => i.category === "raw_material").length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-muted-foreground">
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
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {vendorPrices
                                .filter((vp: any) => vp.item === item.id)
                                .map((vp: any) => (
                                  <span
                                    key={vp.id}
                                    className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 pl-2 pr-1 py-0.5 text-xs"
                                  >
                                    <button
                                      type="button"
                                      className="hover:underline"
                                      title="Edit this vendor's price and terms"
                                      onClick={() => openVendorAssign(item, vp)}
                                    >
                                      {vp.vendor_name} · ${parseFloat(vp.unit_price).toFixed(2)}
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`Remove ${vp.vendor_name} from ${item.name}`}
                                      className="rounded p-0.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                      disabled={removeVendorAssignMutation.isPending}
                                      onClick={() => removeVendorAssignMutation.mutate(vp.id)}
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </span>
                                ))}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-xs text-primary"
                                onClick={() => openVendorAssign(item)}
                              >
                                <Plus className="h-3.5 w-3.5 mr-1" /> Assign vendor
                              </Button>
                            </div>
                          </td>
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
              className={cn("w-full bg-white dark:bg-card border border-border rounded-md shadow-xl p-6 max-h-[90dvh] overflow-y-auto", receiveBatch ? "max-w-sm" : "max-w-lg")}>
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
                {!receiveBatch && selectedOrder && (
                  <ReceiveGoodsLines order={selectedOrder} entered={receiveQty} onChange={setReceiveQty} />
                )}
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

      {/* ── MODAL: Requisition Detail ── */}
      <AnimatePresence>
        {selectedReqForModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-3xl max-h-[85vh] flex flex-col bg-white dark:bg-card border border-border rounded-md shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    Purchase Requisition: {selectedReqForModal.requisition_number}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Plan: <span className="font-semibold text-foreground">{selectedReqForModal.production_plan_number || "N/A"}</span>
                    {selectedReqForModal.sales_order_number && (
                      <> · Sales Order: <span className="font-semibold text-foreground">{selectedReqForModal.sales_order_number}</span></>
                    )}
                    {selectedReqForModal.warehouse_name && (
                      <> · Warehouse: <span className="font-semibold text-foreground">{selectedReqForModal.warehouse_name}</span></>
                    )}
                  </p>
                </div>
                <button onClick={() => setSelectedReqForModal(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto min-h-0 p-5 space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 rounded border border-border p-3 bg-muted/20 text-xs">
                  <div>
                    <span className="text-muted-foreground text-[10px] uppercase font-bold">Status</span>
                    <p className="font-semibold text-foreground capitalize mt-0.5">{selectedReqForModal.status}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[10px] uppercase font-bold">Created By</span>
                    <p className="font-semibold text-foreground mt-0.5">{selectedReqForModal.created_by_username || "System / MRP"}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[10px] uppercase font-bold">Created Date</span>
                    <p className="font-semibold text-foreground mt-0.5">
                      {selectedReqForModal.created_at ? new Date(selectedReqForModal.created_at).toLocaleString() : "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[10px] uppercase font-bold">Linked PO</span>
                    <p className="font-semibold font-mono text-foreground mt-0.5">
                      {selectedReqForModal.linked_po_id ? `PO-${String(selectedReqForModal.linked_po_id).padStart(4, "0")}` : "None"}
                    </p>
                  </div>
                </div>

                {selectedReqForModal.notes && (
                  <p className="text-xs text-muted-foreground italic border-l-2 border-primary/40 pl-3 py-1">
                    "{selectedReqForModal.notes}"
                  </p>
                )}

                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Shortage Line Items</h4>
                  <div className="border border-border rounded overflow-hidden">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-muted/40 border-b border-border">
                          <th className="px-3 py-2 text-left font-semibold text-muted-foreground">Item Name</th>
                          <th className="px-3 py-2 text-left font-semibold text-muted-foreground">SKU</th>
                          <th className="px-3 py-2 text-right font-semibold text-muted-foreground">Required</th>
                          <th className="px-3 py-2 text-right font-semibold text-muted-foreground">Available</th>
                          <th className="px-3 py-2 text-right font-semibold text-red-600">Shortage</th>
                          <th className="px-3 py-2 text-left font-semibold text-muted-foreground">Unit</th>
                          <th className="px-3 py-2 text-right font-semibold text-muted-foreground">Est. Unit Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {(selectedReqForModal.items || []).length === 0 ? (
                          <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">No line items</td></tr>
                        ) : (
                          (selectedReqForModal.items || []).map((it: any) => (
                            <tr key={it.id} className="hover:bg-muted/20">
                              <td className="px-3 py-2 font-medium text-foreground">{it.item_name || `Item #${it.item}`}</td>
                              <td className="px-3 py-2 font-mono text-muted-foreground">{it.item_sku || "—"}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{it.required_quantity}</td>
                              <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{it.available_quantity}</td>
                              <td className="px-3 py-2 text-right tabular-nums font-bold text-red-600">{it.shortage_quantity}</td>
                              <td className="px-3 py-2 text-muted-foreground">{it.uom || it.item_unit || "unit"}</td>
                              <td className="px-3 py-2 text-right tabular-nums">${parseFloat(it.estimated_unit_price || 0).toFixed(2)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 border-t border-border flex items-center justify-between bg-muted/10 shrink-0">
                <Button variant="outline" size="sm" onClick={() => setSelectedReqForModal(null)}>
                  Close
                </Button>
                {canModify && selectedReqForModal.status !== "converted" && selectedReqForModal.status !== "cancelled" && (
                  <Button
                    size="sm"
                    className="bg-primary hover:bg-primary/90 text-white gap-1.5"
                    disabled={convertingReqId === selectedReqForModal.id}
                    onClick={() => {
                      setConvertingReqId(selectedReqForModal.id);
                      convertRequisitionMutation.mutate({ id: selectedReqForModal.id });
                    }}
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    {convertingReqId === selectedReqForModal.id ? "Converting to PO..." : "Convert to Purchase Order"}
                  </Button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: Confirm draft deletion ── */}
      <AnimatePresence>
        {confirmDelete !== null && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-card border border-border rounded-md shadow-xl p-5">
              <h3 className="text-base font-semibold text-foreground">
                {confirmDelete === "all"
                  ? `Delete all ${draftCount} drafts?`
                  : confirmDelete === "selected"
                    ? `Delete ${selectedDeletableEmails.length} draft${selectedDeletableEmails.length === 1 ? "" : "s"}?`
                    : "Delete this draft?"}
              </h3>
              <p className="text-xs text-muted-foreground mt-2">
                This cannot be undone. The purchase orders themselves are not affected —
                only the draft email is removed.
              </p>
              <div className="flex gap-2 mt-5">
                <Button variant="outline" className="flex-1 h-9 text-sm"
                  onClick={() => setConfirmDelete(null)}>
                  Cancel
                </Button>
                <Button className="flex-1 h-9 text-sm bg-red-600 hover:bg-red-700 text-white"
                  disabled={deleteEmailsMutation.isPending}
                  onClick={() => {
                    if (confirmDelete === "all") {
                      deleteEmailsMutation.mutate({ all_drafts: true });
                    } else if (confirmDelete === "selected") {
                      deleteEmailsMutation.mutate({ ids: selectedDeletableEmails.map((e: any) => e.id) });
                    } else {
                      deleteEmailsMutation.mutate({ ids: [confirmDelete as number] });
                    }
                    setConfirmDelete(null);
                  }}>
                  {deleteEmailsMutation.isPending ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: Mail Center email ── */}
      <AnimatePresence>
        {mailCenterEmail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-3xl h-[85vh] flex flex-col bg-white dark:bg-card border border-border rounded-md shadow-xl overflow-hidden">
              <EmailEditor email={mailCenterEmail} onClose={() => setMailCenterEmailId(null)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: Order Detail (Details / Emails tabs) ── */}
      <AnimatePresence>
        {showViewOrderModal && selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-4xl h-[85vh] flex flex-col bg-white dark:bg-card border border-border rounded-md shadow-xl overflow-hidden">

              <div className="flex items-center justify-between px-5 pt-5 pb-0 shrink-0">
                <div>
                  <h3 className="text-base font-semibold text-foreground">PO-{String(selectedOrder.id).padStart(4, "0")}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {selectedOrder.vendor_name}
                    {selectedOrder.vendor_email && <> · {selectedOrder.vendor_email}</>}
                  </p>
                </div>
                <button onClick={closeOrderModal} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 px-5 pt-4 border-b border-border shrink-0">
                {([
                  { id: "details", label: "Order Details", icon: FileText },
                  { id: "emails", label: "Emails", icon: Mail, count: orderEmails.length },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setOrderTab(t.id)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-colors",
                      orderTab === t.id
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <t.icon className="h-3.5 w-3.5" />
                    {t.label}
                    {"count" in t && t.count > 0 && (
                      <span className="text-[10px] font-semibold bg-muted rounded px-1">{t.count}</span>
                    )}
                  </button>
                ))}
              </div>

              {/* ── TAB: Order Details ── */}
              {orderTab === "details" && (
                <div className="flex-1 overflow-y-auto min-h-0 p-5 space-y-5">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Vendor</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 rounded border border-border p-3">
                      {[
                        { label: "Name", value: selectedOrder.vendor_name },
                        { label: "Email", value: selectedOrder.vendor_email || "—" },
                        { label: "Payment Terms", value: selectedOrder.vendor_payment_terms || "—" },
                        { label: "Status", value: statusConfig[selectedOrder.status]?.label || selectedOrder.status },
                      ].map((f) => (
                        <div key={f.label}>
                          <p className="text-[10px] text-muted-foreground font-medium">{f.label}</p>
                          <p className="text-sm font-medium text-foreground mt-0.5 break-words">{f.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-muted-foreground">Billing &amp; payment</p>
                      <PaymentBadge billing={selectedOrder.billing} />
                    </div>
                    {selectedOrder.billing?.state === "not_billed" || !selectedOrder.billing ? (
                      <p className="text-sm text-muted-foreground rounded border border-dashed border-border p-3">
                        No vendor bill yet. It is created automatically when the goods are received.
                      </p>
                    ) : (
                      <div className="rounded border border-border p-3 space-y-3">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {[
                            { label: "Bill", value: selectedOrder.billing.bill_number },
                            { label: "Bill total", value: money(selectedOrder.billing.total) },
                            { label: "Paid", value: money(selectedOrder.billing.paid) },
                            { label: "Balance due", value: money(selectedOrder.billing.balance_due) },
                            { label: "Bill date", value: selectedOrder.billing.bill_date || "—" },
                            { label: "Due date", value: selectedOrder.billing.due_date || "—" },
                            { label: "Last payment", value: selectedOrder.billing.last_payment_date || "—" },
                          ].map((f) => (
                            <div key={f.label}>
                              <p className="text-[10px] text-muted-foreground font-medium">{f.label}</p>
                              <p className="text-sm font-medium text-foreground mt-0.5 tabular-nums">{f.value}</p>
                            </div>
                          ))}
                        </div>
                        {isPayable(selectedOrder.billing) && (
                          isAdmin ? (
                            <Button size="sm" className="gap-1.5" onClick={() => openPayBill(selectedOrder)}>
                              <Wallet className="h-3.5 w-3.5" /> Pay vendor bill
                            </Button>
                          ) : (
                            <p className="text-xs text-muted-foreground">Payments are made by Admin or Finance (Accounting → Accounts Payable).</p>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Delivery</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 rounded border border-border p-3">
                      {[
                        { label: "Order Date", value: selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—" },
                        { label: "Expected Delivery", value: selectedOrder.expected_delivery || "—" },
                        { label: "Priority", value: selectedOrder.priority || "normal" },
                        { label: "Line Items", value: String(selectedOrder.items?.length ?? 0) },
                      ].map((f) => (
                        <div key={f.label}>
                          <p className="text-[10px] text-muted-foreground font-medium">{f.label}</p>
                          <p className="text-sm font-medium text-foreground mt-0.5 capitalize">{f.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Ordered items — the centrepiece, always visible */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Ordered Items</p>
                    <div className="border border-border rounded overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm border-collapse">
                          <thead>
                            <tr className="bg-muted/40 border-b border-border">
                              <th className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground">Item</th>
                              <th className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground">SKU</th>
                              <th className="px-3 py-2 text-right text-[11px] font-semibold text-muted-foreground">Qty</th>
                              <th className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground">Unit</th>
                              <th className="px-3 py-2 text-right text-[11px] font-semibold text-muted-foreground">Unit Price</th>
                              <th className="px-3 py-2 text-right text-[11px] font-semibold text-muted-foreground">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {(selectedOrder.items ?? []).length === 0 && (
                              <tr><td colSpan={6} className="px-3 py-6 text-center text-xs text-muted-foreground">No items on this order</td></tr>
                            )}
                            {(selectedOrder.items ?? []).map((it: any) => (
                              <tr key={it.id} className="hover:bg-muted/20">
                                <td className="px-3 py-2 text-foreground">{it.item_name || `Item #${it.item}`}</td>
                                <td className="px-3 py-2 text-xs text-muted-foreground font-mono">{it.item_sku || "—"}</td>
                                <td className="px-3 py-2 text-right tabular-nums">{it.quantity}</td>
                                <td className="px-3 py-2 text-xs text-muted-foreground">{it.item_unit || "unit"}</td>
                                <td className="px-3 py-2 text-right tabular-nums">${parseFloat(it.unit_price || 0).toFixed(2)}</td>
                                <td className="px-3 py-2 text-right tabular-nums font-medium">${parseFloat(it.total_price || 0).toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Pricing summary. Tax is not modelled on PurchaseOrder, so it
                      is shown as not applicable rather than invented. */}
                  <div className="flex justify-end">
                    <div className="w-full max-w-xs space-y-1.5 text-sm">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal</span>
                        <span className="tabular-nums">${parseFloat(selectedOrder.total_amount || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Tax</span>
                        <span className="tabular-nums">Not applied</span>
                      </div>
                      <div className="flex justify-between font-semibold text-foreground pt-1.5 border-t border-border">
                        <span>Total</span>
                        <span className="tabular-nums">${parseFloat(selectedOrder.total_amount || 0).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Internal notes */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">
                      Internal Notes <span className="font-normal">(not sent to the vendor)</span>
                    </p>
                    <textarea
                      value={orderNotes}
                      onChange={(e) => { setOrderNotes(e.target.value); setNotesDirty(true); }}
                      rows={3}
                      placeholder="Add a note for your team…"
                      className="w-full rounded border border-border bg-white dark:bg-card px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    {notesDirty && (
                      <Button size="sm" className="h-7 mt-2 text-xs"
                        disabled={saveNotesMutation.isPending}
                        onClick={() => saveNotesMutation.mutate()}>
                        {saveNotesMutation.isPending ? "Saving..." : "Save note"}
                      </Button>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Attachments</p>
                    <p className="text-xs text-muted-foreground rounded border border-dashed border-border px-3 py-4 text-center">
                      No attachments on this order.
                    </p>
                  </div>
                </div>
              )}

              {/* ── TAB: Emails ── */}
              {orderTab === "emails" && (
                <div className="flex-1 min-h-0 flex">
                  <div className="w-64 border-r border-border overflow-y-auto shrink-0">
                    {orderEmails.length === 0 && (
                      <div className="p-5 text-center">
                        <Mail className="h-7 w-7 mx-auto text-muted-foreground/30 mb-2" />
                        <p className="text-xs text-muted-foreground">No emails yet</p>
                        <p className="text-[11px] text-muted-foreground/70 mt-1">
                          {selectedOrder.vendor_email
                            ? "A draft is created when the order has line items."
                            : "Add an email address to this vendor to generate a draft."}
                        </p>
                      </div>
                    )}
                    {orderEmails.map((em: any) => (
                      <button
                        key={em.id}
                        onClick={() => setActiveEmailId(em.id)}
                        className={cn(
                          "w-full text-left px-3 py-2.5 border-b border-border hover:bg-muted/40 transition-colors",
                          activeEmailId === em.id && "bg-primary/5 border-l-2 border-l-primary"
                        )}
                      >
                        <p className="text-xs font-medium text-foreground truncate">{em.subject || "Untitled draft"}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{em.to_email}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className={cn(
                            "text-[9px] font-semibold px-1 py-0.5 rounded border capitalize",
                            em.status === "sent"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          )}>{em.status}</span>
                          <span className="text-[9px] text-muted-foreground">
                            {new Date(em.created_at).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="flex-1 min-w-0">
                    {activeEmail ? (
                      <EmailEditor email={activeEmail} />
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                        Select an email to view it
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: New Purchase Order ── */}
      <AnimatePresence>
        {showNewOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-white dark:bg-card border border-border rounded-md shadow-xl">
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div>
                  <h3 className="text-base font-semibold text-foreground">New Purchase Order</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Create and submit for approval</p>
                </div>
                <button onClick={() => setShowNewOrderModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>

              <div className="p-5 grid grid-cols-1 gap-6 md:grid-cols-2">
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
                        const picked = items.find((i: any) => i.id?.toString() === val);
                        setNewItem({ ...newItem, item: val, unit_price: price, unit: picked?.purchase_unit || picked?.base_unit || null });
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
                          setNewItem({ item: "", quantity: 0, unit_price: 0, unit: null });
                        }}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {/* Unit of measure — limited to units that convert to the item's own unit */}
                    {newItem.item && (() => {
                      const picked = items.find((i: any) => i.id?.toString() === newItem.item);
                      const home = unitList.find((u) => u.id === (picked?.purchase_unit || picked?.base_unit));
                      return (
                        <div className="flex items-center gap-2 mt-2">
                          <Label className="text-xs text-muted-foreground whitespace-nowrap">Order in</Label>
                          <UnitSelect value={newItem.unit} dimension={home?.dimension} className="h-9 flex-1 rounded-md border border-border bg-background px-2 text-sm"
                            onChange={(u) => {
                              // Keep the catalogue price per home unit: re-price for the chosen unit.
                              const base = getCatalogPrice(newItem.item);
                              const scaled = home && base > 0 ? +(base * Number(u.to_base_factor) / Number(home.to_base_factor)).toFixed(4) : newItem.unit_price;
                              setNewItem({ ...newItem, unit: u.id, unit_price: scaled });
                            }} />
                        </div>
                      );
                    })()}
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
                    {newItem.item && (() => {
                      const base = getCatalogPrice(newItem.item);
                      const typed = Number(newItem.unit_price || 0);
                      const name = items.find((i: any) => i.id.toString() === newItem.item)?.name || "this ingredient";
                      return (
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
                          {base <= 0 && (
                            <span className="text-amber-600">No base price yet — enter a unit price and save it as the base.</span>
                          )}
                          {typed > 0 && typed !== base && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px]"
                              disabled={updateItemCostMutation.isPending}
                              onClick={() => updateItemCostMutation.mutate({ id: Number(newItem.item), purchase_cost: typed })}
                            >
                              Set ${typed.toFixed(2)} as base price for {name}
                            </Button>
                          )}
                        </div>
                      );
                    })()}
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
                              {it.quantity} {unitList.find((u) => u.id === it.unit)?.code || ""} × ${Number(it.unit_price || 0).toFixed(2)}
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
                  {(() => {
                    // A line typed in "Add Line Item" but not yet added with "+" still counts,
                    // so the order isn't blocked by a missed click.
                    const pendingLine = newItem.item && newItem.quantity > 0 ? [{ ...newItem }] : [];
                    const lines = [...newOrder.items, ...pendingLine];
                    const reason = !newOrder.vendor ? "Choose a vendor."
                      : lines.length === 0 ? "Add at least one item (pick an item, enter a quantity, press +)."
                      : "";
                    const zeroPrice = lines.some((l) => !(Number(l.unit_price) > 0));
                    return (
                      <div className="space-y-1.5">
                        <Button className="w-full h-9 text-sm bg-primary hover:bg-primary/90 text-white"
                          disabled={!!reason || createOrderMutation.isPending}
                          title={reason || undefined}
                          onClick={() => {
                            if (pendingLine.length) setNewItem({ item: "", quantity: 0, unit_price: 0, unit: null });
                            createOrderMutation.mutate({ ...newOrder, items: lines });
                          }}>
                          {createOrderMutation.isPending ? "Submitting..." : "Create & Submit for Approval"}
                        </Button>
                        {reason && !createOrderMutation.isPending && (
                          <p className="text-[11px] text-amber-700 dark:text-amber-300">{reason}</p>
                        )}
                        {!reason && pendingLine.length > 0 && (
                          <p className="text-[11px] text-muted-foreground">The item in "Add Line Item" will be included.</p>
                        )}
                        {!reason && zeroPrice && (
                          <p className="text-[11px] text-amber-700 dark:text-amber-300">Some items have no unit price ($0).</p>
                        )}
                      </div>
                    );
                  })()}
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
                {canModify && (
                <Button className="flex-1 h-9 text-sm bg-primary hover:bg-primary/90 text-white"
                  onClick={() => { setShowVendorDetailModal(false); setNewOrder({ ...newOrder, vendor: selectedVendor.id.toString() }); setShowNewOrderModal(true); }}>
                  Create PO for this Vendor
                </Button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: Pay vendor bill for an order (admins) ── */}
      <AnimatePresence>
        {payingOrder && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-card border border-border rounded-md shadow-xl"
              onSubmit={(e) => { e.preventDefault(); submitPayBill(); }}
            >
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Pay vendor bill</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    PO-{String(payingOrder.id).padStart(4, "0")} · {payingOrder.vendor_name} · {payingOrder.billing?.bill_number}
                  </p>
                </div>
                <button type="button" onClick={() => setPayingOrder(null)} className="text-muted-foreground hover:text-foreground" aria-label="Close">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3 rounded border border-border bg-muted/30 p-3 text-xs">
                  <div><p className="text-muted-foreground">Bill total</p><p className="font-semibold tabular-nums">{money(payingOrder.billing?.total)}</p></div>
                  <div><p className="text-muted-foreground">Paid</p><p className="font-semibold tabular-nums">{money(payingOrder.billing?.paid)}</p></div>
                  <div><p className="text-muted-foreground">Balance due</p><p className="font-semibold tabular-nums">{money(payingOrder.billing?.balance_due)}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Amount *</Label>
                    <Input type="number" min="0" step="0.01" className="h-9 text-sm" value={payForm.amount}
                      onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Payment date</Label>
                    <Input type="date" className="h-9 text-sm" value={payForm.payment_date}
                      onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Method</Label>
                    <Select value={payForm.method} onValueChange={(v) => setPayForm({ ...payForm, method: v })}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        {[["bank_transfer", "Bank transfer"], ["cheque", "Cheque"], ["upi", "UPI"], ["card", "Card"], ["cash", "Cash"], ["other", "Other"]].map(([v, l]) => (
                          <SelectItem key={v} value={v} className="text-sm text-foreground hover:bg-muted focus:bg-muted">{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Reference</Label>
                    <Input className="h-9 text-sm" placeholder="Txn / cheque no." value={payForm.reference}
                      onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Recorded in Accounting as Debit 2010 Accounts Payable / Credit 1010 Bank, and shown under Accounts Payable.
                </p>
              </div>
              <div className="flex gap-2 p-5 pt-0">
                <Button type="button" variant="outline" className="flex-1 h-9" onClick={() => setPayingOrder(null)}>Cancel</Button>
                <Button type="submit" className="flex-1 h-9" disabled={payBillMutation.isPending}>
                  {payBillMutation.isPending ? "Paying..." : `Pay ${money(payForm.amount)}`}
                </Button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ── MODAL: Assign vendor to ingredient ── */}
      <AnimatePresence>
        {vendorAssign && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-card border border-border rounded-md shadow-xl"
              onSubmit={(e) => { e.preventDefault(); submitVendorAssign(); }}
            >
              <div className="flex items-center justify-between p-5 border-b border-border">
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    {vendorAssign.id ? "Edit vendor" : "Assign vendor"}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Ingredient: <span className="font-medium text-foreground">{vendorAssign.item.name}</span>
                    {vendorAssign.item.unit ? ` (per ${vendorAssign.item.unit})` : ""}
                  </p>
                </div>
                <button type="button" onClick={() => setVendorAssign(null)} className="text-muted-foreground hover:text-foreground" aria-label="Close">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Vendor *</Label>
                  <Select value={vendorAssign.vendor} onValueChange={pickAssignVendor}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Choose a vendor" /></SelectTrigger>
                    <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                      {vendors.map((v: any) => (
                        <SelectItem key={v.id} value={String(v.id)} className="text-sm text-foreground hover:bg-muted focus:bg-muted">
                          {v.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {vendors.length === 0 && (
                    <p className="text-xs text-muted-foreground">No vendors yet. Add one on the Vendors tab first.</p>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Unit price *</Label>
                    <Input type="number" min="0" step="0.01" className="h-9 text-sm" placeholder="0.00"
                      value={vendorAssign.unit_price} onChange={(e) => setVendorAssign({ ...vendorAssign, unit_price: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Min order qty</Label>
                    <Input type="number" min="0" step="any" className="h-9 text-sm"
                      value={vendorAssign.min_order_qty} onChange={(e) => setVendorAssign({ ...vendorAssign, min_order_qty: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Lead time (days)</Label>
                    <Input type="number" min="0" step="1" className="h-9 text-sm"
                      value={vendorAssign.lead_time_days} onChange={(e) => setVendorAssign({ ...vendorAssign, lead_time_days: e.target.value })} />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Catalogue cost for this ingredient: ${parseFloat(vendorAssign.item.purchase_cost || 0).toFixed(2)}
                </p>
              </div>

              <div className="flex gap-2 p-5 pt-0">
                <Button type="button" variant="outline" className="flex-1 h-9" onClick={() => setVendorAssign(null)}>Cancel</Button>
                <Button type="submit" className="flex-1 h-9" disabled={saveVendorAssignMutation.isPending}>
                  {saveVendorAssignMutation.isPending ? "Saving..." : vendorAssign.id ? "Save changes" : "Assign vendor"}
                </Button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

    </MainLayout>
  );
}
