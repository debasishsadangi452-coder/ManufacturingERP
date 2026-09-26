import React, { useState, useEffect } from "react";
import {
  ReceiptText,
  Search,
  Plus,
  Check,
  CheckCircle2,
  AlertCircle,
  Undo2,
  Trash2,
  Edit3,
  ChevronDown,
  ChevronRight,
  FileText,
  Paperclip,
  History,
  Send,
  XCircle,
  FileUp,
  Download,
  AlertTriangle,
  Scale,
  Calendar,
  Layers,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import {
  JournalEntryItem,
  JournalEntryLineItem,
  JournalEntryAttachmentItem,
  JournalEntryAuditLogItem,
  getJournalEntries,
  getJournalEntry,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  submitJournalEntry,
  approveJournalEntry,
  rejectJournalEntry,
  revertJournalEntryToDraft,
  postJournalEntry,
  reverseJournalEntry,
  uploadJournalAttachment,
  deleteJournalAttachment,
  getJournalAuditTrail,
} from "@/lib/api";

const CATEGORY_COLORS: Record<string, string> = {
  asset: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  liability: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  equity: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  revenue: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  expense: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
};

const STATUS_CONFIG: Record<string, { label: string; badge: string; icon: any }> = {
  draft: {
    label: "Draft",
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
    icon: AlertCircle,
  },
  submitted: {
    label: "Submitted",
    badge: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30",
    icon: Send,
  },
  approved: {
    label: "Approved",
    badge: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    badge: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30",
    icon: XCircle,
  },
  posted: {
    label: "Posted",
    badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    icon: Check,
  },
  reversed: {
    label: "Reversed",
    badge: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30",
    icon: Undo2,
  },
};

const ENTRY_TYPE_LABELS: Record<string, string> = {
  manual: "Manual Journal",
  adjusting: "Adjusting Entry",
  reclassifying: "Reclassification",
  closing: "Closing Entry",
  opening: "Opening Balance",
  reversal: "Reversal",
  system: "System Generated",
};

interface JournalsTabProps {
  accounts: any[];
  currency?: string;
  onRefreshSummary?: () => void;
}

export default function JournalsTab({ accounts, currency = "USD", onRefreshSummary }: JournalsTabProps) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<JournalEntryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [expandedEntryId, setExpandedEntryId] = useState<number | null>(null);

  // Modal States
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntryItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState<{
    entry_type: string;
    transaction_date: string;
    reference: string;
    description: string;
    explanation: string;
    lines: Array<{ account: string; debit: string; credit: string; description: string }>;
  }>({
    entry_type: "manual",
    transaction_date: new Date().toISOString().split("T")[0],
    reference: "",
    description: "",
    explanation: "",
    lines: [
      { account: "", debit: "", credit: "", description: "" },
      { account: "", debit: "", credit: "", description: "" },
    ],
  });

  // Rejection Dialog
  const [rejectingEntry, setRejectingEntry] = useState<JournalEntryItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Reversal Dialog
  const [reversingEntry, setReversingEntry] = useState<JournalEntryItem | null>(null);
  const [reversalDate, setReversalDate] = useState("");
  const [reversalReason, setReversalReason] = useState("");

  // Audit Trail Dialog
  const [auditEntry, setAuditEntry] = useState<JournalEntryItem | null>(null);
  const [auditLogs, setAuditLogs] = useState<JournalEntryAuditLogItem[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  // File Upload
  const [uploadingForEntryId, setUploadingForEntryId] = useState<number | null>(null);
  const [attachmentDescription, setAttachmentDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Filter leaf accounts for posting
  const leafAccounts = accounts
    .filter((a) => !a.is_header && a.is_active !== false)
    .sort((a, b) => a.code.localeCompare(b.code));

  const fetchEntries = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (statusFilter !== "all") params.status = statusFilter;
      if (typeFilter !== "all") params.entry_type = typeFilter;
      if (sourceFilter !== "all") params.source_module = sourceFilter;
      if (search) params.search = search;

      const res = await getJournalEntries(params);
      setEntries(res.data || []);
    } catch (err: any) {
      toast.error("Failed to load journal entries: " + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, [statusFilter, typeFilter, sourceFilter]);

  // Handle Search submit or debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEntries();
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingEntry(null);
    setFormData({
      entry_type: "manual",
      transaction_date: new Date().toISOString().split("T")[0],
      reference: "",
      description: "",
      explanation: "",
      lines: [
        { account: leafAccounts.length > 0 ? String(leafAccounts[0].id) : "", debit: "", credit: "", description: "" },
        { account: leafAccounts.length > 1 ? String(leafAccounts[1].id) : "", debit: "", credit: "", description: "" },
      ],
    });
    setIsEntryModalOpen(true);
  };

  // Open Edit Modal for Draft
  const handleOpenEditModal = (entry: JournalEntryItem) => {
    if (entry.status !== "draft" && entry.status !== "rejected") {
      toast.error(`Cannot edit entry with status '${entry.status}'.`);
      return;
    }
    setEditingEntry(entry);
    setFormData({
      entry_type: entry.entry_type || "manual",
      transaction_date: entry.transaction_date,
      reference: entry.reference || "",
      description: entry.description || "",
      explanation: entry.explanation || "",
      lines: entry.lines.map((l) => ({
        account: String(l.account),
        debit: parseFloat(l.debit) > 0 ? l.debit : "",
        credit: parseFloat(l.credit) > 0 ? l.credit : "",
        description: l.description || "",
      })),
    });
    setIsEntryModalOpen(true);
  };

  const handleAddLine = () => {
    setFormData((prev) => ({
      ...prev,
      lines: [...prev.lines, { account: "", debit: "", credit: "", description: "" }],
    }));
  };

  const handleRemoveLine = (idx: number) => {
    if (formData.lines.length <= 2) {
      toast.error("A double-entry journal requires at least two lines.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== idx),
    }));
  };

  const handleLineChange = (index: number, field: string, value: string) => {
    setFormData((prev) => {
      const updatedLines = [...prev.lines];
      const line = { ...updatedLines[index] };

      if (field === "debit") {
        line.debit = value;
        if (parseFloat(value) > 0) line.credit = "";
      } else if (field === "credit") {
        line.credit = value;
        if (parseFloat(value) > 0) line.debit = "";
      } else {
        (line as any)[field] = value;
      }

      updatedLines[index] = line;
      return { ...prev, lines: updatedLines };
    });
  };

  const calculateTotals = () => {
    let debits = 0;
    let credits = 0;
    formData.lines.forEach((l) => {
      debits += parseFloat(l.debit) || 0;
      credits += parseFloat(l.credit) || 0;
    });
    const diff = Math.abs(debits - credits);
    const isBalanced = debits > 0 && credits > 0 && diff < 0.005;
    return { debits, credits, diff, isBalanced };
  };

  // Save / Submit / Post
  const handleSaveEntry = async (actionType: "draft" | "submit" | "post") => {
    const { debits, credits, isBalanced } = calculateTotals();

    if (formData.lines.length < 2) {
      toast.error("A journal entry requires at least 2 lines.");
      return;
    }

    for (let i = 0; i < formData.lines.length; i++) {
      const l = formData.lines[i];
      if (!l.account) {
        toast.error(`Line ${i + 1} has no account selected.`);
        return;
      }
      const d = parseFloat(l.debit) || 0;
      const c = parseFloat(l.credit) || 0;
      if (d === 0 && c === 0) {
        toast.error(`Line ${i + 1} must have either a debit or credit amount.`);
        return;
      }
      if (d > 0 && c > 0) {
        toast.error(`Line ${i + 1} cannot have both debit and credit.`);
        return;
      }
    }

    if ((actionType === "submit" || actionType === "post") && !isBalanced) {
      toast.error("Double-Entry Equilibrium Error", {
        description: `Total debits ($${debits.toFixed(2)}) must equal total credits ($${credits.toFixed(2)}) before ${actionType}. Difference: $${Math.abs(debits - credits).toFixed(2)}`,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: any = {
        entry_type: formData.entry_type,
        transaction_date: formData.transaction_date,
        reference: formData.reference,
        description: formData.description,
        explanation: formData.explanation,
        lines: formData.lines.map((l, idx) => ({
          account: Number(l.account),
          debit: l.debit ? parseFloat(l.debit).toFixed(2) : "0.00",
          credit: l.credit ? parseFloat(l.credit).toFixed(2) : "0.00",
          description: l.description,
          line_number: idx + 1,
        })),
      };

      let entryRes: JournalEntryItem;
      if (editingEntry) {
        const res = await updateJournalEntry(editingEntry.id, payload);
        entryRes = res.data;
      } else {
        const res = await createJournalEntry(payload);
        entryRes = res.data;
      }

      if (actionType === "submit") {
        await submitJournalEntry(entryRes.id);
        toast.success(`Journal entry ${entryRes.entry_number} submitted for approval.`);
      } else if (actionType === "post") {
        await postJournalEntry(entryRes.id);
        toast.success(`Journal entry ${entryRes.entry_number} posted directly to General Ledger.`);
      } else {
        toast.success(`Draft journal entry ${entryRes.entry_number} saved.`);
      }

      setIsEntryModalOpen(false);
      fetchEntries();
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.response?.data?.non_field_errors?.[0] || err.message;
      toast.error("Operation failed: " + (typeof msg === "object" ? JSON.stringify(msg) : msg));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Workflow Handlers
  const handleSubmitForApproval = async (entryId: number) => {
    try {
      await submitJournalEntry(entryId);
      toast.success("Journal entry submitted for approval.");
      fetchEntries();
    } catch (err: any) {
      toast.error("Failed to submit: " + (err.response?.data?.error || err.message));
    }
  };

  const handleApprove = async (entryId: number) => {
    try {
      await approveJournalEntry(entryId);
      toast.success("Journal entry approved successfully.");
      fetchEntries();
    } catch (err: any) {
      toast.error("Failed to approve: " + (err.response?.data?.error || err.message));
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingEntry) return;
    if (!rejectionReason.trim()) {
      toast.error("Rejection reason is required.");
      return;
    }
    try {
      await rejectJournalEntry(rejectingEntry.id, { reason: rejectionReason.trim() });
      toast.success(`Journal entry ${rejectingEntry.entry_number} rejected.`);
      setRejectingEntry(null);
      setRejectionReason("");
      fetchEntries();
    } catch (err: any) {
      toast.error("Failed to reject: " + (err.response?.data?.error || err.message));
    }
  };

  const handleRevertToDraft = async (entryId: number) => {
    try {
      await revertJournalEntryToDraft(entryId);
      toast.success("Journal entry reverted to draft.");
      fetchEntries();
    } catch (err: any) {
      toast.error("Failed to revert: " + (err.response?.data?.error || err.message));
    }
  };

  const handlePost = async (entryId: number) => {
    try {
      await postJournalEntry(entryId);
      toast.success("Journal entry posted to General Ledger.");
      fetchEntries();
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      toast.error("Failed to post: " + (err.response?.data?.error || err.message));
    }
  };

  const handleDelete = async (entryId: number) => {
    if (!window.confirm("Are you sure you want to delete this draft entry?")) return;
    try {
      await deleteJournalEntry(entryId);
      toast.success("Draft entry deleted.");
      fetchEntries();
    } catch (err: any) {
      toast.error("Failed to delete: " + (err.response?.data?.error || err.message));
    }
  };

  // Reversal
  const handleOpenReverseModal = (entry: JournalEntryItem) => {
    setReversingEntry(entry);
    setReversalDate(new Date().toISOString().split("T")[0]);
    setReversalReason("");
  };

  const handleConfirmReverse = async () => {
    if (!reversingEntry) return;
    try {
      await reverseJournalEntry(reversingEntry.id, {
        reason: reversalReason.trim(),
        transaction_date: reversalDate || undefined,
      });
      toast.success(`Journal entry ${reversingEntry.entry_number} reversed with balanced offsetting lines.`);
      setReversingEntry(null);
      fetchEntries();
      if (onRefreshSummary) onRefreshSummary();
    } catch (err: any) {
      toast.error("Failed to reverse: " + (err.response?.data?.error || err.message));
    }
  };

  // Audit Trail
  const handleOpenAuditModal = async (entry: JournalEntryItem) => {
    setAuditEntry(entry);
    setLoadingAudit(true);
    try {
      const res = await getJournalAuditTrail(entry.id);
      setAuditLogs(res.data || []);
    } catch (err: any) {
      toast.error("Failed to load audit trail: " + err.message);
    } finally {
      setLoadingAudit(false);
    }
  };

  // Attachments
  const handleUploadAttachment = async (entryId: number) => {
    if (!selectedFile) {
      toast.error("Please select a file to upload.");
      return;
    }
    const fd = new FormData();
    fd.append("file", selectedFile);
    if (attachmentDescription) fd.append("description", attachmentDescription);

    try {
      await uploadJournalAttachment(entryId, fd);
      toast.success("Attachment uploaded successfully.");
      setSelectedFile(null);
      setAttachmentDescription("");
      setUploadingForEntryId(null);
      fetchEntries();
    } catch (err: any) {
      toast.error("Failed to upload attachment: " + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteAttachment = async (entryId: number, attachmentId: number) => {
    if (!window.confirm("Are you sure you want to remove this attachment?")) return;
    try {
      await deleteJournalAttachment(entryId, attachmentId);
      toast.success("Attachment removed.");
      fetchEntries();
    } catch (err: any) {
      toast.error("Failed to remove attachment: " + err.message);
    }
  };

  // KPIs
  const totalEntries = entries.length;
  const postedEntries = entries.filter((e) => e.status === "posted");
  const postedVolume = postedEntries.reduce((sum, e) => sum + (parseFloat(e.total_debit) || 0), 0);
  const pendingCount = entries.filter((e) => e.status === "draft" || e.status === "submitted").length;
  const reversalsCount = entries.filter((e) => e.status === "reversed" || e.reversal_of).length;

  const totals = calculateTotals();

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Total Journal Entries</p>
              <p className="text-2xl font-bold tracking-tight text-foreground">{totalEntries}</p>
              <p className="text-[11px] text-muted-foreground">All transaction ledgers</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <ReceiptText className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Posted Volume</p>
              <p className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                ${postedVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-[11px] text-muted-foreground">{postedEntries.length} entries in General Ledger</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Pending Review / Draft</p>
              <p className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
                {pendingCount}
              </p>
              <p className="text-[11px] text-muted-foreground">Drafts & submitted for approval</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <AlertCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Reversals & Inversions</p>
              <p className="text-2xl font-bold tracking-tight text-slate-600 dark:text-slate-400">
                {reversalsCount}
              </p>
              <p className="text-[11px] text-muted-foreground">Audit corrections & offsets</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-slate-500/10 flex items-center justify-center text-slate-600 dark:text-slate-400">
              <Undo2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Control Bar: Search, Filters, and New Journal Entry Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search entry #, ref, narration, explanation..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          {/* Status Chips */}
          <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/40 overflow-x-auto">
            {["all", "draft", "submitted", "approved", "rejected", "posted", "reversed"].map((st) => (
              <Button
                key={st}
                variant="ghost"
                size="sm"
                onClick={() => setStatusFilter(st)}
                className={`h-7 px-2.5 text-xs capitalize ${
                  statusFilter === st
                    ? "bg-background text-foreground shadow-xs font-medium"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {st === "all" ? "All" : st}
              </Button>
            ))}
          </div>

          {/* Entry Type Filter */}
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-9 w-[150px] text-xs">
              <SelectValue placeholder="Entry Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="manual">Manual Journal</SelectItem>
              <SelectItem value="adjusting">Adjusting Entry</SelectItem>
              <SelectItem value="reclassifying">Reclassification</SelectItem>
              <SelectItem value="opening">Opening Balance</SelectItem>
              <SelectItem value="closing">Closing Entry</SelectItem>
              <SelectItem value="reversal">Reversal Entry</SelectItem>
            </SelectContent>
          </Select>

          {/* Source Module Filter */}
          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="h-9 w-[150px] text-xs">
              <SelectValue placeholder="Source Module" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
              <SelectItem value="sales">Sales Invoices</SelectItem>
              <SelectItem value="procurement">Purchase Bills</SelectItem>
              <SelectItem value="expense">Expenses</SelectItem>
              <SelectItem value="inventory">Inventory</SelectItem>
              <SelectItem value="production">Manufacturing</SelectItem>
              <SelectItem value="reversal">Reversals</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          size="sm"
          onClick={handleOpenCreateModal}
          className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
        >
          <Plus className="h-3.5 w-3.5" />
          New Journal Entry
        </Button>
      </div>

      {/* Main Journal Entries Table */}
      <Card className="border border-border/60 overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="w-[36px]"></TableHead>
              <TableHead className="w-[140px]">Entry #</TableHead>
              <TableHead className="w-[105px]">Date</TableHead>
              <TableHead className="w-[110px]">Type</TableHead>
              <TableHead className="w-[110px]">Source</TableHead>
              <TableHead className="w-[120px]">Reference</TableHead>
              <TableHead>Narration & Explanation</TableHead>
              <TableHead className="w-[110px] text-right">Debit ($)</TableHead>
              <TableHead className="w-[110px] text-right">Credit ($)</TableHead>
              <TableHead className="w-[115px] text-center">Status</TableHead>
              <TableHead className="w-[160px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={11} className="h-32 text-center text-muted-foreground">
                  Loading journal entries...
                </TableCell>
              </TableRow>
            ) : entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="h-32 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <ReceiptText className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm font-medium">No journal entries found</p>
                    <p className="text-xs text-muted-foreground">
                      Create a manual journal entry or generate automatic transactions from ERP subledgers.
                    </p>
                    <Button size="sm" variant="outline" onClick={handleOpenCreateModal} className="mt-2 text-xs gap-1.5">
                      <Plus className="h-3.5 w-3.5" />
                      Create Manual Entry
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              entries.map((entry) => {
                const isExpanded = expandedEntryId === entry.id;
                const statusMeta = STATUS_CONFIG[entry.status] || STATUS_CONFIG.draft;
                const isReversal = Boolean(entry.reversal_of);
                const attachmentsCount = entry.attachments?.length || 0;

                return (
                  <React.Fragment key={entry.id}>
                    <TableRow
                      className={`hover:bg-muted/30 transition-colors cursor-pointer ${
                        isExpanded ? "bg-muted/20" : ""
                      }`}
                      onClick={() => setExpandedEntryId(isExpanded ? null : entry.id)}
                    >
                      <TableCell className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setExpandedEntryId(isExpanded ? null : entry.id)}
                          className="h-5 w-5 flex items-center justify-center text-muted-foreground hover:text-foreground"
                        >
                          {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        </button>
                      </TableCell>

                      <TableCell className="font-mono text-xs font-semibold text-primary">
                        <div className="flex items-center gap-1.5">
                          {isReversal && <Undo2 className="h-3 w-3 text-slate-400" />}
                          {entry.entry_number}
                          {attachmentsCount > 0 && (
                            <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground font-normal">
                              <Paperclip className="h-2.5 w-2.5" />
                              {attachmentsCount}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">{entry.transaction_date}</TableCell>

                      <TableCell className="text-xs">
                        <Badge variant="outline" className="text-[10px] font-normal">
                          {ENTRY_TYPE_LABELS[entry.entry_type] || entry.entry_type}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-xs">
                        <Badge variant="secondary" className="text-[10px] capitalize font-mono">
                          {entry.source_module}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-xs font-mono">
                        {entry.reference ? (
                          <span className="text-[11px] text-foreground">{entry.reference}</span>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">—</span>
                        )}
                      </TableCell>

                      <TableCell className="text-xs max-w-xs truncate text-foreground">
                        <div className="flex flex-col">
                          <span className="font-medium truncate">{entry.description || "No narration"}</span>
                          {entry.explanation && (
                            <span className="text-[10px] text-muted-foreground truncate">{entry.explanation}</span>
                          )}
                          {entry.reversal_of_entry_number && (
                            <span className="text-[10px] text-muted-foreground font-mono">
                              (Reversal of {entry.reversal_of_entry_number})
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-xs font-mono text-right font-medium">
                        ${parseFloat(entry.total_debit || "0").toFixed(2)}
                      </TableCell>

                      <TableCell className="text-xs font-mono text-right font-medium">
                        ${parseFloat(entry.total_credit || "0").toFixed(2)}
                      </TableCell>

                      <TableCell className="text-center">
                        <Badge variant="outline" className={`text-[10px] uppercase font-semibold ${statusMeta.badge}`}>
                          {statusMeta.label}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {/* Actions based on lifecycle state */}
                          {entry.status === "draft" && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenEditModal(entry)}
                                className="h-7 px-2 text-xs gap-1"
                                title="Edit Draft"
                              >
                                <Edit3 className="h-3 w-3" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleSubmitForApproval(entry.id)}
                                className="h-7 px-2 text-xs gap-1 border-blue-500/30 text-blue-600 hover:bg-blue-500/10"
                                title="Submit for Approval"
                              >
                                <Send className="h-3 w-3" />
                                Submit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePost(entry.id)}
                                className="h-7 px-2 text-xs gap-1 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
                                title="Post Directly to Ledger"
                              >
                                <Check className="h-3 w-3" />
                                Post
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(entry.id)}
                                className="h-7 w-7 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                                title="Delete Draft"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}

                          {entry.status === "submitted" && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleApprove(entry.id)}
                                className="h-7 px-2 text-xs gap-1 border-indigo-500/30 text-indigo-600 hover:bg-indigo-500/10"
                                title="Approve Entry"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setRejectingEntry(entry)}
                                className="h-7 px-2 text-xs gap-1 border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                                title="Reject Entry"
                              >
                                <XCircle className="h-3 w-3" />
                                Reject
                              </Button>
                            </>
                          )}

                          {entry.status === "approved" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePost(entry.id)}
                              className="h-7 px-2.5 text-xs gap-1 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
                            >
                              <Check className="h-3 w-3" />
                              Post to Ledger
                            </Button>
                          )}

                          {entry.status === "rejected" && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenEditModal(entry)}
                                className="h-7 px-2 text-xs gap-1"
                              >
                                <Edit3 className="h-3 w-3" />
                                Revise
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRevertToDraft(entry.id)}
                                className="h-7 px-2 text-xs text-muted-foreground"
                              >
                                Re-Draft
                              </Button>
                            </>
                          )}

                          {entry.status === "posted" && !isReversal && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenReverseModal(entry)}
                              className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                            >
                              <Undo2 className="h-3 w-3" />
                              Reverse
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenAuditModal(entry)}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                            title="Audit Trail"
                          >
                            <History className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>

                    {/* Expanded Row: Lines, Attachments, Explanations */}
                    {isExpanded && (
                      <TableRow className="bg-muted/15 border-b border-border/60">
                        <TableCell colSpan={11} className="p-4 pl-12">
                          <div className="space-y-4">
                            {/* Header details */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/40 pb-2">
                              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                <span>
                                  Period: <strong className="text-foreground">{entry.accounting_period_name || "Auto-detected"}</strong>
                                </span>
                                <span>•</span>
                                <span>
                                  Created by: <strong className="text-foreground">{entry.created_by_name || "System"}</strong>
                                </span>
                                {entry.approved_by_name && (
                                  <>
                                    <span>•</span>
                                    <span>
                                      Approved by: <strong className="text-indigo-600 dark:text-indigo-400">{entry.approved_by_name}</strong>
                                    </span>
                                  </>
                                )}
                                {entry.posted_by_name && (
                                  <>
                                    <span>•</span>
                                    <span>
                                      Posted by: <strong className="text-emerald-600 dark:text-emerald-400">{entry.posted_by_name}</strong>
                                    </span>
                                  </>
                                )}
                              </div>
                              <Badge
                                variant="outline"
                                className={`text-[10px] ${
                                  entry.is_balanced
                                    ? "border-emerald-500/30 text-emerald-600 bg-emerald-500/10"
                                    : "border-rose-500/30 text-rose-600 bg-rose-500/10"
                                }`}
                              >
                                {entry.is_balanced ? "✓ Equilibrium Balanced" : "⚠ Unbalanced"}
                              </Badge>
                            </div>

                            {/* Detailed Explanation / Business Justification */}
                            {entry.explanation && (
                              <div className="p-3 rounded-lg bg-background border border-border/60 text-xs space-y-1">
                                <span className="font-semibold text-foreground flex items-center gap-1.5 text-[11px]">
                                  <FileText className="h-3 w-3 text-primary" />
                                  Business Explanation & Justification
                                </span>
                                <p className="text-muted-foreground whitespace-pre-wrap">{entry.explanation}</p>
                              </div>
                            )}

                            {/* Rejection reason if present */}
                            {entry.rejection_reason && (
                              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs space-y-1">
                                <span className="font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 text-[11px]">
                                  <XCircle className="h-3 w-3" />
                                  Rejection Note
                                </span>
                                <p className="text-rose-700 dark:text-rose-300">{entry.rejection_reason}</p>
                              </div>
                            )}

                            {/* Lines Table */}
                            <div className="rounded-lg border border-border/60 bg-background overflow-hidden">
                              <Table>
                                <TableHeader className="bg-muted/20">
                                  <TableRow className="text-[11px]">
                                    <TableHead className="w-[50px]">#</TableHead>
                                    <TableHead className="w-[200px]">Account Code & Name</TableHead>
                                    <TableHead className="w-[110px]">Category</TableHead>
                                    <TableHead>Line Narration / Memo</TableHead>
                                    <TableHead className="w-[120px] text-right">Debit ($)</TableHead>
                                    <TableHead className="w-[120px] text-right">Credit ($)</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {(entry.lines || []).map((line: JournalEntryLineItem) => (
                                    <TableRow key={line.id} className="text-xs">
                                      <TableCell className="font-mono text-muted-foreground">{line.line_number}</TableCell>
                                      <TableCell className="font-medium text-foreground">
                                        <span className="font-mono text-primary font-semibold mr-1.5">{line.account_code}</span>
                                        {line.account_name}
                                      </TableCell>
                                      <TableCell>
                                        <Badge
                                          variant="outline"
                                          className={`text-[9px] capitalize ${CATEGORY_COLORS[line.account_category || ""] || ""}`}
                                        >
                                          {line.account_category}
                                        </Badge>
                                      </TableCell>
                                      <TableCell className="text-muted-foreground">{line.description || "—"}</TableCell>
                                      <TableCell className="font-mono text-right font-medium">
                                        {parseFloat(line.debit) > 0 ? `$${parseFloat(line.debit).toFixed(2)}` : "—"}
                                      </TableCell>
                                      <TableCell className="font-mono text-right font-medium">
                                        {parseFloat(line.credit) > 0 ? `$${parseFloat(line.credit).toFixed(2)}` : "—"}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                  {/* Line Summary */}
                                  <TableRow className="bg-muted/30 font-semibold text-xs border-t border-border">
                                    <TableCell colSpan={4} className="text-right">
                                      Total Equilibrium:
                                    </TableCell>
                                    <TableCell className="font-mono text-right text-emerald-600 dark:text-emerald-400">
                                      ${parseFloat(entry.total_debit || "0").toFixed(2)}
                                    </TableCell>
                                    <TableCell className="font-mono text-right text-emerald-600 dark:text-emerald-400">
                                      ${parseFloat(entry.total_credit || "0").toFixed(2)}
                                    </TableCell>
                                  </TableRow>
                                </TableBody>
                              </Table>
                            </div>

                            {/* Attachments Section */}
                            <div className="rounded-lg border border-border/60 bg-background p-3 space-y-2">
                              <div className="flex items-center justify-between">
                                <h5 className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
                                  <Paperclip className="h-3.5 w-3.5 text-primary" />
                                  Supporting Attachments ({entry.attachments?.length || 0})
                                </h5>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setUploadingForEntryId(uploadingForEntryId === entry.id ? null : entry.id)}
                                  className="h-6 px-2 text-[11px] gap-1 text-primary hover:text-primary"
                                >
                                  <FileUp className="h-3 w-3" />
                                  {uploadingForEntryId === entry.id ? "Cancel Upload" : "Add Attachment"}
                                </Button>
                              </div>

                              {/* Upload Form inline */}
                              {uploadingForEntryId === entry.id && (
                                <div className="p-3 rounded-md bg-muted/40 border border-border/60 flex flex-wrap items-center gap-2">
                                  <Input
                                    type="file"
                                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                                    className="h-8 text-xs max-w-xs"
                                  />
                                  <Input
                                    placeholder="Description / document note"
                                    value={attachmentDescription}
                                    onChange={(e) => setAttachmentDescription(e.target.value)}
                                    className="h-8 text-xs max-w-xs"
                                  />
                                  <Button
                                    size="sm"
                                    onClick={() => handleUploadAttachment(entry.id)}
                                    className="h-8 text-xs gap-1"
                                  >
                                    <FileUp className="h-3 w-3" />
                                    Upload
                                  </Button>
                                </div>
                              )}

                              {entry.attachments && entry.attachments.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                                  {entry.attachments.map((att: JournalEntryAttachmentItem) => (
                                    <div
                                      key={att.id}
                                      className="flex items-center justify-between p-2 rounded border border-border/60 bg-muted/20 text-xs"
                                    >
                                      <div className="flex items-center gap-2 truncate">
                                        <Paperclip className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                        <div className="truncate">
                                          <a
                                            href={att.file_url || att.file}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="font-medium text-primary hover:underline truncate block"
                                          >
                                            {att.filename}
                                          </a>
                                          <p className="text-[10px] text-muted-foreground">
                                            {(att.file_size / 1024).toFixed(1)} KB • {att.uploaded_by_name || "User"}
                                          </p>
                                        </div>
                                      </div>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleDeleteAttachment(entry.id, att.id)}
                                        className="h-6 w-6 p-0 text-muted-foreground hover:text-rose-500"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-[11px] text-muted-foreground italic">
                                  No supporting files attached to this entry.
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* CREATE / EDIT JOURNAL ENTRY MODAL */}
      <Dialog open={isEntryModalOpen} onOpenChange={setIsEntryModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <ReceiptText className="h-5 w-5 text-primary" />
              {editingEntry ? `Edit Draft Journal Entry (${editingEntry.entry_number})` : "New Manual Journal Entry"}
            </DialogTitle>
            <DialogDescription>
              Record atomic balanced double-entry transactions according to General Ledger standards.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Header parameters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Entry Type</Label>
                <Select
                  value={formData.entry_type}
                  onValueChange={(val) => setFormData((prev) => ({ ...prev, entry_type: val }))}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual Journal</SelectItem>
                    <SelectItem value="adjusting">Adjusting Entry</SelectItem>
                    <SelectItem value="reclassifying">Reclassification</SelectItem>
                    <SelectItem value="opening">Opening Balance Entry</SelectItem>
                    <SelectItem value="closing">Closing Entry</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Transaction Date</Label>
                <Input
                  type="date"
                  value={formData.transaction_date}
                  onChange={(e) => setFormData((prev) => ({ ...prev, transaction_date: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Reference # (Optional)</Label>
                <Input
                  placeholder="e.g. MJE-001, PO-990, INV-44"
                  value={formData.reference}
                  onChange={(e) => setFormData((prev) => ({ ...prev, reference: e.target.value }))}
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Transaction Narration (Description)</Label>
                <Input
                  placeholder="Short explanation for the journal header"
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Detailed Business Explanation / Justification</Label>
                <Input
                  placeholder="Comprehensive justification or memo for audit review"
                  value={formData.explanation}
                  onChange={(e) => setFormData((prev) => ({ ...prev, explanation: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            {/* Dynamic Lines Table */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Transaction Lines (Minimum 2 Balanced Lines)</Label>
                <Button size="sm" variant="outline" onClick={handleAddLine} className="h-7 text-xs gap-1">
                  <Plus className="h-3 w-3" />
                  Add Line
                </Button>
              </div>

              <div className="rounded-lg border border-border/60 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow className="text-xs">
                      <TableHead className="w-[36px]">#</TableHead>
                      <TableHead className="w-[280px]">Account (Leaf)</TableHead>
                      <TableHead>Line Narration</TableHead>
                      <TableHead className="w-[130px] text-right">Debit ($)</TableHead>
                      <TableHead className="w-[130px] text-right">Credit ($)</TableHead>
                      <TableHead className="w-[40px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {formData.lines.map((line, idx) => (
                      <TableRow key={idx} className="text-xs">
                        <TableCell className="font-mono text-center text-muted-foreground">{idx + 1}</TableCell>
                        <TableCell>
                          <Select
                            value={line.account}
                            onValueChange={(val) => handleLineChange(idx, "account", val)}
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue placeholder="Select leaf account..." />
                            </SelectTrigger>
                            <SelectContent className="max-h-56">
                              {leafAccounts.map((acc) => (
                                <SelectItem key={acc.id} value={String(acc.id)}>
                                  <span className="font-mono font-semibold mr-1.5 text-primary">{acc.code}</span>
                                  {acc.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            placeholder="Line memo..."
                            value={line.description}
                            onChange={(e) => handleLineChange(idx, "description", e.target.value)}
                            className="h-8 text-xs"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={line.debit}
                            onChange={(e) => handleLineChange(idx, "debit", e.target.value)}
                            className="h-8 text-xs font-mono text-right"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={line.credit}
                            onChange={(e) => handleLineChange(idx, "credit", e.target.value)}
                            className="h-8 text-xs font-mono text-right"
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemoveLine(idx)}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}

                    {/* Equilibrium Summary Footer */}
                    <TableRow className="bg-muted/40 font-semibold text-xs border-t border-border">
                      <TableCell colSpan={3} className="text-right flex items-center justify-end gap-2">
                        <span>Equilibrium Balance:</span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${
                            totals.isBalanced
                              ? "border-emerald-500/30 text-emerald-600 bg-emerald-500/10"
                              : "border-rose-500/30 text-rose-600 bg-rose-500/10"
                          }`}
                        >
                          {totals.isBalanced
                            ? "✓ Balanced ($0.00)"
                            : `⚠ Difference: $${totals.diff.toFixed(2)}`}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-right text-emerald-600 dark:text-emerald-400">
                        ${totals.debits.toFixed(2)}
                      </TableCell>
                      <TableCell className="font-mono text-right text-emerald-600 dark:text-emerald-400">
                        ${totals.credits.toFixed(2)}
                      </TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-border">
            <Button variant="ghost" size="sm" onClick={() => setIsEntryModalOpen(false)}>
              Cancel
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => handleSaveEntry("draft")}
                className="text-xs"
              >
                Save as Draft
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting || !totals.isBalanced}
                onClick={() => handleSaveEntry("submit")}
                className="text-xs border-blue-500/30 text-blue-600 hover:bg-blue-500/10 gap-1"
              >
                <Send className="h-3 w-3" />
                Submit for Approval
              </Button>
              <Button
                size="sm"
                disabled={isSubmitting || !totals.isBalanced}
                onClick={() => handleSaveEntry("post")}
                className="text-xs bg-emerald-600 text-white hover:bg-emerald-700 gap-1"
              >
                <Check className="h-3 w-3" />
                Post Directly to Ledger
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* REJECT ENTRY MODAL */}
      <Dialog open={Boolean(rejectingEntry)} onOpenChange={(open) => !open && setRejectingEntry(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base text-rose-600 dark:text-rose-400">
              <XCircle className="h-5 w-5" />
              Reject Journal Entry ({rejectingEntry?.entry_number})
            </DialogTitle>
            <DialogDescription>
              Please provide a clear justification for rejecting this journal entry. The author will be notified to make revisions.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <Label className="text-xs">Rejection Reason (Required)</Label>
            <textarea
              className="w-full min-h-[90px] rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder="e.g. Debit line 2 mapped to incorrect expense account; please reclassify to Supplies..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setRejectingEntry(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={handleConfirmReject}
              disabled={!rejectionReason.trim()}
              className="text-xs gap-1"
            >
              <XCircle className="h-3.5 w-3.5" />
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* REVERSE ENTRY MODAL */}
      <Dialog open={Boolean(reversingEntry)} onOpenChange={(open) => !open && setReversingEntry(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Undo2 className="h-5 w-5 text-slate-500" />
              Reverse Journal Entry ({reversingEntry?.entry_number})
            </DialogTitle>
            <DialogDescription>
              Generates a balanced reversing journal entry that automatically inverts all debits and credits, preserving full double-entry audit lineage.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs">Reversal Transaction Date</Label>
              <Input
                type="date"
                value={reversalDate}
                onChange={(e) => setReversalDate(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Reason for Reversal (Optional)</Label>
              <textarea
                className="w-full min-h-[80px] rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="e.g. Transaction posted to wrong period; billing error; duplicate invoice..."
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setReversingEntry(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleConfirmReverse} className="text-xs gap-1 bg-slate-800 text-white hover:bg-slate-700">
              <Undo2 className="h-3.5 w-3.5" />
              Post Reversal Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AUDIT TRAIL MODAL */}
      <Dialog open={Boolean(auditEntry)} onOpenChange={(open) => !open && setAuditEntry(null)}>
        <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <History className="h-5 w-5 text-primary" />
              Audit Trail — {auditEntry?.entry_number}
            </DialogTitle>
            <DialogDescription>
              Immutable chronological record of all lifecycle events for this journal entry.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {loadingAudit ? (
              <p className="text-xs text-muted-foreground text-center py-4">Loading audit trail...</p>
            ) : auditLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No audit history found.</p>
            ) : (
              <div className="relative border-l border-border/80 ml-3 space-y-4 pl-4 py-1">
                {auditLogs.map((log) => (
                  <div key={log.id} className="relative space-y-1">
                    <div className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background" />
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-foreground uppercase">{log.action}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Actor: <strong className="text-foreground">{log.performed_by_name || "System"}</strong>
                    </p>
                    {log.details && Object.keys(log.details).length > 0 && (
                      <pre className="text-[10px] bg-muted/40 p-2 rounded border border-border/60 overflow-x-auto text-muted-foreground font-mono">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setAuditEntry(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
