import React, { useState, useEffect } from "react";
import {
  DollarSign,
  Plus,
  Search,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCcw,
  Ban,
  FileText,
  SlidersHorizontal,
  Landmark,
  Wallet,
  ExternalLink,
  Split,
  ChevronRight,
  History,
  ShieldCheck,
  Building,
  User,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  getPayments,
  getPayment,
  createPayment,
  postPayment,
  allocatePayment,
  reversePayment,
  cancelPayment,
  getAvailableDocumentsForPayment,
  getPaymentAuditTrail,
  getPaymentsSummary,
  unallocatePaymentAllocation,
  getBankAccounts,
  getCustomers,
  getVendors,
  PaymentItem,
  PaymentAllocationItem,
  PaymentsSummary,
  AvailableAllocatableDocument,
} from "@/lib/api";

// Minimal shape of a bank account as returned by getBankAccounts().
type BankAccount = { id: number; name: string; [key: string]: any };

interface PaymentsTabProps {
  accounts: any[];
  currency?: string;
}

export const PaymentsTab: React.FC<PaymentsTabProps> = ({ accounts, currency = "USD" }) => {
  const [activeSubtab, setActiveSubtab] = useState<"payments" | "workspace" | "allocations">("payments");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<PaymentsSummary | null>(null);

  // Payments State
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);

  // Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [allocationFilter, setAllocationFilter] = useState<string>("all");

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAllocateModalOpen, setIsAllocateModalOpen] = useState(false);
  const [isReverseModalOpen, setIsReverseModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Selected State
  const [selectedPayment, setSelectedPayment] = useState<PaymentItem | null>(null);
  const [availableDocs, setAvailableDocs] = useState<AvailableAllocatableDocument[]>([]);
  const [allocationInputs, setAllocationInputs] = useState<Record<number, string>>({});
  const [reverseReason, setReverseReason] = useState("");
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Create Form State
  const [createForm, setCreateForm] = useState({
    payment_type: "customer_receipt" as "customer_receipt" | "vendor_payment",
    amount: "",
    payment_date: new Date().toISOString().split("T")[0],
    customer_id: "",
    vendor_id: "",
    payment_source_type: "bank" as "bank" | "cash",
    bank_account_id: "",
    cash_account_id: "",
    payment_method: "bank_transfer",
    reference: "",
    external_reference: "",
    notes: "",
    auto_post: true,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [sumRes, pmtRes, bankRes, custRes, vendRes] = await Promise.all([
        getPaymentsSummary().catch(() => ({ data: null })),
        getPayments({
          payment_type: typeFilter !== "all" ? typeFilter : undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          allocation_status: allocationFilter !== "all" ? allocationFilter : undefined,
          search: searchQuery || undefined,
        }).catch(() => ({ data: [] })),
        getBankAccounts().catch(() => ({ data: [] })),
        getCustomers().catch(() => ({ data: [] })),
        getVendors().catch(() => ({ data: [] })),
      ]);

      setSummary(sumRes.data);
      setPayments(pmtRes.data || []);
      setBankAccounts(bankRes.data || []);
      setCustomers(custRes.data || []);
      setVendors(vendRes.data || []);
    } catch (err: any) {
      toast.error("Failed to load payments data", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [typeFilter, statusFilter, allocationFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleOpenCreateModal = (type: "customer_receipt" | "vendor_payment" = "customer_receipt") => {
    setCreateForm({
      payment_type: type,
      amount: "",
      payment_date: new Date().toISOString().split("T")[0],
      customer_id: customers.length > 0 ? String(customers[0].id) : "",
      vendor_id: vendors.length > 0 ? String(vendors[0].id) : "",
      payment_source_type: "bank",
      bank_account_id: bankAccounts.length > 0 ? String(bankAccounts[0].id) : "",
      cash_account_id: "",
      payment_method: "bank_transfer",
      reference: "",
      external_reference: "",
      notes: "",
      auto_post: true,
    });
    setIsCreateModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.amount || Number(createForm.amount) <= 0) {
      toast.error("Please enter a valid amount greater than zero.");
      return;
    }
    if (createForm.payment_type === "customer_receipt" && !createForm.customer_id) {
      toast.error("Please select a customer.");
      return;
    }
    if (createForm.payment_type === "vendor_payment" && !createForm.vendor_id) {
      toast.error("Please select a vendor.");
      return;
    }
    if (createForm.payment_source_type === "bank" && !createForm.bank_account_id) {
      toast.error("Please select a bank account.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        payment_type: createForm.payment_type,
        amount: createForm.amount,
        payment_date: createForm.payment_date,
        customer_id: createForm.payment_type === "customer_receipt" ? Number(createForm.customer_id) : undefined,
        vendor_id: createForm.payment_type === "vendor_payment" ? Number(createForm.vendor_id) : undefined,
        payment_source_type: createForm.payment_source_type,
        bank_account_id: createForm.payment_source_type === "bank" ? Number(createForm.bank_account_id) : undefined,
        cash_account_id: createForm.payment_source_type === "cash" && createForm.cash_account_id ? Number(createForm.cash_account_id) : undefined,
        payment_method: createForm.payment_method,
        reference: createForm.reference,
        external_reference: createForm.external_reference,
        notes: createForm.notes,
        auto_post: createForm.auto_post,
      };

      const res = await createPayment(payload);
      toast.success(
        createForm.auto_post
          ? `${res.data.payment_number} created and posted to General Ledger.`
          : `${res.data.payment_number} created in draft status.`
      );
      setIsCreateModalOpen(false);
      loadData();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Payment creation failed: " + (typeof msg === "object" ? JSON.stringify(msg) : msg));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenAllocateModal = async (payment: PaymentItem) => {
    setSelectedPayment(payment);
    setAllocationInputs({});
    setSubmitting(true);
    setIsAllocateModalOpen(true);
    try {
      const res = await getAvailableDocumentsForPayment(payment.id);
      setAvailableDocs(res.data || []);
    } catch (err: any) {
      toast.error("Failed to load documents for allocation: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExecuteAllocation = async () => {
    if (!selectedPayment) return;

    const allocationsToSend: any[] = [];
    let sum = 0;

    for (const [docIdStr, amtStr] of Object.entries(allocationInputs)) {
      const amt = Number(amtStr);
      if (amt > 0) {
        sum += amt;
        if (selectedPayment.payment_type === "customer_receipt") {
          allocationsToSend.push({ invoice_id: Number(docIdStr), amount: amt });
        } else {
          allocationsToSend.push({ bill_id: Number(docIdStr), amount: amt });
        }
      }
    }

    if (allocationsToSend.length === 0) {
      toast.error("Please enter an amount to allocate to at least one document.");
      return;
    }

    if (sum > Number(selectedPayment.unallocated_amount)) {
      toast.error(`Total allocation ($${sum.toFixed(2)}) exceeds available unallocated funds ($${Number(selectedPayment.unallocated_amount).toFixed(2)}).`);
      return;
    }

    setSubmitting(true);
    try {
      await allocatePayment(selectedPayment.id, allocationsToSend);
      toast.success(`Successfully allocated $${sum.toFixed(2)} across ${allocationsToSend.length} document(s).`);
      setIsAllocateModalOpen(false);
      loadData();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Allocation failed: " + (typeof msg === "object" ? JSON.stringify(msg) : msg));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePostDraftPayment = async (payment: PaymentItem) => {
    try {
      await postPayment(payment.id);
      toast.success(`Payment ${payment.payment_number} posted to General Ledger.`);
      loadData();
    } catch (err: any) {
      toast.error("Posting failed: " + (err.response?.data?.error || err.message));
    }
  };

  const handleCancelDraftPayment = async (payment: PaymentItem) => {
    if (!confirm(`Are you sure you want to cancel draft payment ${payment.payment_number}?`)) return;
    try {
      await cancelPayment(payment.id);
      toast.success(`Payment ${payment.payment_number} cancelled.`);
      loadData();
    } catch (err: any) {
      toast.error("Cancellation failed: " + (err.response?.data?.error || err.message));
    }
  };

  const handleOpenReverseModal = (payment: PaymentItem) => {
    setSelectedPayment(payment);
    setReverseReason("");
    setIsReverseModalOpen(true);
  };

  const handleExecuteReversal = async () => {
    if (!selectedPayment) return;
    if (!reverseReason.trim()) {
      toast.error("Please provide a reason for the reversal.");
      return;
    }

    setSubmitting(true);
    try {
      await reversePayment(selectedPayment.id, { reason: reverseReason });
      toast.success(`Payment ${selectedPayment.payment_number} reversed. Reversal journal entry created.`);
      setIsReverseModalOpen(false);
      loadData();
    } catch (err: any) {
      toast.error("Reversal failed: " + (err.response?.data?.error || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnallocate = async (allocationId: number, allocationNumber: string) => {
    if (!confirm(`Are you sure you want to unallocate ${allocationNumber}? The document balance due will be restored.`)) return;
    try {
      await unallocatePaymentAllocation(allocationId);
      toast.success(`Allocation ${allocationNumber} unallocated and document balance restored.`);
      loadData();
    } catch (err: any) {
      toast.error("Unallocate failed: " + (err.response?.data?.error || err.message));
    }
  };

  const handleOpenDetailModal = async (payment: PaymentItem) => {
    setSelectedPayment(payment);
    setIsDetailModalOpen(true);
    try {
      const [fullPmtRes, auditRes] = await Promise.all([
        getPayment(payment.id),
        getPaymentAuditTrail(payment.id),
      ]);
      setSelectedPayment(fullPmtRes.data);
      setAuditLogs(auditRes.data || []);
    } catch (err: any) {
      toast.error("Failed to load payment detail: " + err.message);
    }
  };

  const allActiveAllocations = payments.flatMap((p) =>
    (p.allocations || [])
      .filter((a) => a.status === "active")
      .map((a) => ({
        ...a,
        payment_number: p.payment_number,
        payment_type: p.payment_type,
        counterparty: p.customer_name || p.vendor_name || "Unknown",
      }))
  );

  return (
    <div className="space-y-6">
      {/* HEADER ACTION BAR */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <DollarSign className="h-6 w-6 text-primary" />
            Payments & Allocations
          </h2>
          <p className="text-sm text-muted-foreground">
            Unified subledger for Customer Receipts, Vendor Payments, AR/AP settlements, and Cash & Bank synchronization.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={loadData}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => handleOpenCreateModal("customer_receipt")}
            className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
          >
            <ArrowDownRight className="h-4 w-4" />
            Receive Customer Payment
          </Button>
          <Button
            size="sm"
            onClick={() => handleOpenCreateModal("vendor_payment")}
            className="gap-1.5 bg-rose-600 hover:bg-rose-700 text-white shadow-sm"
          >
            <ArrowUpRight className="h-4 w-4" />
            Pay Vendor
          </Button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-border/60 bg-card/60 backdrop-blur shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Receipts (Inflows)
            </CardTitle>
            <ArrowDownRight className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              ${Number(summary?.total_receipts_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary?.posted_count || 0} posted transactions recorded
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Disbursements (Outflows)
            </CardTitle>
            <ArrowUpRight className="h-4 w-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              ${Number(summary?.total_disbursements_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Paid to suppliers & vendors
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Allocated
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              ${Number(summary?.total_allocated_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary?.fully_allocated_count || 0} fully settled payments
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Unallocated Funds
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              ${Number(summary?.total_unallocated_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary?.unallocated_count || 0} payments awaiting invoice match
            </p>
          </CardContent>
        </Card>
      </div>

      {/* SUBTABS */}
      <Tabs value={activeSubtab} onValueChange={(val: any) => setActiveSubtab(val)} className="space-y-4">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="payments" className="gap-2">
            <Layers className="h-4 w-4" />
            Payments & Receipts ({payments.length})
          </TabsTrigger>
          <TabsTrigger value="workspace" className="gap-2">
            <Split className="h-4 w-4" />
            Allocation Workspace ({payments.filter(p => p.status === "posted" && Number(p.unallocated_amount) > 0).length})
          </TabsTrigger>
          <TabsTrigger value="allocations" className="gap-2">
            <FileText className="h-4 w-4" />
            Active Allocations ({allActiveAllocations.length})
          </TabsTrigger>
        </TabsList>

        {/* 1. PAYMENTS SUBLEDGER */}
        <TabsContent value="payments" className="space-y-4">
          {/* FILTERS */}
          <Card className="border border-border/60 bg-muted/20">
            <CardContent className="p-4">
              <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                <div className="relative md:col-span-2">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search payment #, party, memo..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 bg-background"
                  />
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="customer_receipt">Customer Receipts</SelectItem>
                    <SelectItem value="vendor_payment">Vendor Payments</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="posted">Posted</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="reversed">Reversed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={allocationFilter} onValueChange={setAllocationFilter}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Allocation Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Allocations</SelectItem>
                    <SelectItem value="unallocated">Unallocated</SelectItem>
                    <SelectItem value="partially_allocated">Partially Allocated</SelectItem>
                    <SelectItem value="fully_allocated">Fully Allocated</SelectItem>
                  </SelectContent>
                </Select>
              </form>
            </CardContent>
          </Card>

          {/* TABLE */}
          <Card className="border border-border/60">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Payment #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Counterparty</TableHead>
                    <TableHead>Account / Method</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Allocated</TableHead>
                    <TableHead className="text-right">Unallocated</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="h-32 text-center text-muted-foreground">
                        No payments found matching the selected filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    payments.map((p) => {
                      const isReceipt = p.payment_type === "customer_receipt";
                      const unallocated = Number(p.unallocated_amount || 0);

                      return (
                        <TableRow key={p.id} className="hover:bg-muted/30">
                          <TableCell className="font-mono font-medium text-xs">
                            <button
                              onClick={() => handleOpenDetailModal(p)}
                              className="text-primary hover:underline"
                            >
                              {p.payment_number}
                            </button>
                            {p.reference && (
                              <div className="text-[11px] text-muted-foreground truncate max-w-[120px]">
                                {p.reference}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap">
                            {p.payment_date}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`text-[11px] font-medium gap-1 ${
                                isReceipt
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                              }`}
                            >
                              {isReceipt ? (
                                <ArrowDownRight className="h-3 w-3" />
                              ) : (
                                <ArrowUpRight className="h-3 w-3" />
                              )}
                              {isReceipt ? "Receipt" : "Disbursement"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs font-medium">
                            {p.customer_name || p.vendor_name || "—"}
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="font-medium">
                              {p.payment_source_type === "bank"
                                ? p.bank_account_name || "Bank Account"
                                : p.cash_account_name || "Cash"}
                            </div>
                            <div className="text-[11px] text-muted-foreground uppercase">
                              {p.payment_method.replace("_", " ")}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-xs">
                            ${Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-blue-600 dark:text-blue-400">
                            ${Number(p.allocated_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            <span
                              className={`font-semibold ${
                                unallocated > 0 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
                              }`}
                            >
                              ${unallocated.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1 items-start">
                              <Badge
                                variant={
                                  p.status === "posted"
                                    ? "default"
                                    : p.status === "draft"
                                    ? "secondary"
                                    : p.status === "reversed"
                                    ? "destructive"
                                    : "outline"
                                }
                                className="text-[10px] uppercase font-semibold tracking-wider"
                              >
                                {p.status}
                              </Badge>
                              {p.status === "posted" && (
                                <span
                                  className={`text-[10px] font-medium ${
                                    p.allocation_status === "fully_allocated"
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : p.allocation_status === "partially_allocated"
                                      ? "text-blue-600 dark:text-blue-400"
                                      : "text-amber-600 dark:text-amber-400"
                                  }`}
                                >
                                  {p.allocation_status.replace("_", " ")}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {p.status === "draft" && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handlePostDraftPayment(p)}
                                    className="h-7 text-xs bg-primary/10 hover:bg-primary/20 text-primary border-primary/30"
                                  >
                                    Post
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleCancelDraftPayment(p)}
                                    className="h-7 text-xs text-destructive hover:bg-destructive/10"
                                  >
                                    Cancel
                                  </Button>
                                </>
                              )}

                              {p.status === "posted" && unallocated > 0 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenAllocateModal(p)}
                                  className="h-7 text-xs border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                                >
                                  Allocate
                                </Button>
                              )}

                              {p.status === "posted" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleOpenReverseModal(p)}
                                  className="h-7 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                  title="Reverse Payment"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                </Button>
                              )}

                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleOpenDetailModal(p)}
                                className="h-7 text-xs text-muted-foreground hover:text-foreground"
                              >
                                View
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* 2. ALLOCATION WORKSPACE */}
        <TabsContent value="workspace" className="space-y-4">
          <Card className="border border-border/60">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Split className="h-5 w-5 text-primary" />
                Unallocated Payments Queue
              </CardTitle>
              <CardDescription>
                Select an open payment to match and settle against unpaid customer invoices or vendor bills.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead>Payment #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Party</TableHead>
                      <TableHead>Direction</TableHead>
                      <TableHead className="text-right">Total Payment</TableHead>
                      <TableHead className="text-right">Unallocated Balance</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments
                      .filter((p) => p.status === "posted" && Number(p.unallocated_amount) > 0)
                      .map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-mono text-xs font-semibold text-primary">
                            {p.payment_number}
                          </TableCell>
                          <TableCell className="text-xs">{p.payment_date}</TableCell>
                          <TableCell className="text-xs font-medium">
                            {p.customer_name || p.vendor_name}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[11px]">
                              {p.payment_type === "customer_receipt" ? "Customer Receipt" : "Vendor Disbursement"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            ${Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                            ${Number(p.unallocated_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              onClick={() => handleOpenAllocateModal(p)}
                              className="gap-1.5 h-7 text-xs bg-primary text-primary-foreground"
                            >
                              Match Documents
                              <ChevronRight className="h-3 w-3" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. ACTIVE ALLOCATIONS */}
        <TabsContent value="allocations" className="space-y-4">
          <Card className="border border-border/60">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Active Document Allocations
              </CardTitle>
              <CardDescription>
                Live settlement relationships linking posted payments with invoices or bills.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead>Allocation #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Payment #</TableHead>
                      <TableHead>Party</TableHead>
                      <TableHead>Target Document</TableHead>
                      <TableHead className="text-right">Allocated Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allActiveAllocations.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                          No active document allocations found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      allActiveAllocations.map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="font-mono text-xs font-medium">
                            {a.allocation_number}
                          </TableCell>
                          <TableCell className="text-xs">{a.allocation_date}</TableCell>
                          <TableCell className="font-mono text-xs text-primary">
                            {a.payment_number}
                          </TableCell>
                          <TableCell className="text-xs font-medium">{a.counterparty}</TableCell>
                          <TableCell className="font-mono text-xs font-semibold">
                            {a.invoice_number || a.bill_number}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                            ${Number(a.allocated_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                              Active
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleUnallocate(a.id, a.allocation_number)}
                              className="h-7 text-xs text-destructive hover:bg-destructive/10"
                            >
                              Unallocate
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* CREATE PAYMENT MODAL */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" />
              {createForm.payment_type === "customer_receipt" ? "Receive Customer Payment" : "Make Vendor Payment"}
            </DialogTitle>
            <DialogDescription>
              Record a money-in receipt or supplier disbursement with automated GL double-entry posting.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Transaction Type</Label>
                <Select
                  value={createForm.payment_type}
                  onValueChange={(val: any) => setCreateForm({ ...createForm, payment_type: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customer_receipt">Customer Receipt (Money In)</SelectItem>
                    <SelectItem value="vendor_payment">Vendor Payment (Money Out)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Payment Date</Label>
                <Input
                  type="date"
                  value={createForm.payment_date}
                  onChange={(e) => setCreateForm({ ...createForm, payment_date: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {createForm.payment_type === "customer_receipt" ? (
                <div className="space-y-1.5">
                  <Label>Customer</Label>
                  <Select
                    value={createForm.customer_id}
                    onValueChange={(val) => setCreateForm({ ...createForm, customer_id: val })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label>Vendor</Label>
                  <Select
                    value={createForm.vendor_id}
                    onValueChange={(val) => setCreateForm({ ...createForm, vendor_id: val })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Vendor" />
                    </SelectTrigger>
                    <SelectContent>
                      {vendors.map((v) => (
                        <SelectItem key={v.id} value={String(v.id)}>
                          {v.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Payment Amount ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={createForm.amount}
                  onChange={(e) => setCreateForm({ ...createForm, amount: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Payment Source</Label>
                <Select
                  value={createForm.payment_source_type}
                  onValueChange={(val: any) => setCreateForm({ ...createForm, payment_source_type: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank">Bank Account</SelectItem>
                    <SelectItem value="cash">Petty Cash / Direct Cash</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {createForm.payment_source_type === "bank" ? (
                <div className="space-y-1.5">
                  <Label>Bank Account</Label>
                  <Select
                    value={createForm.bank_account_id}
                    onValueChange={(val) => setCreateForm({ ...createForm, bank_account_id: val })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Bank Account" />
                    </SelectTrigger>
                    <SelectContent>
                      {bankAccounts.map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>
                          {b.bank_name} - {b.account_name} ({b.masked_account_number})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label>Cash GL Account</Label>
                  <Select
                    value={createForm.cash_account_id}
                    onValueChange={(val) => setCreateForm({ ...createForm, cash_account_id: val })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Leaf Account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts
                        .filter((a) => !a.is_header && a.account_type_category === "asset")
                        .map((acc) => (
                          <SelectItem key={acc.id} value={String(acc.id)}>
                            {acc.code} - {acc.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <Select
                  value={createForm.payment_method}
                  onValueChange={(val) => setCreateForm({ ...createForm, payment_method: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">Bank Wire / Transfer</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                    <SelectItem value="card">Credit / Debit Card</SelectItem>
                    <SelectItem value="upi">UPI / Electronic</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Reference (Cheque / UTR #)</Label>
                <Input
                  placeholder="e.g. CHK-10023 or WIRE-771"
                  value={createForm.reference}
                  onChange={(e) => setCreateForm({ ...createForm, reference: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Memo / Notes</Label>
              <Input
                placeholder="Optional notes or transaction memo"
                value={createForm.notes}
                onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="auto_post"
                checked={createForm.auto_post}
                onChange={(e) => setCreateForm({ ...createForm, auto_post: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <Label htmlFor="auto_post" className="cursor-pointer text-xs">
                Immediately post to General Ledger upon creation (Double-Entry Engine #8)
              </Label>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting ? "Processing..." : createForm.auto_post ? "Create & Post" : "Save Draft"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ALLOCATION WORKBENCH MODAL */}
      <Dialog open={isAllocateModalOpen} onOpenChange={setIsAllocateModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Split className="h-5 w-5 text-primary" />
              Allocate Payment {selectedPayment?.payment_number}
            </DialogTitle>
            <DialogDescription>
              Match available unallocated funds against open invoices or bills for{" "}
              <strong className="text-foreground">
                {selectedPayment?.customer_name || selectedPayment?.vendor_name}
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 p-3 bg-muted/30 rounded-lg border border-border/50 text-xs">
                <div>
                  <div className="text-muted-foreground">Total Payment:</div>
                  <div className="text-base font-bold font-mono">
                    ${Number(selectedPayment.amount).toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Already Allocated:</div>
                  <div className="text-base font-bold font-mono text-blue-600 dark:text-blue-400">
                    ${Number(selectedPayment.allocated_amount).toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Available to Allocate:</div>
                  <div className="text-base font-bold font-mono text-amber-600 dark:text-amber-400">
                    ${Number(selectedPayment.unallocated_amount).toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase text-muted-foreground">
                  Eligible Outstanding Documents
                </div>

                <div className="border border-border/60 rounded-md overflow-x-auto max-h-[320px]">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead>Document #</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead className="text-right">Paid</TableHead>
                        <TableHead className="text-right">Balance Due</TableHead>
                        <TableHead className="text-right w-[160px]">Apply Allocation ($)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {availableDocs.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="h-24 text-center text-muted-foreground text-xs">
                            No open or partially paid documents found for this counterparty.
                          </TableCell>
                        </TableRow>
                      ) : (
                        availableDocs.map((doc) => {
                          const balDue = Number(doc.balance_due);
                          const currentVal = allocationInputs[doc.id] || "";

                          return (
                            <TableRow key={doc.id}>
                              <TableCell className="font-mono text-xs font-medium">
                                {doc.document_number}
                              </TableCell>
                              <TableCell className="text-xs">{doc.date}</TableCell>
                              <TableCell className="text-right font-mono text-xs">
                                ${Number(doc.total_amount).toFixed(2)}
                              </TableCell>
                              <TableCell className="text-right font-mono text-xs text-muted-foreground">
                                ${Number(doc.amount_paid).toFixed(2)}
                              </TableCell>
                              <TableCell className="text-right font-mono text-xs font-bold text-amber-600">
                                ${balDue.toFixed(2)}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center gap-1 justify-end">
                                  <Input
                                    type="number"
                                    step="0.01"
                                    placeholder="0.00"
                                    value={currentVal}
                                    onChange={(e) =>
                                      setAllocationInputs({
                                        ...allocationInputs,
                                        [doc.id]: e.target.value,
                                      })
                                    }
                                    className="h-7 w-24 text-right font-mono text-xs"
                                  />
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      const unalloc = Number(selectedPayment.unallocated_amount);
                                      const fillAmt = Math.min(balDue, unalloc);
                                      setAllocationInputs({
                                        ...allocationInputs,
                                        [doc.id]: String(fillAmt.toFixed(2)),
                                      });
                                    }}
                                    className="h-7 px-2 text-[10px]"
                                    title="Auto-fill Max"
                                  >
                                    Max
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button variant="outline" onClick={() => setIsAllocateModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleExecuteAllocation}
                  disabled={submitting || availableDocs.length === 0}
                  className="gap-2"
                >
                  {submitting ? "Allocating..." : "Confirm Allocation"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* REVERSE PAYMENT MODAL */}
      <Dialog open={isReverseModalOpen} onOpenChange={setIsReverseModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <RotateCcw className="h-5 w-5" />
              Reverse Payment {selectedPayment?.payment_number}
            </DialogTitle>
            <DialogDescription>
              This will invert the double-entry journal in the General Ledger and automatically unallocate any active document settlements.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Reason for Reversal</Label>
              <Input
                placeholder="e.g. Check returned NSF, payment error..."
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                required
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReverseModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleExecuteReversal}
              disabled={submitting || !reverseReason.trim()}
            >
              {submitting ? "Reversing..." : "Confirm Reversal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PAYMENT DETAIL & TRACEABILITY MODAL */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Payment Traceability: {selectedPayment?.payment_number}
            </DialogTitle>
            <DialogDescription>
              Audit lineage: Payment &rarr; Allocations &rarr; Invoices/Bills &rarr; Journal Entry &rarr; Bank &rarr; GL.
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-4 text-xs">
              {/* DETAILS GRID */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-muted/20 border border-border/50 rounded-lg">
                <div>
                  <div className="text-muted-foreground">Type:</div>
                  <div className="font-semibold capitalize">
                    {selectedPayment.payment_type.replace("_", " ")}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Total Amount:</div>
                  <div className="font-bold font-mono text-sm">
                    ${Number(selectedPayment.amount).toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Counterparty:</div>
                  <div className="font-semibold">
                    {selectedPayment.customer_name || selectedPayment.vendor_name}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Status:</div>
                  <Badge variant="outline" className="text-[10px] uppercase font-semibold">
                    {selectedPayment.status}
                  </Badge>
                </div>
              </div>

              {/* ACCOUNTING & BANK LINKS */}
              <div className="space-y-1.5 p-3 bg-muted/10 border border-border/40 rounded-lg">
                <div className="font-semibold text-muted-foreground uppercase text-[11px]">
                  Accounting & Subledger Links
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-muted-foreground">Posted Journal Entry: </span>
                    <span className="font-mono font-medium text-primary">
                      {selectedPayment.journal_entry_number || "None"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Cash/Bank Source: </span>
                    <span className="font-medium">
                      {selectedPayment.bank_account_name || selectedPayment.cash_account_name || "None"}
                    </span>
                  </div>
                  {selectedPayment.reversal_journal_entry_number && (
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Reversal Journal Entry: </span>
                      <span className="font-mono text-destructive font-medium">
                        {selectedPayment.reversal_journal_entry_number}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* ALLOCATIONS */}
              <div className="space-y-2">
                <div className="font-semibold text-muted-foreground uppercase text-[11px]">
                  Document Allocations ({selectedPayment.allocations?.length || 0})
                </div>
                <div className="border border-border/60 rounded-md overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead>Allocation #</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Document</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(!selectedPayment.allocations || selectedPayment.allocations.length === 0) ? (
                        <TableRow>
                          <TableCell colSpan={5} className="h-16 text-center text-muted-foreground">
                            No allocations recorded.
                          </TableCell>
                        </TableRow>
                      ) : (
                        selectedPayment.allocations.map((a) => (
                          <TableRow key={a.id}>
                            <TableCell className="font-mono">{a.allocation_number}</TableCell>
                            <TableCell>{a.allocation_date}</TableCell>
                            <TableCell className="font-mono font-semibold">
                              {a.invoice_number || a.bill_number}
                            </TableCell>
                            <TableCell className="text-right font-mono font-bold">
                              ${Number(a.allocated_amount).toFixed(2)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={a.status === "active" ? "default" : "destructive"}
                                className="text-[10px]"
                              >
                                {a.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* AUDIT TRAIL */}
              <div className="space-y-2">
                <div className="font-semibold text-muted-foreground uppercase text-[11px] flex items-center gap-1.5">
                  <History className="h-3.5 w-3.5" />
                  Audit Trail
                </div>
                <div className="border border-border/60 rounded-md overflow-x-auto max-h-[160px]">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="h-16 text-center text-muted-foreground">
                            No audit logs.
                          </TableCell>
                        </TableRow>
                      ) : (
                        auditLogs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="whitespace-nowrap font-mono text-[11px]">
                              {new Date(log.created_at).toLocaleString()}
                            </TableCell>
                            <TableCell className="font-mono text-primary text-[11px]">
                              {log.action}
                            </TableCell>
                            <TableCell>{log.actor_name || "System"}</TableCell>
                            <TableCell className="text-muted-foreground">{log.notes}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button variant="outline" onClick={() => setIsDetailModalOpen(false)}>
                  Close
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PaymentsTab;
