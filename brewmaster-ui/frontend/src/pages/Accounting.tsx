import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Calendar,
  FolderTree,
  Sliders,
  Plus,
  Search,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Building2,
  Sparkles,
  RefreshCw,
  Trash2,
  Edit3,
  ChevronDown,
  ChevronRight,
  Shield,
  ShieldCheck,
  Layers,
  LayoutDashboard,
  Check,
  FileSpreadsheet,
  ArrowRight,
  ArrowLeft,
  TrendingUp,
  Landmark,
  Scale,
  Network,
  Boxes,
  Users,
  Factory,
  ShoppingCart,
  Database,
  ReceiptText,
  Undo2,
  CheckCheck,
  FilePlus2,
  Calculator,
  CornerDownRight,
  BookText,
  BadgeDollarSign,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  UserCheck,
  CreditCard,
  Cloud,
  History,
  Receipt,
  Upload,
  FileText,
  Percent,
  Compass,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import BankingTab from "@/components/accounting/BankingTab";
import PaymentsTab from "@/components/accounting/PaymentsTab";
import TaxesTab from "@/components/accounting/TaxesTab";
import JournalsTab from "@/components/accounting/JournalsTab";
import { PeriodClosingTab } from "@/components/accounting/PeriodClosingTab";
import { FinancialReportsTab } from "@/components/accounting/FinancialReportsTab";
import { QuickBooksTab } from "@/components/accounting/QuickBooksTab";
import { AccountingDashboardTab } from "@/components/accounting/AccountingDashboardTab";
import { DatabaseArchitectureTab } from "@/components/accounting/DatabaseArchitectureTab";
import { APIArchitectureTab } from "@/components/accounting/APIArchitectureTab";
import { UIArchitectureTab } from "@/components/accounting/UIArchitectureTab";
import { RolesPermissionsTab } from "@/components/accounting/RolesPermissionsTab";
import { ApprovalWorkflowTab } from "@/components/accounting/ApprovalWorkflowTab";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import {
  getAccountingSummary,
  getERPContext,
  getFiscalYears,
  createFiscalYear,
  generateFiscalYearPeriods,
  closeFiscalYear,
  reopenFiscalYear,
  startNextFiscalYear,
  getAccountingPeriods,
  lockAccountingPeriod,
  unlockAccountingPeriod,
  closeAccountingPeriod,
  getAccountTypes,
  getAccounts,
  getAccountTree,
  createAccount,
  updateAccount,
  deleteAccount,
  seedStandardCOA,
  getAccountingSettings,
  updateAccountingSettings,
  getJournalEntries,
  createJournalEntry,
  deleteJournalEntry,
  postJournalEntry,
  reverseJournalEntry,
  getGeneralLedgerSummary,
  getAccountLedger,
  getARSummary,
  getARAgingReport,
  getARInvoices,
  postInvoiceToAR,
  recordARPayment,
  getCustomerARStatement,
  getAPSummary,
  getAPAgingReport,
  getAPBills,
  postBillToAP,
  recordAPPayment,
  getVendorAPStatement,
  getSalesAccountingSummary,
  getSalesAccountingInvoices,
  getSalesAccountingPreview,
  postSalesInvoiceToAccounting,
  reverseSalesInvoiceAccounting,
  getAutoPostingLogs,
  retryAutoPosting,
  retryFailedAutoPostings,
  getPurchaseAccountingSummary,
  getPurchaseAccountingBills,
  getPurchaseAccountingPreview,
  postPurchaseBillToAccounting,
  reversePurchaseBillAccounting,
  getInventoryAccountingSummary,
  getInventoryAccountingMovements,
  getInventoryAccountingPreview,
  postInventoryMovementToAccounting,
  reverseInventoryMovementAccounting,
  postInventoryRevaluation,
  getManufacturingAccountingSummary,
  getManufacturingAccountingOrders,
  getManufacturingAccountingDetail,
  getManufacturingAccountingPreview,
  postManufacturingAccounting,
  reverseManufacturingAccounting,
  postManufacturingVariance,
  getManufacturingAccountingSettings,
  getItems,
  getWarehouses,
  getExpensesSummary,
  getExpenses,
  getExpenseDetail,
  createExpense,
  submitExpense,
  approveExpense,
  rejectExpense,
  cancelExpense,
  uploadExpenseReceipt,
  getExpenseAccountingPreview,
  postExpenseAccounting,
  reverseExpenseAccounting,
  getExpenseCategories,
  seedDefaultExpenseCategories,
  getEmployees,
  getVendors,
} from "@/lib/api";

type Tab = "overview" | "coa" | "types" | "years" | "periods" | "erp_context" | "journals" | "general_ledger" | "receivables" | "payables" | "sales" | "purchases" | "inventory" | "manufacturing" | "expenses" | "banking" | "payments" | "taxes" | "reports" | "database_architecture" | "api_architecture" | "ui_architecture" | "roles_permissions" | "quickbooks" | "approval_workflow" | "settings";

const CATEGORY_COLORS: Record<string, string> = {
  asset: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  liability: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  equity: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  revenue: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  expense: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
};


// Name of the fiscal year that follows one ending on `endDate` (YYYY-MM-DD),
// matching the backend's fiscal_year_name(): "FY 2027" or "FY 2027-2028".
const nextFiscalYearName = (endDate: string) => {
  const start = new Date(`${endDate}T00:00:00`);
  start.setDate(start.getDate() + 1);
  const y = start.getFullYear();
  return start.getMonth() === 0 && start.getDate() === 1 ? `FY ${y}` : `FY ${y}-${y + 1}`;
};

// Mirrors the event -> journal mapping in the backend's accounting/auto_posting.py.
const AUTO_POST_RULES = [
  { event: "goods_receipt", label: "Goods received (PO)", debit: "1210 Raw Materials Inventory", credit: "2050 Goods Received Not Invoiced" },
  { event: "vendor_bill", label: "Vendor bill (created on goods receipt)", debit: "2050 GRNI (1210 if not yet received)", credit: "2010 Accounts Payable" },
  { event: "production_completed", label: "Production completed", debit: "Via Manufacturing-to-Accounting: 1220 WIP, then 1230 Finished Goods", credit: "1210 Raw Materials (plus labour/overhead if enabled), then 1220 WIP" },
  { event: "sales_shipment", label: "Order shipped (SO)", debit: "5050 Cost of Goods Sold", credit: "1230 Finished Goods" },
  { event: "sales_invoice", label: "Sales invoice", debit: "1100 Accounts Receivable", credit: "4010 Finished Goods Sales" },
  { event: "customer_payment", label: "Customer payment", debit: "1010 Operating Bank Account", credit: "1100 Accounts Receivable" },
];

export interface AccountingModuleItem {
  id: Tab;
  label: string;
  category: string;
  description: string;
  icon: any;
}

export const ACCOUNTING_MODULES: AccountingModuleItem[] = [
  {
    id: "overview",
    label: "Dashboard",
    category: "Executive",
    description: "Financial KPIs, liquidity, working capital, profitability, and operational metrics.",
    icon: LayoutDashboard,
  },
  {
    id: "coa",
    label: "Chart of Accounts",
    category: "Master Data",
    description: "Hierarchical master ledger accounts, parent-child trees, and account numbering.",
    icon: FolderTree,
  },
  {
    id: "types",
    label: "Account Types",
    category: "Setup",
    description: "Standard account classifications, debit/credit normal balance, and report categories.",
    icon: Scale,
  },
  {
    id: "years",
    label: "Fiscal Years",
    category: "Governance",
    description: "Financial year definitions, calendar boundaries, closing validations, and audit locks.",
    icon: Calendar,
  },
  {
    id: "periods",
    label: "Accounting Periods",
    category: "Closing",
    description: "Monthly subledger accounting periods, open/locked status, and closing checklists.",
    icon: Lock,
  },
  {
    id: "journals",
    label: "Journal Entries",
    category: "Vouchers",
    description: "Double-entry manual vouchers, balance verification, attachments, and audit approvals.",
    icon: ReceiptText,
  },
  {
    id: "general_ledger",
    label: "General Ledger",
    category: "Audit Trail",
    description: "Detailed chronological account transactions, running balances, and audit inspection.",
    icon: BookText,
  },
  {
    id: "receivables",
    label: "Accounts Receivable",
    category: "Sales & AR",
    description: "Customer subledger, outstanding sales invoices, 30/60/90+ aging, and collections.",
    icon: BadgeDollarSign,
  },
  {
    id: "payables",
    label: "Accounts Payable",
    category: "Purchases & AP",
    description: "Vendor liabilities, purchase bills, payment due dates, and settlement registers.",
    icon: CreditCard,
  },
  {
    id: "sales",
    label: "Sales-to-Accounting",
    category: "Integration",
    description: "Commercial sales orders, revenue recognition, tax posting, and GL automation.",
    icon: TrendingUp,
  },
  {
    id: "purchases",
    label: "Purchase-to-Accounting",
    category: "Integration",
    description: "Procurement purchase orders, inventory capitalization, and vendor bill posting.",
    icon: ShoppingCart,
  },
  {
    id: "inventory",
    label: "Inventory-to-Accounting",
    category: "Valuation",
    description: "Perpetual stock valuation, goods receipts, shrinkage adjustments, and revaluation.",
    icon: Boxes,
  },
  {
    id: "manufacturing",
    label: "Manufacturing-to-Accounting",
    category: "Costing",
    description: "Work-in-process (WIP), finished goods cost absorption, and scrap write-offs.",
    icon: Factory,
  },
  {
    id: "expenses",
    label: "Expenses Subledger",
    category: "Operations",
    description: "Operating expense claims, petty cash disbursements, and cost center allocations.",
    icon: Receipt,
  },
  {
    id: "banking",
    label: "Cash & Bank",
    category: "Treasury",
    description: "Commercial bank accounts, cash accounts, liquidity management, and reconciliation.",
    icon: Landmark,
  },
  {
    id: "payments",
    label: "Payments & Allocations",
    category: "Settlement",
    description: "Multi-invoice payment settlement, customer receipts, and vendor disbursements.",
    icon: CheckCheck,
  },
  {
    id: "taxes",
    label: "Tax Layer",
    category: "Compliance",
    description: "GST/VAT tax codes, tax rate schedules, input/output lines, and tax liability tracking.",
    icon: Percent,
  },
  {
    id: "reports",
    label: "Financial Reports",
    category: "Reporting",
    description: "Trial Balance, Balance Sheet, Profit & Loss (Income Statement), and Aging reports.",
    icon: FileSpreadsheet,
  },
  {
    id: "roles_permissions",
    label: "Roles & Permissions",
    category: "Security",
    description: "Role-based access control (RBAC), segregation of duties, and accounting privileges.",
    icon: ShieldCheck,
  },
  {
    id: "quickbooks",
    label: "QuickBooks",
    category: "Integration",
    description: "Main books: connection, send everything, sync status, account mapping, failed records and import.",
    icon: Cloud,
  },
  {
    id: "approval_workflow",
    label: "Approval Workflow",
    category: "Governance",
    description: "Multi-tier approval thresholds, segregation of duties (4-eyes principle), and emergency overrides.",
    icon: CheckCircle2,
  },
  {
    id: "settings",
    label: "Accounting Settings",
    category: "Configuration",
    description: "Default control accounts, base currency, auto-posting policies, and rounding rules.",
    icon: Sliders,
  },
];

export default function Accounting() {
  const { user } = useAuth();
  const [activeTab, setActiveTabState] = useState<Tab | null>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("quickbooks")) return "quickbooks";
      // ?section= (hub) and the older ?tab= links (e.g. Settings > QuickBooks) both open a module.
      const sec = (params.get("section") || params.get("tab")) as Tab | null;
      if (sec && ACCOUNTING_MODULES.some((m) => m.id === sec)) {
        return sec;
      }
    }
    return null;
  });

  const handleNavigateToSection = (tab: Tab) => {
    setActiveTabState(tab);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.set("section", tab);
      window.history.pushState({}, "", `${window.location.pathname}?${params.toString()}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBackToNormal = () => {
    setActiveTabState(null);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.delete("section");
      const query = params.toString() ? `?${params.toString()}` : "";
      window.history.pushState({}, "", `${window.location.pathname}${query}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const setActiveTab = (tab: Tab | null) => {
    if (tab) {
      handleNavigateToSection(tab);
    } else {
      handleBackToNormal();
    }
  };

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const sec = params.get("section") as Tab | null;
      if (sec && ACCOUNTING_MODULES.some((m) => m.id === sec)) {
        setActiveTabState(sec);
      } else {
        setActiveTabState(null);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);


  // Returning from the QuickBooks connection flow (Connect in the QuickBooks tab).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("quickbooks");
    if (result === "connected") {
      toast.success("QuickBooks connected");
      const timer = setTimeout(() => { window.location.href = "/quickbooks-onboarding"; }, 500);
      return () => clearTimeout(timer);
    }
    if (result === "error") toast.error("QuickBooks connection failed");
  }, []);
  const [loading, setLoading] = useState(true);

  // Summary State
  const [summary, setSummary] = useState<any>(null);
  const [erpContext, setErpContext] = useState<any>(null);

  // COA State
  const [accounts, setAccounts] = useState<any[]>([]);
  const [accountTree, setAccountTree] = useState<any[]>([]);
  const [accountTypes, setAccountTypes] = useState<any[]>([]);
  const [coaViewMode, setCoaViewMode] = useState<"tree" | "table">("tree");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<any>(null);

  // Form State for Account Modal
  const [accountForm, setAccountForm] = useState({
    code: "",
    name: "",
    account_type: "",
    parent: "",
    description: "",
    currency: "USD",
    is_active: true,
  });

  // Fiscal Years & Periods State
  const [fiscalYears, setFiscalYears] = useState<any[]>([]);
  const [selectedFyId, setSelectedFyId] = useState<string>("");
  const [periods, setPeriods] = useState<any[]>([]);
  const [isFyModalOpen, setIsFyModalOpen] = useState(false);
  const [fyForm, setFyForm] = useState({
    name: "",
    start_date: "",
    end_date: "",
  });

  // Settings State
  const [settings, setSettings] = useState<any>(null);
  const [settingsForm, setSettingsForm] = useState({
    default_currency: "USD",
    current_fiscal_year: "",
    retained_earnings_account: "",
    opening_balance_equity_account: "",
    lock_date: "",
  });

  // GL Auto-Posting State
  const [autoPostLogs, setAutoPostLogs] = useState<any[]>([]);
  const [autoPostBusy, setAutoPostBusy] = useState(false);

  // Blueprint #8: Double-Entry Journal Entries State
  const [journalEntries, setJournalEntries] = useState<any[]>([]);
  const [journalFilter, setJournalFilter] = useState<string>("all");
  const [journalSearch, setJournalSearch] = useState<string>("");
  const [expandedEntryId, setExpandedEntryId] = useState<number | null>(null);
  const [isJournalModalOpen, setIsJournalModalOpen] = useState(false);
  const [isPostingAction, setIsPostingAction] = useState(false);
  const [reversingEntry, setReversingEntry] = useState<any | null>(null);
  const [reversalReason, setReversalReason] = useState<string>("");
  const [isReversalModalOpen, setIsReversalModalOpen] = useState(false);

  const [journalForm, setJournalForm] = useState({
    transaction_date: new Date().toISOString().split("T")[0],
    reference: "",
    description: "",
    accounting_period: "",
    lines: [
      { account: "", debit: "", credit: "", description: "" },
      { account: "", debit: "", credit: "", description: "" },
    ],
  });

  // Blueprint #9: General Ledger State
  const [glSummary, setGlSummary] = useState<any>(null);
  const [selectedGlAccountId, setSelectedGlAccountId] = useState<number | null>(null);
  const [selectedGlAccountLedger, setSelectedGlAccountLedger] = useState<any>(null);
  const [glLoading, setGlLoading] = useState(false);
  const [glAccountSearch, setGlAccountSearch] = useState("");
  const [glCategoryFilter, setGlCategoryFilter] = useState("all");
  const [glFilters, setGlFilters] = useState({
    start_date: "",
    end_date: "",
    fiscal_year: "",
    accounting_period: "",
    status: "all",
  });

  // True while the page refreshes itself in the background (realtime mode):
  // loaders then skip their spinners so the screen doesn't flash.
  const bgRefreshRef = useRef(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const fetchData = async () => {
    if (!bgRefreshRef.current) setLoading(true);
    try {
      const [sumRes, typesRes, acctsRes, treeRes, fyRes, setRes, erpRes, jeRes] = await Promise.all([
        getAccountingSummary().catch(() => ({ data: null })),
        getAccountTypes().catch(() => ({ data: [] })),
        getAccounts().catch(() => ({ data: [] })),
        getAccountTree().catch(() => ({ data: [] })),
        getFiscalYears().catch(() => ({ data: [] })),
        getAccountingSettings().catch(() => ({ data: null })),
        getERPContext().catch(() => ({ data: null })),
        getJournalEntries().catch(() => ({ data: [] })),
      ]);

      setSummary(sumRes.data);
      setAccountTypes(typesRes.data || []);
      setAccounts(acctsRes.data || []);
      setAccountTree(treeRes.data || []);
      setFiscalYears(fyRes.data || []);
      setSettings(setRes.data);
      setErpContext(erpRes.data);
      setJournalEntries(jeRes.data || []);

      if (setRes.data) {
        setSettingsForm({
          default_currency: setRes.data.default_currency || "USD",
          current_fiscal_year: setRes.data.current_fiscal_year ? String(setRes.data.current_fiscal_year) : "",
          retained_earnings_account: setRes.data.retained_earnings_account ? String(setRes.data.retained_earnings_account) : "",
          opening_balance_equity_account: setRes.data.opening_balance_equity_account ? String(setRes.data.opening_balance_equity_account) : "",
          lock_date: setRes.data.lock_date || "",
        });
      }

      if (fyRes.data && fyRes.data.length > 0 && !selectedFyId) {
        setSelectedFyId(String(fyRes.data[0].id));
      }
    } catch (err: any) {
      if (!bgRefreshRef.current) toast.error("Failed to load accounting data", { description: err.message });
    } finally {
      if (!bgRefreshRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Fetch periods when selected FY changes
  useEffect(() => {
    if (selectedFyId) {
      getAccountingPeriods({ fiscal_year: Number(selectedFyId) })
        .then((res) => setPeriods(res.data || []))
        .catch((err) => toast.error("Failed to fetch periods: " + err.message));
    }
  }, [selectedFyId]);

  // Account Handlers
  const handleOpenAccountModal = (acc?: any) => {
    if (acc) {
      setEditingAccount(acc);
      setAccountForm({
        code: acc.code,
        name: acc.name,
        account_type: String(acc.account_type),
        parent: acc.parent ? String(acc.parent) : "",
        description: acc.description || "",
        currency: acc.currency || "USD",
        is_active: acc.is_active,
      });
    } else {
      setEditingAccount(null);
      setAccountForm({
        code: "",
        name: "",
        account_type: accountTypes.length > 0 ? String(accountTypes[0].id) : "",
        parent: "",
        description: "",
        currency: "USD",
        is_active: true,
      });
    }
    setIsAccountModalOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountForm.code || !accountForm.name || !accountForm.account_type) {
      toast.error("Please fill in Code, Name, and Account Type.");
      return;
    }

    const payload: any = {
      code: accountForm.code.trim(),
      name: accountForm.name.trim(),
      account_type: Number(accountForm.account_type),
      parent: accountForm.parent ? Number(accountForm.parent) : null,
      description: accountForm.description.trim(),
      currency: accountForm.currency,
      is_active: accountForm.is_active,
    };

    try {
      if (editingAccount) {
        await updateAccount(editingAccount.id, payload);
        toast.success(`Account ${payload.code} updated successfully`);
      } else {
        await createAccount(payload);
        toast.success(`Account ${payload.code} created successfully`);
      }
      setIsAccountModalOpen(false);
      fetchData();
    } catch (err: any) {
      const msg = err.response?.data?.parent || err.response?.data?.code || err.message || "Failed to save account";
      toast.error("Error saving account", { description: String(msg) });
    }
  };

  const handleDeleteAccount = async (id: number, code: string) => {
    if (!confirm(`Are you sure you want to delete account ${code}?`)) return;
    try {
      await deleteAccount(id);
      toast.success(`Account ${code} deleted`);
      fetchData();
    } catch (err: any) {
      toast.error("Failed to delete account", { description: err.response?.data?.detail || err.message });
    }
  };

  const handleSeedStandardCOA = async () => {
    try {
      const res = await seedStandardCOA();
      toast.success(res.data.message || "Standard manufacturing accounts seeded!");
      fetchData();
    } catch (err: any) {
      toast.error("Failed to seed chart of accounts: " + (err.response?.data?.error || err.message));
    }
  };

  // Fiscal Year Handlers
  const handleSaveFiscalYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fyForm.name || !fyForm.start_date || !fyForm.end_date) {
      toast.error("Please provide Year Name, Start Date, and End Date.");
      return;
    }
    try {
      const res = await createFiscalYear(fyForm);
      toast.success(`Fiscal Year ${fyForm.name} created!`);
      setIsFyModalOpen(false);
      setFyForm({ name: "", start_date: "", end_date: "" });
      fetchData();
      if (res.data?.id) setSelectedFyId(String(res.data.id));
    } catch (err: any) {
      const data = err.response?.data;
      const msg = data?.error || data?.end_date || data?.non_field_errors || err.message;
      toast.error("Error creating fiscal year", { description: String(msg) });
    }
  };

  const handleGeneratePeriods = async (id: number) => {
    try {
      const res = await generateFiscalYearPeriods(id);
      toast.success(res.data.message);
      getAccountingPeriods({ fiscal_year: id }).then((r) => setPeriods(r.data || []));
      fetchData();
    } catch (err: any) {
      toast.error("Failed to generate periods: " + err.message);
    }
  };

  const handleToggleCloseYear = async (id: number, isClosed: boolean) => {
    const fy = fiscalYears.find((y) => y.id === id);
    if (
      !isClosed &&
      !window.confirm(
        `End ${fy?.name || "this fiscal year"}? All of its months must already be closed (Period Closing). ` +
          "A year-end closing entry moves the year's profit to Retained Earnings, and you can then start the next fiscal year."
      )
    ) {
      return;
    }
    try {
      if (isClosed) {
        const reason = window.prompt(`Why are you reopening ${fy?.name || "this fiscal year"}? (at least 5 characters)`);
        if (reason === null) return;
        if (reason.trim().length < 5) {
          toast.error("A reason of at least 5 characters is required to reopen a fiscal year.");
          return;
        }
        await reopenFiscalYear(id, { reason: reason.trim() });
        toast.success("Fiscal year reopened.");
      } else {
        await closeFiscalYear(id);
        toast.success(`${fy?.name || "Fiscal year"} closed. You can now start the next fiscal year.`);
      }
      fetchData();
      if (selectedFyId === String(id)) {
        getAccountingPeriods({ fiscal_year: id }).then((r) => setPeriods(r.data || []));
      }
    } catch (err: any) {
      toast.error("Action failed", { description: err.response?.data?.error || err.message });
    }
  };

  const handleStartNextYear = async () => {
    try {
      const res = await startNextFiscalYear();
      toast.success(`${res.data.name} started with ${res.data.periods_count} monthly periods.`);
      setSelectedFyId(String(res.data.id));
      fetchData();
    } catch (err: any) {
      toast.error("Could not start the next fiscal year", { description: err.response?.data?.error || err.message });
    }
  };

  const openFiscalYear = fiscalYears.find((fy) => !fy.is_closed);
  const latestFiscalYear = [...fiscalYears].sort((a, b) => (a.end_date < b.end_date ? 1 : -1))[0];

  // Period Actions
  const handlePeriodAction = async (id: number, action: "lock" | "unlock" | "close") => {
    try {
      if (action === "lock") await lockAccountingPeriod(id);
      if (action === "unlock") await unlockAccountingPeriod(id);
      if (action === "close") await closeAccountingPeriod(id);
      toast.success(`Period status updated to ${action}ed`);
      if (selectedFyId) {
        getAccountingPeriods({ fiscal_year: Number(selectedFyId) }).then((r) => setPeriods(r.data || []));
      }
    } catch (err: any) {
      toast.error("Period update failed: " + err.message);
    }
  };

  // Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        default_currency: settingsForm.default_currency,
        current_fiscal_year: settingsForm.current_fiscal_year ? Number(settingsForm.current_fiscal_year) : null,
        retained_earnings_account: settingsForm.retained_earnings_account ? Number(settingsForm.retained_earnings_account) : null,
        opening_balance_equity_account: settingsForm.opening_balance_equity_account ? Number(settingsForm.opening_balance_equity_account) : null,
        lock_date: settingsForm.lock_date || null,
      };
      await updateAccountingSettings(payload);
      toast.success("Accounting settings saved successfully");
      fetchData();
    } catch (err: any) {
      toast.error("Failed to save settings: " + err.message);
    }
  };

  // GL Auto-Posting Handlers
  const fetchAutoPostLogs = async () => {
    try {
      const res = await getAutoPostingLogs();
      setAutoPostLogs(res.data || []);
    } catch (err: any) {
      toast.error("Failed to load auto-posting activity: " + err.message);
    }
  };

  const handleToggleAutoPost = async (enabled: boolean) => {
    setAutoPostBusy(true);
    try {
      const res = await updateAccountingSettings({ auto_post_enabled: enabled });
      setSettings(res.data);
      toast.success(enabled ? "Automatic GL posting turned on" : "Automatic GL posting turned off");
    } catch (err: any) {
      toast.error("Failed to update auto-posting: " + err.message);
    } finally {
      setAutoPostBusy(false);
    }
  };

  const handleToggleAutoBill = async (enabled: boolean) => {
    setAutoPostBusy(true);
    try {
      const res = await updateAccountingSettings({ auto_bill_on_receipt: enabled });
      setSettings(res.data);
      toast.success(enabled ? "Vendor bills will be created on goods receipt" : "Vendor bills will no longer be created automatically");
    } catch (err: any) {
      toast.error("Failed to update setting: " + err.message);
    } finally {
      setAutoPostBusy(false);
    }
  };

  const handleRetryAutoPost = async (id?: number) => {
    setAutoPostBusy(true);
    try {
      if (id) {
        const res = await retryAutoPosting(id);
        if (res.data.status === "posted") toast.success(res.data.message);
        else toast.error(res.data.message || "Posting failed again");
      } else {
        const res = await retryFailedAutoPostings();
        toast.success(`Retried: ${res.data.posted} posted, ${res.data.skipped} skipped, ${res.data.failed} still failing`);
      }
      fetchAutoPostLogs();
    } catch (err: any) {
      toast.error("Retry failed: " + (err.response?.data?.error || err.message));
    } finally {
      setAutoPostBusy(false);
    }
  };

  // Blueprint #8: Double-Entry Journal Handlers
  const leafAccounts = accounts
    .filter((a) => !a.is_header && a.is_active !== false)
    .sort((a, b) => a.code.localeCompare(b.code));

  const handleOpenJournalModal = () => {
    setJournalForm({
      transaction_date: new Date().toISOString().split("T")[0],
      reference: "",
      description: "",
      accounting_period: "",
      lines: [
        { account: leafAccounts.length > 0 ? String(leafAccounts[0].id) : "", debit: "", credit: "", description: "" },
        { account: leafAccounts.length > 1 ? String(leafAccounts[1].id) : "", debit: "", credit: "", description: "" },
      ],
    });
    setIsJournalModalOpen(true);
  };

  const handleAddJournalLine = () => {
    setJournalForm((prev) => ({
      ...prev,
      lines: [...prev.lines, { account: "", debit: "", credit: "", description: "" }],
    }));
  };

  const handleRemoveJournalLine = (index: number) => {
    if (journalForm.lines.length <= 2) {
      toast.error("A double-entry transaction requires at least two lines.");
      return;
    }
    setJournalForm((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index),
    }));
  };

  const handleJournalLineChange = (index: number, field: string, value: string) => {
    setJournalForm((prev) => {
      const updatedLines = [...prev.lines];
      const line = { ...updatedLines[index] };

      if (field === "debit") {
        line.debit = value;
        if (parseFloat(value) > 0) {
          line.credit = "";
        }
      } else if (field === "credit") {
        line.credit = value;
        if (parseFloat(value) > 0) {
          line.debit = "";
        }
      } else {
        (line as any)[field] = value;
      }

      updatedLines[index] = line;
      return { ...prev, lines: updatedLines };
    });
  };

  const calculateJournalTotals = () => {
    let debits = 0;
    let credits = 0;
    journalForm.lines.forEach((l) => {
      const d = parseFloat(l.debit) || 0;
      const c = parseFloat(l.credit) || 0;
      debits += d;
      credits += c;
    });
    const diff = Math.abs(debits - credits);
    const isBalanced = debits > 0 && credits > 0 && diff < 0.005;
    return { debits, credits, diff, isBalanced };
  };

  const handleSaveJournalEntry = async (postImmediately: boolean) => {
    const { debits, credits, isBalanced } = calculateJournalTotals();

    if (journalForm.lines.length < 2) {
      toast.error("A journal entry requires at least 2 lines.");
      return;
    }

    for (let i = 0; i < journalForm.lines.length; i++) {
      const l = journalForm.lines[i];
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

    if (postImmediately && !isBalanced) {
      toast.error("Double-Entry Equilibrium Error", {
        description: `Total debits ($${debits.toFixed(2)}) must equal total credits ($${credits.toFixed(2)}) before posting.`,
      });
      return;
    }

    setIsPostingAction(true);
    try {
      const payload: any = {
        transaction_date: journalForm.transaction_date,
        reference: journalForm.reference,
        description: journalForm.description,
        lines: journalForm.lines.map((l, idx) => ({
          account: Number(l.account),
          debit: l.debit ? parseFloat(l.debit).toFixed(2) : "0.00",
          credit: l.credit ? parseFloat(l.credit).toFixed(2) : "0.00",
          description: l.description,
          line_number: idx + 1,
        })),
      };

      if (journalForm.accounting_period) {
        payload.accounting_period = Number(journalForm.accounting_period);
      }

      const res = await createJournalEntry(payload);
      const createdEntry = res.data;

      if (postImmediately) {
        await postJournalEntry(createdEntry.id);
        toast.success(`Journal entry ${createdEntry.entry_number} posted successfully!`);
      } else {
        toast.success(`Draft journal entry ${createdEntry.entry_number} saved.`);
      }

      setIsJournalModalOpen(false);
      const jeRes = await getJournalEntries();
      setJournalEntries(jeRes.data || []);
      const sumRes = await getAccountingSummary();
      setSummary(sumRes.data);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.non_field_errors?.[0] ||
        (err.response?.data && typeof err.response.data === "object"
          ? Object.entries(err.response.data)
              .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
              .join("; ")
          : err.message);
      toast.error("Failed to save journal entry", { description: errorMsg });
    } finally {
      setIsPostingAction(false);
    }
  };

  const handlePostEntry = async (id: number) => {
    setIsPostingAction(true);
    try {
      await postJournalEntry(id);
      toast.success("Journal entry posted successfully to the ledger.");
      const jeRes = await getJournalEntries();
      setJournalEntries(jeRes.data || []);
      const sumRes = await getAccountingSummary();
      setSummary(sumRes.data);
    } catch (err: any) {
      toast.error("Failed to post entry", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setIsPostingAction(false);
    }
  };

  const handleOpenReverseModal = (entry: any) => {
    setReversingEntry(entry);
    setReversalReason(`Reversal of ${entry.entry_number}`);
    setIsReversalModalOpen(true);
  };

  const handleConfirmReversal = async () => {
    if (!reversingEntry) return;
    setIsPostingAction(true);
    try {
      const res = await reverseJournalEntry(reversingEntry.id, {
        reason: reversalReason,
        transaction_date: reversingEntry.transaction_date,
      });
      toast.success(`Reversal entry ${(res.data as any)?.reversal_entry?.entry_number || ""} generated and posted.`);
      setIsReversalModalOpen(false);
      setReversingEntry(null);
      const jeRes = await getJournalEntries();
      setJournalEntries(jeRes.data || []);
    } catch (err: any) {
      toast.error("Failed to reverse entry", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setIsPostingAction(false);
    }
  };

  const handleDeleteEntry = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this draft journal entry?")) return;
    try {
      await deleteJournalEntry(id);
      toast.success("Draft entry deleted.");
      const jeRes = await getJournalEntries();
      setJournalEntries(jeRes.data || []);
    } catch (err: any) {
      toast.error("Failed to delete entry", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  // Filtered journal entries
  const filteredJournalEntries = journalEntries.filter((je) => {
    const matchesFilter = journalFilter === "all" || je.status === journalFilter;
    const matchesSearch =
      journalSearch === "" ||
      je.entry_number.toLowerCase().includes(journalSearch.toLowerCase()) ||
      (je.reference && je.reference.toLowerCase().includes(journalSearch.toLowerCase())) ||
      (je.description && je.description.toLowerCase().includes(journalSearch.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  // Blueprint #9: General Ledger Fetchers & Effects
  const fetchGLSummary = async () => {
    if (!bgRefreshRef.current) setGlLoading(true);
    try {
      const params: any = {};
      if (glFilters.start_date) params.start_date = glFilters.start_date;
      if (glFilters.end_date) params.end_date = glFilters.end_date;
      if (glFilters.fiscal_year) params.fiscal_year = glFilters.fiscal_year;
      if (glFilters.accounting_period) params.accounting_period = glFilters.accounting_period;
      if (glCategoryFilter !== "all") params.category = glCategoryFilter;

      const res = await getGeneralLedgerSummary(params);
      setGlSummary(res.data);

      if (res.data?.accounts?.length > 0 && !selectedGlAccountId) {
        setSelectedGlAccountId(res.data.accounts[0].account_id);
      }
    } catch (err: any) {
      toast.error("Failed to load General Ledger summary", { description: err.message });
    } finally {
      setGlLoading(false);
    }
  };

  const fetchAccountLedger = async (accId: number) => {
    try {
      const params: any = {};
      if (glFilters.start_date) params.start_date = glFilters.start_date;
      if (glFilters.end_date) params.end_date = glFilters.end_date;
      if (glFilters.fiscal_year) params.fiscal_year = glFilters.fiscal_year;
      if (glFilters.accounting_period) params.accounting_period = glFilters.accounting_period;
      if (glFilters.status !== "all") params.status = glFilters.status;

      const res = await getAccountLedger(accId, params);
      setSelectedGlAccountLedger(res.data);
    } catch (err: any) {
      toast.error("Failed to load account ledger", { description: err.message });
    }
  };

  useEffect(() => {
    if (activeTab === "general_ledger") {
      fetchGLSummary();
    }
  }, [activeTab, glFilters.start_date, glFilters.end_date, glFilters.fiscal_year, glFilters.accounting_period, glCategoryFilter]);

  // Realtime: every 15 s (and when the window regains focus) refresh the core
  // accounting data and the open view, silently. The ref always points at the
  // latest closures so current filters are used.
  const refreshNowRef = useRef<() => Promise<unknown>>(async () => {});
  refreshNowRef.current = async () => {
    const tab: Promise<unknown>[] = [];
    if (activeTab === "general_ledger") {
      tab.push(fetchGLSummary());
      if (selectedGlAccountId) tab.push(fetchAccountLedger(selectedGlAccountId));
    }
    if (activeTab === "receivables") tab.push(fetchARData());
    if (activeTab === "payables") tab.push(fetchAPData());
    if (activeTab === "sales") tab.push(fetchSalesData());
    if (activeTab === "purchases") tab.push(fetchPurchasesData());
    if (activeTab === "inventory") tab.push(fetchInventoryData());
    if (activeTab === "manufacturing") tab.push(fetchManufacturingData());
    if (activeTab === "expenses") tab.push(fetchExpensesData());
    if (activeTab === "settings") tab.push(fetchAutoPostLogs());
    await Promise.all([fetchData(), ...tab]);
  };
  useEffect(() => {
    let busy = false;
    const tick = async () => {
      if (busy || document.hidden) return;
      busy = true;
      bgRefreshRef.current = true;
      try {
        await refreshNowRef.current();
        setLastSyncedAt(new Date());
      } catch { /* next tick retries */ } finally {
        bgRefreshRef.current = false;
        busy = false;
      }
    };
    const id = window.setInterval(tick, 15000);
    const onVisible = () => { if (!document.hidden) tick(); };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    if (activeTab === "general_ledger" && selectedGlAccountId) {
      fetchAccountLedger(selectedGlAccountId);
    }
  }, [activeTab, selectedGlAccountId, glFilters.start_date, glFilters.end_date, glFilters.fiscal_year, glFilters.accounting_period, glFilters.status]);

  // ==========================================
  // Blueprint #10 — Accounts Receivable State & Handlers
  // ==========================================
  const [arSummary, setArSummary] = useState<any>(null);
  const [arAging, setArAging] = useState<any>(null);
  const [arInvoices, setArInvoices] = useState<any[]>([]);
  const [arLoading, setArLoading] = useState(false);
  const [arSubTab, setArSubTab] = useState<"invoices" | "aging">("invoices");
  const [arStatusFilter, setArStatusFilter] = useState<string>("all");
  const [arSearchQuery, setArSearchQuery] = useState("");
  const [selectedStatement, setSelectedStatement] = useState<any>(null);
  const [isStatementOpen, setIsStatementOpen] = useState(false);
  const [statementLoading, setStatementLoading] = useState(false);

  // Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    customer_id: "",
    customer_name: "",
    invoice_id: "",
    invoice_number: "",
    amount: "",
    max_amount: 0,
    payment_date: new Date().toISOString().split("T")[0],
    method: "bank_transfer",
    reference: "",
    bank_account_id: "",
  });

  const [postingInvoiceId, setPostingInvoiceId] = useState<number | null>(null);

  const fetchARData = async () => {
    if (!bgRefreshRef.current) setArLoading(true);
    try {
      const [sumRes, agingRes, invRes] = await Promise.all([
        getARSummary(),
        getARAgingReport(),
        getARInvoices({
          status: arStatusFilter !== "all" ? arStatusFilter : undefined,
          search: arSearchQuery || undefined,
        }),
      ]);
      setArSummary(sumRes.data);
      setArAging(agingRes.data);
      setArInvoices(invRes.data);
    } catch (err: any) {
      toast.error("Failed to load Accounts Receivable data", { description: err.message });
    } finally {
      setArLoading(false);
    }
  };

  const handlePostInvoiceToAR = async (invoiceId: number) => {
    setPostingInvoiceId(invoiceId);
    try {
      const res = await postInvoiceToAR(invoiceId);
      toast.success(res.data.message || `Invoice INV-${invoiceId} posted to General Ledger!`, {
        description: `Journal Entry: ${res.data.journal_entry_number}`,
      });
      fetchARData();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Failed to post invoice to General Ledger", {
        description: typeof msg === "string" ? msg : JSON.stringify(msg),
      });
    } finally {
      setPostingInvoiceId(null);
    }
  };

  const handleOpenPaymentModal = (invoice?: any) => {
    if (invoice) {
      setPaymentForm({
        customer_id: String(invoice.customer_id),
        customer_name: invoice.customer_name,
        invoice_id: String(invoice.id),
        invoice_number: invoice.invoice_number,
        amount: parseFloat(invoice.balance_due || "0").toFixed(2),
        max_amount: parseFloat(invoice.balance_due || "0"),
        payment_date: new Date().toISOString().split("T")[0],
        method: "bank_transfer",
        reference: "",
        bank_account_id: "",
      });
    } else {
      setPaymentForm({
        customer_id: "",
        customer_name: "",
        invoice_id: "",
        invoice_number: "",
        amount: "",
        max_amount: 0,
        payment_date: new Date().toISOString().split("T")[0],
        method: "bank_transfer",
        reference: "",
        bank_account_id: "",
      });
    }
    setIsPaymentModalOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm.customer_id || !paymentForm.amount || parseFloat(paymentForm.amount) <= 0) {
      toast.error("Please specify customer and valid payment amount.");
      return;
    }
    setPaymentSubmitting(true);
    try {
      const payload: any = {
        customer_id: paymentForm.customer_id,
        amount: paymentForm.amount,
        payment_date: paymentForm.payment_date,
        method: paymentForm.method,
        reference: paymentForm.reference,
      };
      if (paymentForm.invoice_id) {
        payload.invoice_id = paymentForm.invoice_id;
        payload.allocations = [{ invoice_id: paymentForm.invoice_id, amount: paymentForm.amount }];
      }
      if (paymentForm.bank_account_id) {
        payload.bank_account_id = paymentForm.bank_account_id;
      }
      const res = await recordARPayment(payload);
      toast.success(res.data.message || "Payment recorded and allocated successfully!", {
        description: `Journal Entry: ${res.data.journal_entry_number}`,
      });
      setIsPaymentModalOpen(false);
      fetchARData();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Failed to record payment", {
        description: typeof msg === "string" ? msg : JSON.stringify(msg),
      });
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const handleOpenCustomerStatement = async (customerId: number) => {
    setStatementLoading(true);
    setIsStatementOpen(true);
    try {
      const res = await getCustomerARStatement(customerId);
      setSelectedStatement(res.data);
    } catch (err: any) {
      toast.error("Failed to load customer statement", { description: err.message });
      setIsStatementOpen(false);
    } finally {
      setStatementLoading(false);
    }
  };

  // ==========================================
  // Blueprint #11 — Accounts Payable State & Handlers
  // ==========================================
  const [apSummary, setApSummary] = useState<any>(null);
  const [apAging, setApAging] = useState<any>(null);
  const [apBills, setApBills] = useState<any[]>([]);
  const [apLoading, setApLoading] = useState(false);
  const [apSubTab, setApSubTab] = useState<"bills" | "aging">("bills");
  const [apStatusFilter, setApStatusFilter] = useState<string>("all");
  const [apSearchQuery, setApSearchQuery] = useState("");
  const [selectedVendorStatement, setSelectedVendorStatement] = useState<any>(null);
  const [isVendorStatementOpen, setIsVendorStatementOpen] = useState(false);
  const [vendorStatementLoading, setVendorStatementLoading] = useState(false);

  // AP Payment Modal State
  const [isApPaymentModalOpen, setIsApPaymentModalOpen] = useState(false);
  const [apPaymentSubmitting, setApPaymentSubmitting] = useState(false);
  const [apPaymentForm, setApPaymentForm] = useState({
    vendor_id: "",
    vendor_name: "",
    bill_id: "",
    bill_number: "",
    amount: "",
    max_amount: 0,
    payment_date: new Date().toISOString().split("T")[0],
    method: "bank_transfer",
    reference: "",
    bank_account_id: "",
  });

  const [postingBillId, setPostingBillId] = useState<number | null>(null);

  const fetchAPData = async () => {
    if (!bgRefreshRef.current) setApLoading(true);
    try {
      const [sumRes, agingRes, billsRes] = await Promise.all([
        getAPSummary(),
        getAPAgingReport(),
        getAPBills({
          status: apStatusFilter !== "all" ? apStatusFilter : undefined,
          search: apSearchQuery || undefined,
        }),
      ]);
      setApSummary(sumRes.data);
      setApAging(agingRes.data);
      setApBills(billsRes.data);
    } catch (err: any) {
      toast.error("Failed to load Accounts Payable data", { description: err.message });
    } finally {
      setApLoading(false);
    }
  };

  const handlePostBillToAP = async (billId: number) => {
    setPostingBillId(billId);
    try {
      const res = await postBillToAP({ bill_id: billId });
      toast.success(res.data.message || `Bill #${billId} posted to General Ledger!`, {
        description: `Journal Entry: ${res.data.journal_entry_number}`,
      });
      fetchAPData();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Failed to post bill to General Ledger", {
        description: typeof msg === "string" ? msg : JSON.stringify(msg),
      });
    } finally {
      setPostingBillId(null);
    }
  };

  const handleOpenApPaymentModal = (bill?: any) => {
    if (bill) {
      setApPaymentForm({
        vendor_id: String(bill.vendor_id),
        vendor_name: bill.vendor_name,
        bill_id: String(bill.id),
        bill_number: bill.bill_number,
        amount: parseFloat(bill.balance_due || "0").toFixed(2),
        max_amount: parseFloat(bill.balance_due || "0"),
        payment_date: new Date().toISOString().split("T")[0],
        method: "bank_transfer",
        reference: "",
        bank_account_id: "",
      });
    } else {
      setApPaymentForm({
        vendor_id: "",
        vendor_name: "",
        bill_id: "",
        bill_number: "",
        amount: "",
        max_amount: 0,
        payment_date: new Date().toISOString().split("T")[0],
        method: "bank_transfer",
        reference: "",
        bank_account_id: "",
      });
    }
    setIsApPaymentModalOpen(true);
  };

  const handleRecordApPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apPaymentForm.vendor_id || !apPaymentForm.amount || parseFloat(apPaymentForm.amount) <= 0) {
      toast.error("Please specify vendor and valid payment amount.");
      return;
    }
    setApPaymentSubmitting(true);
    try {
      const payload: any = {
        vendor_id: parseInt(apPaymentForm.vendor_id),
        amount: apPaymentForm.amount,
        payment_date: apPaymentForm.payment_date,
        method: apPaymentForm.method,
        reference: apPaymentForm.reference || undefined,
        bank_account_id: apPaymentForm.bank_account_id ? parseInt(apPaymentForm.bank_account_id) : undefined,
      };
      if (apPaymentForm.bill_id) {
        payload.bill_id = parseInt(apPaymentForm.bill_id);
      }
      const res = await recordAPPayment(payload);
      toast.success("Vendor payment posted successfully!", {
        description: `Journal Entry: ${res.data.journal_entry_number}`,
      });
      setIsApPaymentModalOpen(false);
      fetchAPData();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message;
      toast.error("Failed to record vendor payment", {
        description: typeof msg === "string" ? msg : JSON.stringify(msg),
      });
    } finally {
      setApPaymentSubmitting(false);
    }
  };

  const handleOpenVendorStatement = async (vendorId: number) => {
    setVendorStatementLoading(true);
    setIsVendorStatementOpen(true);
    try {
      const res = await getVendorAPStatement(vendorId);
      setSelectedVendorStatement(res.data);
    } catch (err: any) {
      toast.error("Failed to fetch vendor statement", { description: err.message });
      setIsVendorStatementOpen(false);
    } finally {
      setVendorStatementLoading(false);
    }
  };

  // ==========================================
  // Blueprint #12 — Sales-to-Accounting State & Handlers
  // ==========================================
  const [salesSummary, setSalesSummary] = useState<any>(null);
  const [salesInvoices, setSalesInvoices] = useState<any[]>([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesSearchQuery, setSalesSearchQuery] = useState("");
  const [salesStatusFilter, setSalesStatusFilter] = useState("all");
  const [salesPostedFilter, setSalesPostedFilter] = useState("all");
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [selectedInvoiceForPost, setSelectedInvoiceForPost] = useState<any>(null);
  const [postForm, setPostForm] = useState({
    tax_amount: "0.00",
    revenue_account_id: "",
  });
  const [isSalesReverseModalOpen, setIsSalesReverseModalOpen] = useState(false);
  const [selectedInvoiceForReverse, setSelectedInvoiceForReverse] = useState<any>(null);
  const [salesReverseReason, setSalesReverseReason] = useState("");
  const [salesPostingLoading, setSalesPostingLoading] = useState(false);

  const fetchSalesData = async () => {
    if (!bgRefreshRef.current) setSalesLoading(true);
    try {
      const [sumRes, invRes] = await Promise.all([
        getSalesAccountingSummary(),
        getSalesAccountingInvoices({
          search: salesSearchQuery || undefined,
          status: salesStatusFilter !== "all" ? salesStatusFilter : undefined,
          posted: salesPostedFilter !== "all" ? salesPostedFilter : undefined,
        }),
      ]);
      setSalesSummary(sumRes.data);
      setSalesInvoices(invRes.data);
    } catch (err: any) {
      console.error("Failed to load sales accounting data:", err);
      toast.error("Failed to load sales accounting data", { description: err.response?.data?.error || err.message });
    } finally {
      setSalesLoading(false);
    }
  };

  const handleOpenPreview = async (inv: any) => {
    setSelectedInvoiceForPost(inv);
    setPostForm({
      tax_amount: "0.00",
      revenue_account_id: "",
    });
    setPreviewLoading(true);
    setIsPreviewModalOpen(true);
    try {
      const res = await getSalesAccountingPreview(inv.id, { tax_amount: "0.00" });
      setPreviewData(res.data);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to generate accounting preview");
      setIsPreviewModalOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleUpdatePreview = async (taxAmt: string, revAccId: string) => {
    if (!selectedInvoiceForPost) return;
    try {
      const res = await getSalesAccountingPreview(selectedInvoiceForPost.id, {
        tax_amount: taxAmt || "0.00",
        revenue_account_id: revAccId || undefined,
      });
      setPreviewData(res.data);
    } catch (err: any) {
      console.error("Preview error:", err);
    }
  };

  const handleConfirmPost = async () => {
    if (!selectedInvoiceForPost) return;
    setSalesPostingLoading(true);
    try {
      const res = await postSalesInvoiceToAccounting(selectedInvoiceForPost.id, {
        tax_amount: postForm.tax_amount || "0.00",
        revenue_account_id: postForm.revenue_account_id || undefined,
      });
      toast.success(res.data?.message || "Sales invoice posted to General Ledger!");
      setIsPreviewModalOpen(false);
      setSelectedInvoiceForPost(null);
      fetchSalesData();
      fetchData(); // Refresh summary and journals
    } catch (err: any) {
      toast.error("Failed to post sales invoice to accounting", {
        description: err.response?.data?.error || err.message
      });
    } finally {
      setSalesPostingLoading(false);
    }
  };

  const handleOpenReverse = (inv: any) => {
    setSelectedInvoiceForReverse(inv);
    setSalesReverseReason("");
    setIsSalesReverseModalOpen(true);
  };

  const handleConfirmSalesReverse = async () => {
    if (!selectedInvoiceForReverse) return;
    setSalesPostingLoading(true);
    try {
      const res = await reverseSalesInvoiceAccounting(selectedInvoiceForReverse.id, {
        reason: salesReverseReason,
      });
      toast.success(res.data?.message || "Invoice reversed and cancelled successfully");
      setIsSalesReverseModalOpen(false);
      setSelectedInvoiceForReverse(null);
      setSalesReverseReason("");
      fetchSalesData();
      fetchData();
    } catch (err: any) {
      toast.error("Failed to reverse sales invoice", {
        description: err.response?.data?.error || err.message
      });
    } finally {
      setSalesPostingLoading(false);
    }
  };

  // ==========================================
  // Blueprint #13 — Purchase-to-Accounting State & Handlers
  // ==========================================
  const [purchasesSummary, setPurchasesSummary] = useState<any>(null);
  const [purchasesBills, setPurchasesBills] = useState<any[]>([]);
  const [purchasesLoading, setPurchasesLoading] = useState(false);
  const [purchasesSearchQuery, setPurchasesSearchQuery] = useState("");
  const [purchasesStatusFilter, setPurchasesStatusFilter] = useState("all");
  const [purchasesPostedFilter, setPurchasesPostedFilter] = useState("all");
  const [isPurchasePreviewModalOpen, setIsPurchasePreviewModalOpen] = useState(false);
  const [purchasePreviewData, setPurchasePreviewData] = useState<any>(null);
  const [purchasePreviewLoading, setPurchasePreviewLoading] = useState(false);
  const [selectedBillForPost, setSelectedBillForPost] = useState<any>(null);
  const [purchasePostForm, setPurchasePostForm] = useState({
    tax_amount: "0.00",
    expense_account_id: "",
  });
  const [isPurchaseReverseModalOpen, setIsPurchaseReverseModalOpen] = useState(false);
  const [selectedBillForReverse, setSelectedBillForReverse] = useState<any>(null);
  const [purchaseReverseReason, setPurchaseReverseReason] = useState("");
  const [purchasePostingLoading, setPurchasePostingLoading] = useState(false);

  const fetchPurchasesData = async () => {
    if (!bgRefreshRef.current) setPurchasesLoading(true);
    try {
      const [sumRes, billRes] = await Promise.all([
        getPurchaseAccountingSummary(),
        getPurchaseAccountingBills({
          search: purchasesSearchQuery || undefined,
          status: purchasesStatusFilter !== "all" ? purchasesStatusFilter : undefined,
          posted: purchasesPostedFilter !== "all" ? purchasesPostedFilter : undefined,
        }),
      ]);
      setPurchasesSummary(sumRes.data);
      setPurchasesBills(billRes.data);
    } catch (err: any) {
      console.error("Failed to load purchase accounting data:", err);
      toast.error("Failed to load purchase accounting data", { description: err.response?.data?.error || err.message });
    } finally {
      setPurchasesLoading(false);
    }
  };

  const handleOpenPurchasePreview = async (bill: any) => {
    setSelectedBillForPost(bill);
    setPurchasePostForm({
      tax_amount: "0.00",
      expense_account_id: "",
    });
    setPurchasePreviewLoading(true);
    setIsPurchasePreviewModalOpen(true);
    try {
      const res = await getPurchaseAccountingPreview(bill.id, { tax_amount: "0.00" });
      setPurchasePreviewData(res.data);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to generate accounting preview");
      setIsPurchasePreviewModalOpen(false);
    } finally {
      setPurchasePreviewLoading(false);
    }
  };

  const handleUpdatePurchasePreview = async (taxAmt: string, expAccId: string) => {
    if (!selectedBillForPost) return;
    try {
      const res = await getPurchaseAccountingPreview(selectedBillForPost.id, {
        tax_amount: taxAmt || "0.00",
        expense_account_id: expAccId || undefined,
      });
      setPurchasePreviewData(res.data);
    } catch (err: any) {
      console.error("Purchase preview error:", err);
    }
  };

  const handleConfirmPurchasePost = async () => {
    if (!selectedBillForPost) return;
    setPurchasePostingLoading(true);
    try {
      const res = await postPurchaseBillToAccounting(selectedBillForPost.id, {
        tax_amount: purchasePostForm.tax_amount || "0.00",
        expense_account_id: purchasePostForm.expense_account_id || undefined,
      });
      toast.success(res.data?.message || "Purchase bill posted to General Ledger & AP!");
      setIsPurchasePreviewModalOpen(false);
      setSelectedBillForPost(null);
      fetchPurchasesData();
      fetchData(); // Refresh summary & journals
    } catch (err: any) {
      toast.error("Failed to post purchase bill to accounting", {
        description: err.response?.data?.error || err.message
      });
    } finally {
      setPurchasePostingLoading(false);
    }
  };

  const handleOpenPurchaseReverse = (bill: any) => {
    setSelectedBillForReverse(bill);
    setPurchaseReverseReason("");
    setIsPurchaseReverseModalOpen(true);
  };

  const handleConfirmPurchaseReverse = async () => {
    if (!selectedBillForReverse) return;
    setPurchasePostingLoading(true);
    try {
      const res = await reversePurchaseBillAccounting(selectedBillForReverse.id, {
        reason: purchaseReverseReason,
      });
      toast.success(res.data?.message || "Purchase bill reversed successfully");
      setIsPurchaseReverseModalOpen(false);
      setSelectedBillForReverse(null);
      setPurchaseReverseReason("");
      fetchPurchasesData();
      fetchData();
    } catch (err: any) {
      toast.error("Failed to reverse purchase bill", {
        description: err.response?.data?.error || err.message
      });
    } finally {
      setPurchasePostingLoading(false);
    }
  };

  // ==========================================
  // SECTION #14 — INVENTORY-TO-ACCOUNTING STATE & HANDLERS
  // ==========================================
  const [inventorySummary, setInventorySummary] = useState<any>(null);
  const [inventoryMovements, setInventoryMovements] = useState<any[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventorySearchQuery, setInventorySearchQuery] = useState("");
  const [inventoryTypeFilter, setInventoryTypeFilter] = useState("all");
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState("all");
  const [isInventoryPreviewModalOpen, setIsInventoryPreviewModalOpen] = useState(false);
  const [inventoryPreviewData, setInventoryPreviewData] = useState<any>(null);
  const [inventoryPreviewLoading, setInventoryPreviewLoading] = useState(false);
  const [selectedMovementForPost, setSelectedMovementForPost] = useState<any>(null);
  const [inventoryPostForm, setInventoryPostForm] = useState({
    inventory_account_id: "",
    offset_account_id: "",
    unit_cost_override: "",
    transaction_date: "",
  });
  const [isInventoryReverseModalOpen, setIsInventoryReverseModalOpen] = useState(false);
  const [selectedMovementForReverse, setSelectedMovementForReverse] = useState<any>(null);
  const [inventoryReverseReason, setInventoryReverseReason] = useState("");
  const [inventoryPostingLoading, setInventoryPostingLoading] = useState(false);
  const [isRevaluationModalOpen, setIsRevaluationModalOpen] = useState(false);
  const [revaluationForm, setRevaluationForm] = useState({
    item_id: "",
    warehouse_id: "",
    new_unit_cost: "",
    reason: "",
  });
  const [revaluationLoading, setRevaluationLoading] = useState(false);
  const [itemList, setItemList] = useState<any[]>([]);
  const [warehouseList, setWarehouseList] = useState<any[]>([]);

  const fetchInventoryData = async () => {
    if (!bgRefreshRef.current) setInventoryLoading(true);
    try {
      const [sumRes, movRes, itemsRes, whRes] = await Promise.all([
        getInventoryAccountingSummary(),
        getInventoryAccountingMovements({
          search: inventorySearchQuery || undefined,
          movement_type: inventoryTypeFilter !== "all" ? inventoryTypeFilter : undefined,
          status: inventoryStatusFilter !== "all" ? inventoryStatusFilter : undefined,
        }),
        getItems().catch(() => ({ data: [] })),
        getWarehouses().catch(() => ({ data: [] })),
      ]);
      setInventorySummary(sumRes.data);
      setInventoryMovements(movRes.data);
      if (itemsRes?.data) setItemList(itemsRes.data);
      if (whRes?.data) setWarehouseList(whRes.data);
    } catch (err: any) {
      console.error("Failed to load inventory accounting data:", err);
      toast.error("Failed to load inventory accounting data", { description: err.response?.data?.error || err.message });
    } finally {
      setInventoryLoading(false);
    }
  };

  const handleOpenInventoryPreview = async (mov: any) => {
    setSelectedMovementForPost(mov);
    setInventoryPostForm({
      inventory_account_id: "",
      offset_account_id: "",
      unit_cost_override: mov.unit_cost ? String(mov.unit_cost) : "",
      transaction_date: "",
    });
    setInventoryPreviewLoading(true);
    setIsInventoryPreviewModalOpen(true);
    try {
      const res = await getInventoryAccountingPreview(mov.id);
      setInventoryPreviewData(res.data);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to generate inventory accounting preview");
      setIsInventoryPreviewModalOpen(false);
    } finally {
      setInventoryPreviewLoading(false);
    }
  };

  const handleUpdateInventoryPreview = async (invAccId: string, offAccId: string, unitCost: string) => {
    if (!selectedMovementForPost) return;
    try {
      const res = await getInventoryAccountingPreview(selectedMovementForPost.id, {
        inventory_account_id: invAccId || undefined,
        offset_account_id: offAccId || undefined,
        unit_cost_override: unitCost || undefined,
      });
      setInventoryPreviewData(res.data);
    } catch (err: any) {
      console.error("Inventory preview update error:", err);
    }
  };

  const handleConfirmInventoryPost = async () => {
    if (!selectedMovementForPost) return;
    setInventoryPostingLoading(true);
    try {
      const res = await postInventoryMovementToAccounting(selectedMovementForPost.id, {
        inventory_account_id: inventoryPostForm.inventory_account_id || undefined,
        offset_account_id: inventoryPostForm.offset_account_id || undefined,
        unit_cost_override: inventoryPostForm.unit_cost_override || undefined,
        transaction_date: inventoryPostForm.transaction_date || undefined,
      });
      toast.success(res.data?.message || "Inventory movement posted to General Ledger!");
      setIsInventoryPreviewModalOpen(false);
      setSelectedMovementForPost(null);
      fetchInventoryData();
      fetchData();
    } catch (err: any) {
      toast.error("Failed to post inventory movement to accounting", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setInventoryPostingLoading(false);
    }
  };

  const handleOpenInventoryReverse = (mov: any) => {
    setSelectedMovementForReverse(mov);
    setInventoryReverseReason("");
    setIsInventoryReverseModalOpen(true);
  };

  const handleConfirmInventoryReverse = async () => {
    if (!selectedMovementForReverse) return;
    setInventoryPostingLoading(true);
    try {
      const res = await reverseInventoryMovementAccounting(selectedMovementForReverse.id, {
        reason: inventoryReverseReason,
      });
      toast.success(res.data?.message || "Inventory movement accounting reversed successfully");
      setIsInventoryReverseModalOpen(false);
      setSelectedMovementForReverse(null);
      setInventoryReverseReason("");
      fetchInventoryData();
      fetchData();
    } catch (err: any) {
      toast.error("Failed to reverse inventory movement accounting", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setInventoryPostingLoading(false);
    }
  };

  const handleConfirmRevaluation = async () => {
    if (!revaluationForm.item_id || !revaluationForm.new_unit_cost) {
      toast.error("Item and New Unit Cost are required.");
      return;
    }
    setRevaluationLoading(true);
    try {
      const res = await postInventoryRevaluation({
        item_id: revaluationForm.item_id,
        warehouse_id: revaluationForm.warehouse_id || undefined,
        new_unit_cost: revaluationForm.new_unit_cost,
        reason: revaluationForm.reason,
      });
      toast.success(`Inventory revaluation posted! Delta: $${Number(res.data?.delta_amount || 0).toFixed(2)} (JE: ${res.data?.journal_entry_number})`);
      setIsRevaluationModalOpen(false);
      setRevaluationForm({ item_id: "", warehouse_id: "", new_unit_cost: "", reason: "" });
      fetchInventoryData();
      fetchData();
    } catch (err: any) {
      toast.error("Inventory revaluation failed", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setRevaluationLoading(false);
    }
  };

  // Blueprint #15: Manufacturing-to-Accounting Subledger State
  const [mfgSummary, setMfgSummary] = useState<any>(null);
  const [mfgOrders, setMfgOrders] = useState<any[]>([]);
  const [mfgLoading, setMfgLoading] = useState(false);
  const [mfgSearchQuery, setMfgSearchQuery] = useState("");
  const [mfgStatusFilter, setMfgStatusFilter] = useState("all");
  const [mfgAccountingStatusFilter, setMfgAccountingStatusFilter] = useState("all");

  const [selectedOrderForPreview, setSelectedOrderForPreview] = useState<any>(null);
  const [mfgPreviewData, setMfgPreviewData] = useState<any>(null);
  const [isMfgPreviewModalOpen, setIsMfgPreviewModalOpen] = useState(false);
  const [mfgPreviewLoading, setMfgPreviewLoading] = useState(false);
  const [mfgPostingLoading, setMfgPostingLoading] = useState(false);
  const [mfgPostForm, setMfgPostForm] = useState({
    completed_quantity_override: "",
    scrap_quantity: "",
    scrap_reason: "",
    labor_cost_override: "",
    overhead_cost_override: "",
    transaction_date: "",
    notes: "",
  });

  const [selectedOrderForReverse, setSelectedOrderForReverse] = useState<any>(null);
  const [isMfgReverseModalOpen, setIsMfgReverseModalOpen] = useState(false);
  const [mfgReverseReason, setMfgReverseReason] = useState("");

  const [selectedOrderForVariance, setSelectedOrderForVariance] = useState<any>(null);
  const [isMfgVarianceModalOpen, setIsMfgVarianceModalOpen] = useState(false);
  const [mfgVarianceAmount, setMfgVarianceAmount] = useState("");
  const [mfgVarianceReason, setMfgVarianceReason] = useState("");
  const [mfgVarianceLoading, setMfgVarianceLoading] = useState(false);

  const fetchManufacturingData = async () => {
    if (!bgRefreshRef.current) setMfgLoading(true);
    try {
      const [sumRes, ordersRes] = await Promise.all([
        getManufacturingAccountingSummary(),
        getManufacturingAccountingOrders({
          search: mfgSearchQuery || undefined,
          status: mfgStatusFilter !== "all" ? mfgStatusFilter : undefined,
          accounting_status: mfgAccountingStatusFilter !== "all" ? mfgAccountingStatusFilter : undefined,
        }),
      ]);
      setMfgSummary(sumRes.data);
      const ordersList = Array.isArray(ordersRes.data)
        ? ordersRes.data
        : (ordersRes.data?.results || []);
      setMfgOrders(ordersList);
    } catch (err: any) {
      console.error("Failed to load manufacturing accounting data:", err);
      toast.error("Failed to load manufacturing accounting data", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setMfgLoading(false);
    }
  };

  const handleOpenMfgPreview = async (order: any) => {
    setSelectedOrderForPreview(order);
    const formVals = {
      completed_quantity_override: order.completed_quantity ? String(order.completed_quantity) : "",
      scrap_quantity: "",
      scrap_reason: "",
      labor_cost_override: "",
      overhead_cost_override: "",
      transaction_date: "",
      notes: "",
    };
    setMfgPostForm(formVals);
    setMfgPreviewLoading(true);
    setIsMfgPreviewModalOpen(true);
    try {
      const res = await getManufacturingAccountingPreview(order.id);
      setMfgPreviewData(res.data);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to generate manufacturing accounting preview");
      setIsMfgPreviewModalOpen(false);
    } finally {
      setMfgPreviewLoading(false);
    }
  };

  const handleUpdateMfgPreview = async (newForm: typeof mfgPostForm) => {
    if (!selectedOrderForPreview) return;
    try {
      const res = await getManufacturingAccountingPreview(selectedOrderForPreview.id, {
        completed_quantity: newForm.completed_quantity_override || undefined,
        scrap_quantity: newForm.scrap_quantity || undefined,
        labor_cost: newForm.labor_cost_override || undefined,
        overhead_cost: newForm.overhead_cost_override || undefined,
      });
      setMfgPreviewData(res.data);
    } catch (err: any) {
      console.error("Manufacturing preview update error:", err);
    }
  };

  const handleConfirmMfgPost = async () => {
    if (!selectedOrderForPreview) return;
    setMfgPostingLoading(true);
    try {
      const res = await postManufacturingAccounting(selectedOrderForPreview.id, {
        completed_quantity: mfgPostForm.completed_quantity_override || undefined,
        scrap_quantity: mfgPostForm.scrap_quantity || undefined,
        labor_cost: mfgPostForm.labor_cost_override || undefined,
        overhead_cost: mfgPostForm.overhead_cost_override || undefined,
        accounting_date: mfgPostForm.transaction_date || undefined,
        notes: mfgPostForm.notes || undefined,
      });
      toast.success(res.data?.message || "Production accounting successfully posted to General Ledger!");
      setIsMfgPreviewModalOpen(false);
      setSelectedOrderForPreview(null);
      fetchManufacturingData();
      fetchData();
    } catch (err: any) {
      toast.error("Failed to post manufacturing accounting", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setMfgPostingLoading(false);
    }
  };

  const handleOpenMfgReverse = (order: any) => {
    setSelectedOrderForReverse(order);
    setMfgReverseReason("");
    setIsMfgReverseModalOpen(true);
  };

  const handleConfirmMfgReverse = async () => {
    if (!selectedOrderForReverse) return;
    setMfgPostingLoading(true);
    try {
      const res = await reverseManufacturingAccounting(selectedOrderForReverse.id, {
        reason: mfgReverseReason,
      });
      toast.success(res.data?.message || "Production order accounting reversed successfully");
      setIsMfgReverseModalOpen(false);
      setSelectedOrderForReverse(null);
      setMfgReverseReason("");
      fetchManufacturingData();
      fetchData();
    } catch (err: any) {
      toast.error("Failed to reverse manufacturing accounting", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setMfgPostingLoading(false);
    }
  };

  const handleOpenMfgVariance = (order: any) => {
    setSelectedOrderForVariance(order);
    setMfgVarianceAmount("");
    setMfgVarianceReason("");
    setIsMfgVarianceModalOpen(true);
  };

  const handleConfirmMfgVariance = async () => {
    if (!selectedOrderForVariance || !mfgVarianceAmount) {
      toast.error("Variance amount is required");
      return;
    }
    setMfgVarianceLoading(true);
    try {
      const res = await postManufacturingVariance(selectedOrderForVariance.id, {
        variance_amount: mfgVarianceAmount,
        reason: mfgVarianceReason || undefined,
      });
      toast.success(res.data?.message || "Manufacturing variance adjustment posted!");
      setIsMfgVarianceModalOpen(false);
      setSelectedOrderForVariance(null);
      setMfgVarianceAmount("");
      setMfgVarianceReason("");
      fetchManufacturingData();
      fetchData();
    } catch (err: any) {
      toast.error("Failed to post manufacturing variance", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setMfgVarianceLoading(false);
    }
  };

  // Blueprint #16: Expenses-to-Accounting Subledger State
  const [expensesSummary, setExpensesSummary] = useState<any>(null);
  const [expensesList, setExpensesList] = useState<any[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<any[]>([]);
  const [expenseEmployees, setExpenseEmployees] = useState<any[]>([]);
  const [expenseVendors, setExpenseVendors] = useState<any[]>([]);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [expensesSearchQuery, setExpensesSearchQuery] = useState("");
  const [expensesTypeFilter, setExpensesTypeFilter] = useState("all");
  const [expensesApprovalFilter, setExpensesApprovalFilter] = useState("all");
  const [expensesAccountingFilter, setExpensesAccountingFilter] = useState("all");
  const [expensesPaymentSourceFilter, setExpensesPaymentSourceFilter] = useState("all");

  // Create Modal State
  const [isCreateExpenseModalOpen, setIsCreateExpenseModalOpen] = useState(false);
  const [createExpenseLoading, setCreateExpenseLoading] = useState(false);
  const [newExpenseForm, setNewExpenseForm] = useState({
    expense_type: "employee",
    employee: "",
    vendor: "",
    vendor_name_raw: "",
    category: "",
    title: "",
    description: "",
    expense_date: new Date().toISOString().split("T")[0],
    amount_before_tax: "",
    tax_amount: "0",
    payment_source: "payable",
    notes: "",
  });

  // Detail Modal State
  const [isExpenseDetailModalOpen, setIsExpenseDetailModalOpen] = useState(false);
  const [selectedExpenseDetail, setSelectedExpenseDetail] = useState<any>(null);
  const [expenseDetailLoading, setExpenseDetailLoading] = useState(false);

  // Preview & Post Modal State
  const [selectedExpenseForPreview, setSelectedExpenseForPreview] = useState<any>(null);
  const [expensePreviewData, setExpensePreviewData] = useState<any>(null);
  const [isExpensePreviewModalOpen, setIsExpensePreviewModalOpen] = useState(false);
  const [expensePreviewLoading, setExpensePreviewLoading] = useState(false);
  const [expensePostingLoading, setExpensePostingLoading] = useState(false);
  const [expensePostDate, setExpensePostDate] = useState("");
  const [expensePostNotes, setExpensePostNotes] = useState("");

  // Reversal Modal State
  const [selectedExpenseForReverse, setSelectedExpenseForReverse] = useState<any>(null);
  const [isExpenseReverseModalOpen, setIsExpenseReverseModalOpen] = useState(false);
  const [expenseReverseReason, setExpenseReverseReason] = useState("");
  const [expenseReverseDate, setExpenseReverseDate] = useState("");
  const [expenseReverseLoading, setExpenseReverseLoading] = useState(false);

  // Receipt Upload Modal State
  const [isReceiptUploadModalOpen, setIsReceiptUploadModalOpen] = useState(false);
  const [selectedExpenseForReceipt, setSelectedExpenseForReceipt] = useState<any>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUploadLoading, setReceiptUploadLoading] = useState(false);

  const fetchExpensesData = async () => {
    if (!bgRefreshRef.current) setExpensesLoading(true);
    try {
      const [sumRes, expRes, catRes] = await Promise.all([
        getExpensesSummary(),
        getExpenses({
          search: expensesSearchQuery || undefined,
          expense_type: expensesTypeFilter !== "all" ? expensesTypeFilter : undefined,
          approval_status: expensesApprovalFilter !== "all" ? expensesApprovalFilter : undefined,
          accounting_status: expensesAccountingFilter !== "all" ? expensesAccountingFilter : undefined,
          payment_source: expensesPaymentSourceFilter !== "all" ? expensesPaymentSourceFilter : undefined,
        }),
        getExpenseCategories(),
      ]);
      setExpensesSummary(sumRes.data);
      setExpensesList(expRes.data);
      setExpenseCategories(catRes.data);
    } catch (err: any) {
      console.error("Failed to load expenses data:", err);
      toast.error("Failed to load expenses data", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setExpensesLoading(false);
    }
  };

  const loadExpenseDropdownData = async () => {
    try {
      const [empRes, venRes] = await Promise.all([
        getEmployees().catch(() => ({ data: [] })),
        getVendors().catch(() => ({ data: [] })),
      ]);
      setExpenseEmployees(empRes.data || []);
      setExpenseVendors(venRes.data || []);
    } catch (err) {
      console.error("Failed to load employees or vendors for expense form", err);
    }
  };

  const handleSeedDefaultCategories = async () => {
    try {
      const res = await seedDefaultExpenseCategories();
      toast.success(res.data?.message || "Default expense categories provisioned!");
      fetchExpensesData();
    } catch (err: any) {
      toast.error("Failed to seed default expense categories", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleOpenCreateExpense = () => {
    loadExpenseDropdownData();
    setNewExpenseForm({
      expense_type: "employee",
      employee: "",
      vendor: "",
      vendor_name_raw: "",
      category: expenseCategories.length > 0 ? String(expenseCategories[0].id) : "",
      title: "",
      description: "",
      expense_date: new Date().toISOString().split("T")[0],
      amount_before_tax: "",
      tax_amount: "0",
      payment_source: "payable",
      notes: "",
    });
    setIsCreateExpenseModalOpen(true);
  };

  const handleCreateExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpenseForm.title.trim()) {
      toast.error("Expense title is required");
      return;
    }
    if (!newExpenseForm.amount_before_tax || Number(newExpenseForm.amount_before_tax) <= 0) {
      toast.error("Amount before tax must be greater than zero");
      return;
    }
    setCreateExpenseLoading(true);
    try {
      const payload: any = {
        expense_type: newExpenseForm.expense_type,
        title: newExpenseForm.title,
        description: newExpenseForm.description,
        expense_date: newExpenseForm.expense_date,
        amount_before_tax: newExpenseForm.amount_before_tax,
        tax_amount: newExpenseForm.tax_amount || "0.00",
        payment_source: newExpenseForm.payment_source,
        notes: newExpenseForm.notes,
      };
      if (newExpenseForm.category) payload.category = Number(newExpenseForm.category);
      if (newExpenseForm.expense_type === "employee" && newExpenseForm.employee) {
        payload.employee = Number(newExpenseForm.employee);
      }
      if (newExpenseForm.expense_type === "vendor") {
        if (newExpenseForm.vendor) payload.vendor = Number(newExpenseForm.vendor);
        if (newExpenseForm.vendor_name_raw) payload.vendor_name_raw = newExpenseForm.vendor_name_raw;
      }

      await createExpense(payload);
      toast.success("Expense created successfully in draft status!");
      setIsCreateExpenseModalOpen(false);
      fetchExpensesData();
    } catch (err: any) {
      toast.error("Failed to create expense", {
        description: err.response?.data?.error ? JSON.stringify(err.response.data.error) : err.message,
      });
    } finally {
      setCreateExpenseLoading(false);
    }
  };

  const handleSubmitExpenseAction = async (id: number) => {
    try {
      await submitExpense(id);
      toast.success("Expense submitted for review!");
      fetchExpensesData();
    } catch (err: any) {
      toast.error("Failed to submit expense", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleApproveExpenseAction = async (id: number) => {
    try {
      await approveExpense(id);
      toast.success("Expense approved for payment/GL posting!");
      fetchExpensesData();
    } catch (err: any) {
      toast.error("Failed to approve expense", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleRejectExpenseAction = async (id: number) => {
    const reason = window.prompt("Enter rejection reason:");
    if (reason === null) return;
    try {
      await rejectExpense(id, { reason });
      toast.warning("Expense rejected");
      fetchExpensesData();
    } catch (err: any) {
      toast.error("Failed to reject expense", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleCancelExpenseAction = async (id: number) => {
    if (!window.confirm("Are you sure you want to cancel this expense?")) return;
    try {
      await cancelExpense(id);
      toast.info("Expense cancelled");
      fetchExpensesData();
    } catch (err: any) {
      toast.error("Failed to cancel expense", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleOpenExpensePreview = async (exp: any) => {
    setSelectedExpenseForPreview(exp);
    setExpensePostDate(exp.accounting_date || exp.expense_date || "");
    setExpensePostNotes("");
    setIsExpensePreviewModalOpen(true);
    setExpensePreviewLoading(true);
    try {
      const res = await getExpenseAccountingPreview(exp.id);
      setExpensePreviewData(res.data);
    } catch (err: any) {
      toast.error("Failed to generate expense preview", {
        description: err.response?.data?.error || err.message,
      });
      setIsExpensePreviewModalOpen(false);
    } finally {
      setExpensePreviewLoading(false);
    }
  };

  const handleConfirmPostExpense = async () => {
    if (!selectedExpenseForPreview) return;
    setExpensePostingLoading(true);
    try {
      const res = await postExpenseAccounting(selectedExpenseForPreview.id, {
        transaction_date: expensePostDate || undefined,
        notes: expensePostNotes || undefined,
      });
      toast.success(res.data?.message || "Expense successfully posted to General Ledger!");
      setIsExpensePreviewModalOpen(false);
      setSelectedExpenseForPreview(null);
      fetchExpensesData();
      fetchData();
    } catch (err: any) {
      toast.error("Failed to post expense accounting", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setExpensePostingLoading(false);
    }
  };

  const handleOpenExpenseReverse = (exp: any) => {
    setSelectedExpenseForReverse(exp);
    setExpenseReverseReason("");
    setExpenseReverseDate(new Date().toISOString().split("T")[0]);
    setIsExpenseReverseModalOpen(true);
  };

  const handleConfirmReverseExpense = async () => {
    if (!selectedExpenseForReverse) return;
    setExpenseReverseLoading(true);
    try {
      const res = await reverseExpenseAccounting(selectedExpenseForReverse.id, {
        reason: expenseReverseReason || undefined,
        reversal_date: expenseReverseDate || undefined,
      });
      toast.success(res.data?.message || "Expense accounting reversed successfully");
      setIsExpenseReverseModalOpen(false);
      setSelectedExpenseForReverse(null);
      fetchExpensesData();
      fetchData();
    } catch (err: any) {
      toast.error("Failed to reverse expense accounting", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setExpenseReverseLoading(false);
    }
  };

  const handleOpenExpenseDetail = async (id: number) => {
    setIsExpenseDetailModalOpen(true);
    setExpenseDetailLoading(true);
    try {
      const res = await getExpenseDetail(id);
      setSelectedExpenseDetail(res.data);
    } catch (err: any) {
      toast.error("Failed to load expense details", {
        description: err.response?.data?.error || err.message,
      });
      setIsExpenseDetailModalOpen(false);
    } finally {
      setExpenseDetailLoading(false);
    }
  };

  const handleOpenReceiptUpload = (exp: any) => {
    setSelectedExpenseForReceipt(exp);
    setReceiptFile(null);
    setIsReceiptUploadModalOpen(true);
  };

  const handleConfirmReceiptUpload = async () => {
    if (!selectedExpenseForReceipt || !receiptFile) {
      toast.error("Please select a receipt file to upload");
      return;
    }
    setReceiptUploadLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", receiptFile);
      await uploadExpenseReceipt(selectedExpenseForReceipt.id, formData);
      toast.success("Receipt attached successfully!");
      setIsReceiptUploadModalOpen(false);
      setSelectedExpenseForReceipt(null);
      setReceiptFile(null);
      fetchExpensesData();
    } catch (err: any) {
      toast.error("Failed to upload receipt", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setReceiptUploadLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "receivables") {
      fetchARData();
    }
    if (activeTab === "payables") {
      fetchAPData();
    }
    if (activeTab === "sales") {
      fetchSalesData();
    }
    if (activeTab === "settings") {
      fetchAutoPostLogs();
    }
    if (activeTab === "purchases") {
      fetchPurchasesData();
    }
    if (activeTab === "inventory") {
      fetchInventoryData();
    }
    if (activeTab === "manufacturing") {
      fetchManufacturingData();
    }
    if (activeTab === "expenses") {
      fetchExpensesData();
    }
  }, [
    activeTab,
    arStatusFilter,
    arSearchQuery,
    apStatusFilter,
    apSearchQuery,
    salesStatusFilter,
    salesPostedFilter,
    salesSearchQuery,
    purchasesStatusFilter,
    purchasesPostedFilter,
    purchasesSearchQuery,
    inventoryTypeFilter,
    inventoryStatusFilter,
    inventorySearchQuery,
    mfgStatusFilter,
    mfgAccountingStatusFilter,
    mfgSearchQuery,
    expensesTypeFilter,
    expensesApprovalFilter,
    expensesAccountingFilter,
    expensesPaymentSourceFilter,
    expensesSearchQuery,
  ]);


  // Filtered accounts for table view
  const filteredAccounts = accounts.filter((acc) => {
    const matchesSearch =
      acc.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (acc.description && acc.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory =
      selectedCategory === "all" || acc.account_type_category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Filtered account tree for tree view
  const filterAccountNode = (node: any, query: string, category: string): any | null => {
    const q = query.toLowerCase().trim();
    const matchesCategory =
      category === "all" || node.account_type_category === category;

    const nodeMatchesSearch =
      !q ||
      (node.code && node.code.toLowerCase().includes(q)) ||
      (node.name && node.name.toLowerCase().includes(q)) ||
      (node.description && node.description.toLowerCase().includes(q));

    let filteredChildren: any[] = [];
    if (node.children && node.children.length > 0) {
      filteredChildren = node.children
        .map((child: any) => filterAccountNode(child, query, category))
        .filter(Boolean);
    }

    if (filteredChildren.length > 0) {
      return {
        ...node,
        children: filteredChildren,
      };
    }

    if (nodeMatchesSearch && matchesCategory) {
      return {
        ...node,
        children: node.children || [],
      };
    }

    return null;
  };

  const filteredTree = useMemo(() => {
    if (!searchQuery.trim() && selectedCategory === "all") {
      return accountTree;
    }
    return accountTree
      .map((root) => filterAccountNode(root, searchQuery, selectedCategory))
      .filter(Boolean);
  }, [accountTree, searchQuery, selectedCategory]);

  const currentModule = activeTab ? ACCOUNTING_MODULES.find((m) => m.id === activeTab) : null;
  const CurrentModuleIcon = currentModule?.icon || BookOpen;

  return (
    <MainLayout title="Accounting" subtitle="General ledger, receivables, payables and automatic posting">
      <div className="space-y-6 p-6">
        <div className="flex justify-end">
          <Button asChild variant="outline"><Link to="/business?tab=billing">Cloud and SIM billing</Link></Button>
        </div>
        <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground" aria-live="polite">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span>Live · {lastSyncedAt ? `updated ${lastSyncedAt.toLocaleTimeString()}` : "refreshes every 15 s"}</span>
          <button type="button" className="underline-offset-2 hover:underline"
            onClick={async () => { bgRefreshRef.current = true; try { await refreshNowRef.current(); setLastSyncedAt(new Date()); } finally { bgRefreshRef.current = false; } }}>
            Refresh now
          </button>
        </div>
        {/* NORMAL STATE: Accounting Modules Hub (when no individual module is open) */}
        {activeTab === null && (
          <div className="space-y-6">
            {/* Hub Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">
                    Accounting & Financial Management
                  </h1>
                  <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5 text-xs font-semibold">
                    20 Modules
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Select an accounting module to enter its dedicated workspace.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchData}
                  disabled={loading}
                  className="gap-1.5"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
            </div>

            {/* Quick KPI Overview in Hub */}
            {summary && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="border border-border/60 p-4 shadow-2xs">
                  <span className="text-xs text-muted-foreground font-medium">Cash & Bank</span>
                  <div className="text-xl font-bold font-mono text-foreground mt-1">
                    ${(summary?.total_cash || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </Card>
                <Card className="border border-border/60 p-4 shadow-2xs">
                  <span className="text-xs text-muted-foreground font-medium">Receivables (AR)</span>
                  <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                    ${(summary?.total_receivables || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </Card>
                <Card className="border border-border/60 p-4 shadow-2xs">
                  <span className="text-xs text-muted-foreground font-medium">Payables (AP)</span>
                  <div className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">
                    ${(summary?.total_payables || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </Card>
                <Card className="border border-border/60 p-4 shadow-2xs">
                  <span className="text-xs text-muted-foreground font-medium">Inventory Value</span>
                  <div className="text-xl font-bold font-mono text-purple-600 dark:text-purple-400 mt-1">
                    ${(summary?.total_inventory_value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </Card>
              </div>
            )}

            {/* 20 Module Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {ACCOUNTING_MODULES.map((module) => {
                const Icon = module.icon;
                return (
                  <div
                    key={module.id}
                    onClick={() => handleNavigateToSection(module.id)}
                    className="group cursor-pointer rounded-xl border border-border/70 bg-card p-5 hover:border-primary/60 hover:shadow-md transition-all duration-200 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                          <Icon className="h-5 w-5" />
                        </div>
                        <Badge variant="secondary" className="text-[10px] font-medium">
                          {module.category}
                        </Badge>
                      </div>
                      <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                        {module.label}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
                        {module.description}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-xs text-primary font-medium">
                      <span>Open module</span>
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SEPARATE PAGE VIEW: Shown when an individual module is opened */}
        {activeTab !== null && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-5">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleBackToNormal}
                className="gap-2 text-xs font-medium text-foreground hover:bg-muted shadow-xs px-3 py-2 h-9 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <div className="h-6 w-px bg-border/80 hidden sm:block" />
              <div>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <CurrentModuleIcon className="h-4 w-4" />
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">
                    {currentModule?.label}
                  </h1>
                  <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5 text-xs font-semibold">
                    {currentModule?.category}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {currentModule?.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchData}
                disabled={loading}
                className="gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              {activeTab === "journals" && (
                <Button
                  size="sm"
                  onClick={() => handleOpenJournalModal()}
                  className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Journal Entry
                </Button>
              )}
              {activeTab === "receivables" && (
                <Button
                  size="sm"
                  onClick={() => handleOpenPaymentModal()}
                  className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Record Payment
                </Button>
              )}
              {activeTab === "payables" && (
                <Button
                  size="sm"
                  onClick={() => handleOpenApPaymentModal()}
                  className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Record Payment
                </Button>
              )}
              {activeTab === "coa" && (
                <Button
                  size="sm"
                  onClick={() => handleOpenAccountModal()}
                  className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Account
                </Button>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: EXECUTIVE DASHBOARD */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            <AccountingDashboardTab
              currency={settings?.default_currency || "USD"}
              onNavigateTab={(tab) => setActiveTab(tab as Tab)}
            />

            {/* Account Category Distribution */}
            <Card className="border border-border/60">
              <CardHeader>
                <CardTitle className="text-lg">Account Categories Overview</CardTitle>
                <CardDescription>
                  Distribution of active ledger accounts across the 5 fundamental accounting classes.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    { key: "asset", name: "Assets", prefix: "1000s", desc: "Resources owned", normal: "Debit" },
                    { key: "liability", name: "Liabilities", prefix: "2000s", desc: "Debts owed", normal: "Credit" },
                    { key: "equity", name: "Equity", prefix: "3000s", desc: "Owner interest", normal: "Credit" },
                    { key: "revenue", name: "Revenue", prefix: "4000s", desc: "Operating income", normal: "Credit" },
                    { key: "expense", name: "Expenses", prefix: "5000-6000s", desc: "COGS & SG&A", normal: "Debit" },
                  ].map((cat) => (
                    <div
                      key={cat.key}
                      onClick={() => {
                        setSelectedCategory(cat.key);
                        setActiveTab("coa");
                      }}
                      className="cursor-pointer border border-border/70 hover:border-primary/50 transition-all rounded-lg p-4 bg-card hover:bg-muted/40 shadow-xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {cat.name}
                          </span>
                          <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[cat.key]}`}>
                            {cat.normal}
                          </Badge>
                        </div>
                        <div className="text-2xl font-bold text-foreground">
                          {summary?.category_counts?.[cat.key] ?? 0}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{cat.desc}</p>
                      </div>
                      <div className="mt-3 text-[11px] text-primary flex items-center gap-1 font-medium">
                        View {cat.prefix} <ArrowRight className="h-3 w-3" />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Foundation Setup Checklist */}
            <Card className="border border-border/60">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  Foundation Setup Checklist
                </CardTitle>
                <CardDescription>
                  Essential setup milestones required for double-entry ledger operations.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  {
                    title: "Chart of Accounts Initialized",
                    done: (summary?.total_accounts ?? 0) > 0,
                    detail: `${summary?.total_accounts ?? 0} accounts configured`,
                    action: (summary?.total_accounts ?? 0) === 0 && (
                      <Button size="sm" variant="outline" onClick={handleSeedStandardCOA}>
                        <Sparkles className="h-3.5 w-3.5 mr-1" />
                        Seed Standard COA
                      </Button>
                    ),
                  },
                  {
                    title: "Fiscal Year Configured",
                    done: Boolean(summary?.current_fiscal_year),
                    detail: summary?.current_fiscal_year
                      ? `${summary.current_fiscal_year.name} (${summary.current_fiscal_year.start_date} to ${summary.current_fiscal_year.end_date})`
                      : "No active fiscal year",
                    action: !summary?.current_fiscal_year && (
                      <Button size="sm" variant="outline" onClick={() => setIsFyModalOpen(true)}>
                        <Plus className="h-3.5 w-3.5 mr-1" />
                        Create Fiscal Year
                      </Button>
                    ),
                  },
                  {
                    title: "Accounting Periods Generated",
                    done: (summary?.total_periods ?? 0) >= 12,
                    detail: `${summary?.total_periods ?? 0} periods available`,
                    action: summary?.current_fiscal_year && (summary?.total_periods ?? 0) === 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleGeneratePeriods(summary.current_fiscal_year.id)}
                      >
                        <Calendar className="h-3.5 w-3.5 mr-1" />
                        Generate 12 Periods
                      </Button>
                    ),
                  },
                  {
                    title: "Retained Earnings Account Linked",
                    done: Boolean(settings?.retained_earnings_account),
                    detail: settings?.retained_earnings_account_code
                      ? `${settings.retained_earnings_account_code} - ${settings.retained_earnings_account_name}`
                      : "Not mapped in settings",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3.5 rounded-lg border border-border/50 bg-muted/20"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-6 w-6 rounded-full flex items-center justify-center ${
                          item.done
                            ? "bg-emerald-500/10 text-emerald-500"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {item.done ? <Check className="h-3.5 w-3.5" /> : <div className="h-2 w-2 rounded-full bg-muted-foreground" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.detail}</p>
                      </div>
                    </div>
                    {item.action && <div>{item.action}</div>}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 2: CHART OF ACCOUNTS */}
        {activeTab === "coa" && (
          <div className="space-y-4">
            {/* Action Bar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by code, account name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9"
                  />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-[160px] h-9">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="asset">Assets (1000s)</SelectItem>
                    <SelectItem value="liability">Liabilities (2000s)</SelectItem>
                    <SelectItem value="equity">Equity (3000s)</SelectItem>
                    <SelectItem value="revenue">Revenue (4000s)</SelectItem>
                    <SelectItem value="expense">Expenses (5000-6000s)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border border-border">
                  <Button
                    size="sm"
                    variant={coaViewMode === "tree" ? "secondary" : "ghost"}
                    onClick={() => setCoaViewMode("tree")}
                    className="h-8 text-xs gap-1.5 px-3"
                  >
                    <FolderTree className="h-3.5 w-3.5" />
                    Tree
                  </Button>
                  <Button
                    size="sm"
                    variant={coaViewMode === "table" ? "secondary" : "ghost"}
                    onClick={() => setCoaViewMode("table")}
                    className="h-8 text-xs gap-1.5 px-3"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    List
                  </Button>
                </div>

                {accounts.length === 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleSeedStandardCOA}
                    className="gap-1.5 text-xs h-9"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    Seed Manufacturing COA
                  </Button>
                )}

                <Button
                  size="sm"
                  onClick={() => handleOpenAccountModal()}
                  className="gap-1.5 text-xs h-9"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Account
                </Button>
              </div>
            </div>

            {/* COA Tree View */}
            {coaViewMode === "tree" && (
              <Card className="border border-border/60">
                <CardHeader className="py-4">
                  <CardTitle className="text-base flex items-center justify-between">
                    <span>Hierarchical Chart of Accounts</span>
                    <Badge variant="outline" className="text-xs font-normal">
                      {filteredTree.length} Root Accounts
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  {accountTree.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <FolderTree className="h-10 w-10 mx-auto opacity-30 mb-2" />
                      <p className="text-sm">No accounts found.</p>
                      <Button size="sm" variant="outline" onClick={handleSeedStandardCOA} className="mt-3">
                        <Sparkles className="h-3.5 w-3.5 mr-1 text-amber-500" />
                        Seed Standard Template
                      </Button>
                    </div>
                  ) : filteredTree.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Search className="h-10 w-10 mx-auto opacity-30 mb-2" />
                      <p className="text-sm">No accounts match your search &ldquo;{searchQuery}&rdquo;.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border/40">
                      {filteredTree.map((root) => (
                        <AccountTreeNode
                          key={root.id}
                          account={root}
                          level={0}
                          onEdit={handleOpenAccountModal}
                          onDelete={handleDeleteAccount}
                          forceOpen={Boolean(searchQuery.trim())}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* COA Table View */}
            {coaViewMode === "table" && (
              <Card className="border border-border/60">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[120px]">Code</TableHead>
                      <TableHead>Account Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Account Type</TableHead>
                      <TableHead>Parent</TableHead>
                      <TableHead className="text-center">Balance</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAccounts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          No matching accounts found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredAccounts.map((acc) => (
                        <TableRow key={acc.id} className="hover:bg-muted/30">
                          <TableCell className="font-mono font-medium text-foreground">
                            {acc.code}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-foreground">{acc.name}</div>
                            {acc.description && (
                              <div className="text-xs text-muted-foreground line-clamp-1">
                                {acc.description}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`text-[11px] capitalize ${
                                CATEGORY_COLORS[acc.account_type_category] || ""
                              }`}
                            >
                              {acc.account_type_category}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {acc.account_type_name}
                          </TableCell>
                          <TableCell className="text-sm font-mono text-muted-foreground">
                            {acc.parent_code ? `${acc.parent_code} - ${acc.parent_name}` : "—"}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="secondary" className="text-[10px] uppercase">
                              {acc.account_type_normal_balance}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant="outline"
                              className={
                                acc.is_active
                                  ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5 text-[10px]"
                                  : "border-muted text-muted-foreground text-[10px]"
                              }
                            >
                              {acc.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                onClick={() => handleOpenAccountModal(acc)}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 text-rose-500 hover:text-rose-600"
                                onClick={() => handleDeleteAccount(acc.id, acc.code)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Card>
            )}
          </div>
        )}

        {/* TAB 3: ACCOUNT TYPES */}
        {activeTab === "types" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {[
                {
                  title: "1. Assets",
                  cat: "asset",
                  balance: "Debit",
                  desc: "Cash, accounts receivable, raw materials, WIP, finished goods, machinery, and equipment.",
                },
                {
                  title: "2. Liabilities",
                  cat: "liability",
                  balance: "Credit",
                  desc: "Accounts payable to vendors, accrued payroll, utilities, and commercial bank debt.",
                },
                {
                  title: "3. Equity",
                  cat: "equity",
                  balance: "Credit",
                  desc: "Contributed capital, partner investments, and retained earnings from operations.",
                },
                {
                  title: "4. Revenue",
                  cat: "revenue",
                  balance: "Credit",
                  desc: "Wholesale product sales, contract packaging revenue, and secondary income.",
                },
                {
                  title: "5. Expenses",
                  cat: "expense",
                  balance: "Debit",
                  desc: "Direct material consumption, factory direct labor, overhead utilities, and SG&A.",
                },
              ].map((item, idx) => (
                <Card key={idx} className="border border-border/60">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-muted-foreground uppercase">
                        {item.cat}
                      </span>
                      <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[item.cat]}`}>
                        Normal: {item.balance}
                      </Badge>
                    </div>
                    <CardTitle className="text-base">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    {item.desc}
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="border border-border/60">
              <CardHeader>
                <CardTitle className="text-base">System Account Types Directory</CardTitle>
                <CardDescription>
                  Standard financial statement categories and their associated accounting rules.
                </CardDescription>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px]">Prefix</TableHead>
                    <TableHead>Type Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Normal Balance</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Active Accounts</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accountTypes.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono text-muted-foreground">{t.code_prefix || "—"}</TableCell>
                      <TableCell className="font-medium text-foreground">{t.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[11px] capitalize ${CATEGORY_COLORS[t.category]}`}>
                          {t.category_display}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px] uppercase">
                          {t.normal_balance_display}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-md">{t.description}</TableCell>
                      <TableCell className="text-right font-medium">{t.accounts_count ?? 0}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* TAB 4: FISCAL YEARS */}
        {activeTab === "years" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Fiscal Years</h3>
                <p className="text-xs text-muted-foreground">
                  Manage corporate fiscal cycles, boundaries, and year-end closing states.
                </p>
              </div>
              {openFiscalYear ? (
                <div className="text-right">
                  <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 bg-emerald-500/5">
                    Current year: {openFiscalYear.name}
                  </Badge>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Close it to start {nextFiscalYearName(openFiscalYear.end_date)}.
                  </p>
                </div>
              ) : latestFiscalYear ? (
                <Button size="sm" onClick={handleStartNextYear} className="gap-1.5 text-xs h-9">
                  <Plus className="h-3.5 w-3.5" />
                  Start {nextFiscalYearName(latestFiscalYear.end_date)}
                </Button>
              ) : (
                <Button size="sm" onClick={() => setIsFyModalOpen(true)} className="gap-1.5 text-xs h-9">
                  <Plus className="h-3.5 w-3.5" />
                  New Fiscal Year
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {fiscalYears.length === 0 ? (
                <div className="col-span-full py-12 text-center text-muted-foreground border border-dashed rounded-lg">
                  <Calendar className="h-10 w-10 mx-auto opacity-30 mb-2" />
                  <p className="text-sm font-medium">No fiscal years defined.</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const y = new Date().getFullYear();
                      setFyForm({ name: `FY ${y}`, start_date: `${y}-01-01`, end_date: `${y}-12-31` });
                      setIsFyModalOpen(true);
                    }}
                    className="mt-3"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Create First Fiscal Year
                  </Button>
                </div>
              ) : (
                fiscalYears.map((fy) => (
                  <Card key={fy.id} className="border border-border/70 shadow-xs flex flex-col justify-between">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <Badge
                          variant="outline"
                          className={
                            fy.is_closed
                              ? "border-muted text-muted-foreground"
                              : "border-emerald-500/30 text-emerald-500 bg-emerald-500/5"
                          }
                        >
                          {fy.is_closed ? "Closed" : "Open"}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">
                          {fy.periods_count} Periods
                        </span>
                      </div>
                      <CardTitle className="text-xl font-bold mt-2">{fy.name}</CardTitle>
                      <CardDescription className="text-xs">
                        {fy.start_date} to {fy.end_date}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedFyId(String(fy.id));
                            setActiveTab("periods");
                          }}
                          className="text-xs flex-1"
                        >
                          View Periods
                        </Button>
                        {fy.periods_count === 0 && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleGeneratePeriods(fy.id)}
                            className="text-xs"
                          >
                            Generate 12M
                          </Button>
                        )}
                        {(!fy.is_closed || !openFiscalYear) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleToggleCloseYear(fy.id, fy.is_closed)}
                            className={`text-xs ${fy.is_closed ? "text-emerald-500" : "text-amber-500"}`}
                          >
                            {fy.is_closed ? "Reopen" : "End Year"}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: ACCOUNTING PERIODS / BLUEPRINT #21 PERIOD CLOSING WORKBENCH */}
        {activeTab === "periods" && (
          <PeriodClosingTab
            currency={summary?.preferences?.default_currency || "USD"}
            onRefreshSummary={fetchData}
          />
        )}

        {/* TAB 6: ERP CONTEXT INTEGRATION LAYER */}
        {activeTab === "erp_context" && (
          <div className="space-y-6">
            {/* Top Banner / System Boundary Architecture */}
            <Card className="border border-border/60 bg-gradient-to-br from-card/80 to-primary/5 shadow-sm">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Network className="h-5 w-5 text-primary" />
                      <h2 className="text-xl font-bold tracking-tight text-foreground">
                        ERP Operational Context & Module Boundaries
                      </h2>
                      <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 text-xs">
                        Domain Introspection Active
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground max-w-3xl">
                      The Accounting Module acts as the single corporate source of financial truth. It integrates directly with existing operational models (Sales, Procurement, Inventory, Production, Workforce, Finance) without duplicating records or conflicting with existing workflows.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={fetchData} className="gap-1.5 text-xs">
                      <RefreshCw className="h-3.5 w-3.5" />
                      Refresh Context Telemetry
                    </Button>
                  </div>
                </div>

                {erpContext?.company && (
                  <div className="mt-4 pt-4 border-t border-border/50 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-primary" />
                      <span className="font-semibold text-foreground">{erpContext.company.name}</span>
                      <span className="text-muted-foreground">({erpContext.company.slug})</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Database className="h-3.5 w-3.5 text-emerald-500" />
                      <span>Isolated Dev Database: <strong className="text-foreground">ManufacturingERP_Accounting_Dev</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Shield className="h-3.5 w-3.5 text-blue-500" />
                      <span>Multi-Tenant Row Scoping: <strong className="text-foreground">Strict</strong></span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Live Operational Counters Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border border-border/60 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs uppercase tracking-wider font-semibold">
                      Tenancy & Users
                    </CardDescription>
                    <Users className="h-4 w-4 text-blue-500" />
                  </div>
                  <CardTitle className="text-3xl font-extrabold text-foreground">
                    {erpContext?.counts?.users ?? 0}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-xs text-muted-foreground">Active enterprise user accounts across roles:</p>
                  <div className="flex flex-wrap gap-1">
                    {erpContext?.roles_breakdown &&
                      Object.entries(erpContext.roles_breakdown).map(([role, cnt]: [string, any]) =>
                        cnt > 0 ? (
                          <Badge key={role} variant="secondary" className="text-[10px] px-1.5 py-0 capitalize">
                            {role}: {cnt}
                          </Badge>
                        ) : null
                      )}
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs uppercase tracking-wider font-semibold">
                      Commercial Operations
                    </CardDescription>
                    <ShoppingCart className="h-4 w-4 text-emerald-500" />
                  </div>
                  <CardTitle className="text-3xl font-extrabold text-foreground">
                    {(erpContext?.counts?.customers ?? 0) + (erpContext?.counts?.vendors ?? 0)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex justify-between py-0.5 border-b border-border/30">
                    <span>Customers / Sales Orders:</span>
                    <strong className="text-foreground">{erpContext?.counts?.customers ?? 0} / {erpContext?.counts?.sales_orders ?? 0}</strong>
                  </div>
                  <div className="flex justify-between py-0.5 border-b border-border/30">
                    <span>Vendors / Purchase Orders:</span>
                    <strong className="text-foreground">{erpContext?.counts?.vendors ?? 0} / {erpContext?.counts?.purchase_orders ?? 0}</strong>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span>Invoices / Bills:</span>
                    <strong className="text-foreground">{erpContext?.counts?.invoices ?? 0} / {erpContext?.counts?.bills ?? 0}</strong>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs uppercase tracking-wider font-semibold">
                      Inventory & Plant
                    </CardDescription>
                    <Boxes className="h-4 w-4 text-amber-500" />
                  </div>
                  <CardTitle className="text-3xl font-extrabold text-foreground">
                    {erpContext?.counts?.items ?? 0}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex justify-between py-0.5 border-b border-border/30">
                    <span>Raw Materials / Finished:</span>
                    <strong className="text-foreground">{erpContext?.counts?.raw_materials ?? 0} / {erpContext?.counts?.finished_goods ?? 0}</strong>
                  </div>
                  <div className="flex justify-between py-0.5 border-b border-border/30">
                    <span>Warehouses / Stock Rows:</span>
                    <strong className="text-foreground">{erpContext?.counts?.warehouses ?? 0} / {erpContext?.counts?.stock_records ?? 0}</strong>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span>Lines / Recipes:</span>
                    <strong className="text-foreground">{erpContext?.counts?.production_lines ?? 0} / {erpContext?.counts?.recipes ?? 0}</strong>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs uppercase tracking-wider font-semibold">
                      Workforce & Budgets
                    </CardDescription>
                    <Factory className="h-4 w-4 text-purple-500" />
                  </div>
                  <CardTitle className="text-3xl font-extrabold text-foreground">
                    {erpContext?.counts?.employees ?? 0}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex justify-between py-0.5 border-b border-border/30">
                    <span>Employees / Departments:</span>
                    <strong className="text-foreground">{erpContext?.counts?.employees ?? 0} / {erpContext?.counts?.departments ?? 0}</strong>
                  </div>
                  <div className="flex justify-between py-0.5 border-b border-border/30">
                    <span>Departmental Budgets:</span>
                    <strong className="text-foreground">{erpContext?.counts?.budgets ?? 0}</strong>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span>Expense Requests:</span>
                    <strong className="text-foreground">{erpContext?.counts?.expenses ?? 0}</strong>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Domain Readiness Checklist */}
            <Card className="border border-border/60 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  Cross-Module Operational Readiness Checklist
                </CardTitle>
                <CardDescription>
                  Status of underlying data prerequisites for double-entry journals, subledger synchronization, and valuation feeds.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {erpContext?.readiness &&
                    Object.entries(erpContext.readiness).map(([key, domain]: [string, any]) => {
                      const isReady = domain.status === "ready";
                      return (
                        <div
                          key={key}
                          className={`p-3.5 rounded-lg border transition-all ${
                            isReady
                              ? "bg-emerald-500/5 border-emerald-500/20"
                              : "bg-muted/30 border-border/60"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-semibold text-xs text-foreground">{domain.name}</span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] uppercase font-mono ${
                                isReady
                                  ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/10"
                                  : "border-amber-500/30 text-amber-500 bg-amber-500/10"
                              }`}
                            >
                              {isReady ? "Ready" : "Pending Data"}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{domain.summary}</p>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>

            {/* Integration Contract & Architectural Domain Boundaries Table */}
            <Card className="border border-border/60 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-primary" />
                  Accounting Integration Contract & Domain Boundaries
                </CardTitle>
                <CardDescription>
                  Formal boundary matrix establishing data ownership, source operational triggers, and General Ledger subledger responsibilities without duplicating entities.
                </CardDescription>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">Accounting Domain</TableHead>
                    <TableHead className="w-[140px]">Source Module</TableHead>
                    <TableHead className="w-[220px]">Triggering Models</TableHead>
                    <TableHead>Accounting Responsibility & Ledger Scope</TableHead>
                    <TableHead className="w-[120px] text-right">Contract Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {erpContext?.integration_contract?.map((row: any, idx: number) => (
                    <TableRow key={idx}>
                      <TableCell className="font-semibold text-foreground text-xs">
                        {row.domain}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px] font-mono">
                          {row.external_module}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {row.source_model}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground leading-relaxed">
                        {row.accounting_ownership}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline" className="border-emerald-500/30 text-emerald-500 bg-emerald-500/10 text-[10px]">
                          {row.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {/* TAB 7: DOUBLE-ENTRY JOURNAL ENTRIES (BLUEPRINT #8 & #20) */}
        {activeTab === "journals" && (
          <JournalsTab
            accounts={accounts}
            currency={settingsForm.default_currency || summary?.default_currency || "USD"}
            onRefreshSummary={fetchData}
          />
        )}

        {/* TAB 8: GENERAL LEDGER */}
        {activeTab === "general_ledger" && (
          <div className="space-y-6">
            {/* Filter Bar */}
            <Card className="border border-border/60 bg-muted/20">
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="gl_start_date" className="text-[11px] text-muted-foreground">From Date</Label>
                      <Input
                        id="gl_start_date"
                        type="date"
                        value={glFilters.start_date}
                        onChange={(e) => setGlFilters({ ...glFilters, start_date: e.target.value })}
                        className="h-8 text-xs w-36"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="gl_end_date" className="text-[11px] text-muted-foreground">To Date</Label>
                      <Input
                        id="gl_end_date"
                        type="date"
                        value={glFilters.end_date}
                        onChange={(e) => setGlFilters({ ...glFilters, end_date: e.target.value })}
                        className="h-8 text-xs w-36"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="gl_fy" className="text-[11px] text-muted-foreground">Fiscal Year</Label>
                      <Select
                        value={glFilters.fiscal_year}
                        onValueChange={(val) => setGlFilters({ ...glFilters, fiscal_year: val === "all" ? "" : val })}
                      >
                        <SelectTrigger id="gl_fy" className="h-8 text-xs w-36">
                          <SelectValue placeholder="All Years" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Fiscal Years</SelectItem>
                          {fiscalYears.map((fy) => (
                            <SelectItem key={fy.id} value={String(fy.id)}>
                              {fy.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="gl_status" className="text-[11px] text-muted-foreground">Status</Label>
                      <Select
                        value={glFilters.status}
                        onValueChange={(val) => setGlFilters({ ...glFilters, status: val })}
                      >
                        <SelectTrigger id="gl_status" className="h-8 text-xs w-32">
                          <SelectValue placeholder="All Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All (Posted & Rev)</SelectItem>
                          <SelectItem value="posted">Posted Only</SelectItem>
                          <SelectItem value="reversed">Reversed Only</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setGlFilters({
                          start_date: "",
                          end_date: "",
                          fiscal_year: "",
                          accounting_period: "",
                          status: "all",
                        });
                        setGlCategoryFilter("all");
                        setGlAccountSearch("");
                      }}
                      className="h-8 text-xs gap-1"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Reset Filters
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="border border-border/60">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Total Ledger Accounts</p>
                    <p className="text-2xl font-bold tracking-tight text-foreground">
                      {glSummary?.totals?.total_accounts || accounts.length}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Active chart of accounts</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <BookText className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Grand Total Debits</p>
                    <p className="text-2xl font-bold tracking-tight text-foreground font-mono">
                      ${parseFloat(glSummary?.totals?.grand_total_debit || "0").toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Cumulative posted debits</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <Scale className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Grand Total Credits</p>
                    <p className="text-2xl font-bold tracking-tight text-foreground font-mono">
                      ${parseFloat(glSummary?.totals?.grand_total_credit || "0").toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Cumulative posted credits</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <Scale className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Trial Balance Equilibrium</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      {glSummary?.totals?.is_balanced !== false ? (
                        <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 bg-emerald-500/10 text-xs gap-1 font-semibold">
                          <CheckCheck className="h-3.5 w-3.5" />
                          Balanced (Dr = Cr)
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-rose-500/30 text-rose-600 bg-rose-500/10 text-xs gap-1 font-semibold">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Out of Balance
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">Double-entry integrity check</p>
                  </div>
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <CheckCheck className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Master-Detail Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Pane: Account Browser (col-span-4) */}
              <div className="lg:col-span-4 space-y-3">
                <Card className="border border-border/60 overflow-hidden">
                  <CardHeader className="p-4 pb-2 border-b border-border/40">
                    <CardTitle className="text-sm font-semibold flex items-center justify-between">
                      <span>Accounts</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {glSummary?.accounts?.length || accounts.length} accounts
                      </span>
                    </CardTitle>
                    {/* Search & Category filter */}
                    <div className="pt-2 space-y-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                          placeholder="Search account code, name..."
                          value={glAccountSearch}
                          onChange={(e) => setGlAccountSearch(e.target.value)}
                          className="pl-8 h-8 text-xs"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {["all", "asset", "liability", "equity", "revenue", "expense"].map((cat) => (
                          <button
                            key={cat}
                            onClick={() => setGlCategoryFilter(cat)}
                            className={`px-2 py-0.5 text-[10px] rounded-md uppercase font-medium transition-colors ${
                              glCategoryFilter === cat
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-2 max-h-[580px] overflow-y-auto space-y-1">
                    {(glSummary?.accounts || accounts)
                      .filter((acc: any) => {
                        const searchLower = glAccountSearch.toLowerCase();
                        const matchesSearch =
                          acc.code.toLowerCase().includes(searchLower) ||
                          acc.name.toLowerCase().includes(searchLower);
                        const matchesCategory =
                          glCategoryFilter === "all" ||
                          (acc.category || acc.account_type_category) === glCategoryFilter;
                        return matchesSearch && matchesCategory;
                      })
                      .map((acc: any) => {
                        const isSelected = selectedGlAccountId === (acc.account_id || acc.id);
                        const closingBal = parseFloat(acc.closing_balance || "0");
                        const cat = acc.category || acc.account_type_category;
                        const normalBal = acc.normal_balance || acc.account_type_normal_balance;
                        const isDr = normalBal === "debit";
                        const side = (isDr ? closingBal >= 0 : closingBal < 0) ? "DR" : "CR";

                        return (
                          <div
                            key={acc.account_id || acc.id}
                            onClick={() => setSelectedGlAccountId(acc.account_id || acc.id)}
                            className={`p-2.5 rounded-lg border transition-all cursor-pointer ${
                              isSelected
                                ? "border-primary bg-primary/10 shadow-xs"
                                : "border-border/40 hover:bg-muted/30"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-primary">{acc.code}</span>
                                <Badge
                                  variant="outline"
                                  className={`text-[9px] capitalize px-1 py-0 ${CATEGORY_COLORS[cat] || ""}`}
                                >
                                  {cat}
                                </Badge>
                              </div>
                              <Badge variant="secondary" className="text-[9px] font-mono uppercase">
                                {normalBal}
                              </Badge>
                            </div>
                            <p className="text-xs font-medium text-foreground truncate mt-1">{acc.name}</p>
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1.5">
                              <span>
                                {acc.transaction_count !== undefined
                                  ? `${acc.transaction_count} transactions`
                                  : "Click to inspect"}
                              </span>
                              <span className="font-mono font-semibold text-foreground">
                                ${Math.abs(closingBal).toFixed(2)} {side}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </CardContent>
                </Card>
              </div>

              {/* Right Pane: Account Ledger Detail (col-span-8) */}
              <div className="lg:col-span-8 space-y-4">
                {selectedGlAccountLedger ? (
                  <Card className="border border-border/60">
                    <CardHeader className="p-5 border-b border-border/40 bg-muted/10">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-base font-bold text-primary">
                              {selectedGlAccountLedger.account.code}
                            </span>
                            <h3 className="text-base font-bold text-foreground">
                              {selectedGlAccountLedger.account.name}
                            </h3>
                            <Badge
                              variant="outline"
                              className={`text-[10px] capitalize ${
                                CATEGORY_COLORS[selectedGlAccountLedger.account.category] || ""
                              }`}
                            >
                              {selectedGlAccountLedger.account.category}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Type: <strong>{selectedGlAccountLedger.account.account_type_name}</strong> • Normal Balance:{" "}
                            <strong className="uppercase">{selectedGlAccountLedger.account.normal_balance}</strong> (
                            {selectedGlAccountLedger.account.normal_balance === "debit"
                              ? "Increases with DEBIT, decreases with CREDIT"
                              : "Increases with CREDIT, decreases with DEBIT"}
                            )
                          </p>
                        </div>
                        <Badge variant="outline" className="border-border font-mono text-xs self-start md:self-auto">
                          Currency: {selectedGlAccountLedger.account.currency || "USD"}
                        </Badge>
                      </div>

                      {/* Balance Summary Row */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3">
                        <div className="p-2.5 rounded-lg border border-border/60 bg-background text-center">
                          <p className="text-[10px] uppercase font-medium text-muted-foreground">Opening Balance</p>
                          <p className="text-sm font-bold font-mono text-foreground mt-0.5">
                            ${Math.abs(parseFloat(selectedGlAccountLedger.summary.opening_balance)).toFixed(2)}{" "}
                            <span className="text-[10px] font-normal text-muted-foreground">
                              {selectedGlAccountLedger.summary.opening_balance_side}
                            </span>
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg border border-border/60 bg-background text-center">
                          <p className="text-[10px] uppercase font-medium text-muted-foreground">Period Debits</p>
                          <p className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                            +${parseFloat(selectedGlAccountLedger.summary.period_total_debit).toFixed(2)}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg border border-border/60 bg-background text-center">
                          <p className="text-[10px] uppercase font-medium text-muted-foreground">Period Credits</p>
                          <p className="text-sm font-bold font-mono text-rose-600 dark:text-rose-400 mt-0.5">
                            -${parseFloat(selectedGlAccountLedger.summary.period_total_credit).toFixed(2)}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg border border-border/60 bg-background text-center">
                          <p className="text-[10px] uppercase font-medium text-muted-foreground">Closing Balance</p>
                          <p className="text-sm font-bold font-mono text-primary mt-0.5">
                            ${Math.abs(parseFloat(selectedGlAccountLedger.summary.closing_balance)).toFixed(2)}{" "}
                            <span className="text-[10px] font-normal text-muted-foreground">
                              {selectedGlAccountLedger.summary.closing_balance_side}
                            </span>
                          </p>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-0">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow className="text-[11px]">
                            <TableHead className="w-[105px]">Date</TableHead>
                            <TableHead className="w-[140px]">Entry #</TableHead>
                            <TableHead className="w-[110px]">Reference</TableHead>
                            <TableHead>Narration / Line Memo</TableHead>
                            <TableHead className="w-[110px] text-right">Debit ($)</TableHead>
                            <TableHead className="w-[110px] text-right">Credit ($)</TableHead>
                            <TableHead className="w-[130px] text-right">Running Balance</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {/* Row 1: Opening Balance Row */}
                          <TableRow className="bg-muted/20 font-semibold text-xs border-b border-border/70">
                            <TableCell className="text-muted-foreground text-[11px]">
                              {selectedGlAccountLedger.filters.start_date || "Period Start"}
                            </TableCell>
                            <TableCell colSpan={3} className="text-muted-foreground">
                              Opening Balance Carried Forward
                            </TableCell>
                            <TableCell className="text-right font-mono text-muted-foreground">—</TableCell>
                            <TableCell className="text-right font-mono text-muted-foreground">—</TableCell>
                            <TableCell className="text-right font-mono text-foreground">
                              ${Math.abs(parseFloat(selectedGlAccountLedger.summary.opening_balance)).toFixed(2)}{" "}
                              <Badge variant="outline" className="text-[9px] px-1 py-0 ml-1">
                                {selectedGlAccountLedger.summary.opening_balance_side}
                              </Badge>
                            </TableCell>
                          </TableRow>

                          {/* Transaction Rows */}
                          {selectedGlAccountLedger.transactions.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                                <p className="text-xs">No transactions recorded in this period.</p>
                                <p className="text-[11px] text-muted-foreground/60 mt-0.5">
                                  Post a double-entry journal entry to this account to update the ledger.
                                </p>
                              </TableCell>
                            </TableRow>
                          ) : (
                            selectedGlAccountLedger.transactions.map((tx: any) => (
                              <TableRow key={tx.id} className="text-xs hover:bg-muted/20">
                                <TableCell className="text-muted-foreground font-mono text-[11px]">
                                  {tx.transaction_date}
                                </TableCell>
                                <TableCell className="font-mono font-semibold text-primary">
                                  <div className="flex items-center gap-1.5">
                                    <ReceiptText className="h-3.5 w-3.5 text-muted-foreground" />
                                    {tx.entry_number}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {tx.reference ? (
                                    <Badge variant="secondary" className="text-[10px] font-mono">
                                      {tx.reference}
                                    </Badge>
                                  ) : (
                                    <span className="text-muted-foreground/40 text-[11px]">—</span>
                                  )}
                                </TableCell>
                                <TableCell className="max-w-xs truncate text-foreground">
                                  {tx.line_description || tx.entry_description || "—"}
                                  {tx.status === "reversed" && (
                                    <Badge variant="outline" className="ml-1.5 text-[9px] border-slate-400 text-slate-500">
                                      Reversed
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell className="text-right font-mono font-medium">
                                  {parseFloat(tx.debit) > 0 ? (
                                    `$${parseFloat(tx.debit).toFixed(2)}`
                                  ) : (
                                    <span className="text-muted-foreground/30">—</span>
                                  )}
                                </TableCell>
                                <TableCell className="text-right font-mono font-medium">
                                  {parseFloat(tx.credit) > 0 ? (
                                    `$${parseFloat(tx.credit).toFixed(2)}`
                                  ) : (
                                    <span className="text-muted-foreground/30">—</span>
                                  )}
                                </TableCell>
                                <TableCell className="text-right font-mono font-bold text-foreground">
                                  ${Math.abs(parseFloat(tx.running_balance)).toFixed(2)}{" "}
                                  <Badge
                                    variant="outline"
                                    className={`text-[9px] px-1 py-0 ml-1 ${
                                      tx.balance_side === "DR"
                                        ? "border-emerald-500/30 text-emerald-600 bg-emerald-500/10"
                                        : "border-blue-500/30 text-blue-600 bg-blue-500/10"
                                    }`}
                                  >
                                    {tx.balance_side}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))
                          )}

                          {/* Row Last: Closing Balance Row */}
                          <TableRow className="bg-muted/30 font-bold text-xs border-t-2 border-border">
                            <TableCell className="text-muted-foreground text-[11px]">
                              {selectedGlAccountLedger.filters.end_date || "Period End"}
                            </TableCell>
                            <TableCell colSpan={3}>
                              Closing Balance & Total Period Activity
                            </TableCell>
                            <TableCell className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                              ${parseFloat(selectedGlAccountLedger.summary.period_total_debit).toFixed(2)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-rose-600 dark:text-rose-400">
                              ${parseFloat(selectedGlAccountLedger.summary.period_total_credit).toFixed(2)}
                            </TableCell>
                            <TableCell className="text-right font-mono text-primary font-bold">
                              ${Math.abs(parseFloat(selectedGlAccountLedger.summary.closing_balance)).toFixed(2)}{" "}
                              <Badge variant="outline" className="text-[9px] px-1 py-0 ml-1">
                                {selectedGlAccountLedger.summary.closing_balance_side}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="border border-border/60 p-12 text-center text-muted-foreground">
                    <BookText className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                    <p className="text-sm font-medium text-foreground">No Account Selected</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Select an account from the browser on the left to inspect its detailed General Ledger transactions.
                    </p>
                  </Card>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: ACCOUNTS RECEIVABLE (Blueprint #10) */}
        {activeTab === "receivables" && (
          <div className="space-y-6">
            {/* Header & Quick Action Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card p-4 rounded-xl border border-border/60 shadow-sm">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                  <BadgeDollarSign className="h-5 w-5 text-primary" />
                  Accounts Receivable (AR) Subledger
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Track customer receivables, monitor deterministic aging buckets, allocate payments, and post directly to the General Ledger.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={fetchARData}
                  disabled={arLoading}
                  className="gap-1.5"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${arLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleOpenPaymentModal()}
                  className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Record Payment
                </Button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {/* Total Receivables */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">Total Receivables</CardTitle>
                    <BadgeDollarSign className="h-4 w-4 text-primary" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-foreground">
                    ${parseFloat(arSummary?.total_receivables || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                    <span className="font-semibold text-foreground">{arSummary?.invoice_counts?.total_open || 0}</span> open / partial invoices
                  </p>
                </CardContent>
              </Card>

              {/* Current / Not Due */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">Current (Not Due)</CardTitle>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    ${parseFloat(arSummary?.current_balance || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Due date within normal terms
                  </p>
                </CardContent>
              </Card>

              {/* Total Overdue */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">Total Overdue</CardTitle>
                    <Clock className="h-4 w-4 text-amber-500" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                    ${parseFloat(arSummary?.overdue_balance || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Past contractual payment due date
                  </p>
                </CardContent>
              </Card>

              {/* Critical 90+ Days */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">90+ Days Critical</CardTitle>
                    <AlertCircle className="h-4 w-4 text-rose-500" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
                    ${parseFloat(arSummary?.critical_90_plus || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-rose-500/90 mt-1 font-medium">
                    High credit risk / collections
                  </p>
                </CardContent>
              </Card>

              {/* Collected This Month */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">Month Collections</CardTitle>
                    <TrendingUp className="h-4 w-4 text-blue-500" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400">
                    ${parseFloat(arSummary?.collected_this_month || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    <span className="font-semibold text-foreground">{arSummary?.invoice_counts?.paid_this_month || 0}</span> fully settled invoices
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* AR Aging Distribution Bar Card */}
            <Card className="border border-border/60 shadow-sm">
              <CardHeader className="p-4 pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary" />
                      Receivables Aging Breakdown
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Deterministic aging buckets as of {arSummary?.as_of_date || new Date().toISOString().split("T")[0]}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-4">
                {(() => {
                  const total = parseFloat(arSummary?.total_receivables || "0");
                  const current = parseFloat(arSummary?.aging_buckets?.current || "0");
                  const d1_30 = parseFloat(arSummary?.aging_buckets?.days_1_30 || "0");
                  const d31_60 = parseFloat(arSummary?.aging_buckets?.days_31_60 || "0");
                  const d61_90 = parseFloat(arSummary?.aging_buckets?.days_61_90 || "0");
                  const d90p = parseFloat(arSummary?.aging_buckets?.days_90_plus || "0");

                  const pCurrent = total > 0 ? (current / total) * 100 : 0;
                  const p1_30 = total > 0 ? (d1_30 / total) * 100 : 0;
                  const p31_60 = total > 0 ? (d31_60 / total) * 100 : 0;
                  const p61_90 = total > 0 ? (d61_90 / total) * 100 : 0;
                  const p90p = total > 0 ? (d90p / total) * 100 : 0;

                  return (
                    <div>
                      <div className="h-3 w-full rounded-full overflow-hidden flex bg-muted">
                        {pCurrent > 0 && (
                          <div
                            style={{ width: `${pCurrent}%` }}
                            className="bg-emerald-500 transition-all"
                            title={`Current: $${current.toFixed(2)} (${pCurrent.toFixed(1)}%)`}
                          />
                        )}
                        {p1_30 > 0 && (
                          <div
                            style={{ width: `${p1_30}%` }}
                            className="bg-sky-500 transition-all"
                            title={`1–30 Days: $${d1_30.toFixed(2)} (${p1_30.toFixed(1)}%)`}
                          />
                        )}
                        {p31_60 > 0 && (
                          <div
                            style={{ width: `${p31_60}%` }}
                            className="bg-amber-500 transition-all"
                            title={`31–60 Days: $${d31_60.toFixed(2)} (${p31_60.toFixed(1)}%)`}
                          />
                        )}
                        {p61_90 > 0 && (
                          <div
                            style={{ width: `${p61_90}%` }}
                            className="bg-orange-500 transition-all"
                            title={`61–90 Days: $${d61_90.toFixed(2)} (${p61_90.toFixed(1)}%)`}
                          />
                        )}
                        {p90p > 0 && (
                          <div
                            style={{ width: `${p90p}%` }}
                            className="bg-rose-500 transition-all"
                            title={`90+ Days: $${d90p.toFixed(2)} (${p90p.toFixed(1)}%)`}
                          />
                        )}
                        {total === 0 && (
                          <div className="w-full bg-emerald-500/30 flex items-center justify-center text-[10px] text-emerald-600 dark:text-emerald-400">
                            Zero outstanding receivables
                          </div>
                        )}
                      </div>

                      {/* Aging Cards Legend */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-3">
                        <div className="p-2.5 rounded-lg border border-border/50 bg-card/60">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                            Current
                          </div>
                          <p className="text-sm font-bold font-mono mt-1 text-foreground">${current.toFixed(2)}</p>
                          <p className="text-[10px] text-muted-foreground">{pCurrent.toFixed(1)}% of total</p>
                        </div>

                        <div className="p-2.5 rounded-lg border border-border/50 bg-card/60">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                            1–30 Days
                          </div>
                          <p className="text-sm font-bold font-mono mt-1 text-foreground">${d1_30.toFixed(2)}</p>
                          <p className="text-[10px] text-muted-foreground">{p1_30.toFixed(1)}% of total</p>
                        </div>

                        <div className="p-2.5 rounded-lg border border-border/50 bg-card/60">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                            31–60 Days
                          </div>
                          <p className="text-sm font-bold font-mono mt-1 text-foreground">${d31_60.toFixed(2)}</p>
                          <p className="text-[10px] text-muted-foreground">{p31_60.toFixed(1)}% of total</p>
                        </div>

                        <div className="p-2.5 rounded-lg border border-border/50 bg-card/60">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                            61–90 Days
                          </div>
                          <p className="text-sm font-bold font-mono mt-1 text-foreground">${d61_90.toFixed(2)}</p>
                          <p className="text-[10px] text-muted-foreground">{p61_90.toFixed(1)}% of total</p>
                        </div>

                        <div className="p-2.5 rounded-lg border border-border/50 bg-card/60">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                            90+ Days
                          </div>
                          <p className="text-sm font-bold font-mono mt-1 text-rose-600 dark:text-rose-400">${d90p.toFixed(2)}</p>
                          <p className="text-[10px] text-rose-500">{p90p.toFixed(1)}% of total</p>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>

            {/* Sub-Navigation: Invoices vs Customer Aging */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="inline-flex rounded-lg border border-border p-1 bg-muted/40">
                <button
                  type="button"
                  onClick={() => setArSubTab("invoices")}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                    arSubTab === "invoices"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Customer Invoices ({arInvoices.length})
                </button>
                <button
                  type="button"
                  onClick={() => setArSubTab("aging")}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                    arSubTab === "aging"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Customer Aging Ledger ({arAging?.customers?.length || 0})
                </button>
              </div>

              {arSubTab === "invoices" && (
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex rounded-md border border-border p-0.5 bg-muted/20 text-xs">
                    {(["all", "open", "partial", "overdue", "paid"] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => setArStatusFilter(st)}
                        className={`px-2.5 py-1 rounded capitalize font-medium transition-all ${
                          arStatusFilter === st
                            ? "bg-primary text-primary-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-56">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search invoice or customer..."
                      value={arSearchQuery}
                      onChange={(e) => setArSearchQuery(e.target.value)}
                      className="pl-8 h-8 text-xs bg-card"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* SUB-VIEW 1: INVOICES TABLE */}
            {arSubTab === "invoices" && (
              <Card className="border border-border/60 shadow-sm overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="font-semibold text-xs">Invoice #</TableHead>
                      <TableHead className="font-semibold text-xs">Customer</TableHead>
                      <TableHead className="font-semibold text-xs">Date</TableHead>
                      <TableHead className="font-semibold text-xs">Due Date</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Total Amount</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Paid</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Balance Due</TableHead>
                      <TableHead className="font-semibold text-xs text-center">Status</TableHead>
                      <TableHead className="font-semibold text-xs text-center">Aging</TableHead>
                      <TableHead className="font-semibold text-xs text-center">GL Status</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {arLoading ? (
                      <TableRow>
                        <TableCell colSpan={11} className="py-12 text-center text-muted-foreground">
                          <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                          <p className="text-xs">Loading Accounts Receivable invoices...</p>
                        </TableCell>
                      </TableRow>
                    ) : arInvoices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={11} className="py-12 text-center text-muted-foreground">
                          <BadgeDollarSign className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                          <p className="text-sm font-medium text-foreground">No Receivables Found</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            No invoices match the selected filter criteria.
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      arInvoices.map((inv) => {
                        const bal = parseFloat(inv.balance_due || "0");
                        const isOverdue = inv.is_overdue;

                        let agingColor = "bg-muted text-muted-foreground";
                        if (inv.aging_bucket === "current") agingColor = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
                        else if (inv.aging_bucket === "1_30") agingColor = "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20";
                        else if (inv.aging_bucket === "31_60") agingColor = "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
                        else if (inv.aging_bucket === "61_90") agingColor = "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20";
                        else if (inv.aging_bucket === "90_plus") agingColor = "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";

                        return (
                          <TableRow key={inv.id} className="hover:bg-muted/30">
                            <TableCell className="font-mono text-xs font-semibold text-primary">
                              {inv.invoice_number}
                              {inv.sales_order_number && (
                                <p className="text-[10px] font-normal text-muted-foreground">{inv.sales_order_number}</p>
                              )}
                            </TableCell>
                            <TableCell className="font-medium text-xs text-foreground">
                              {inv.customer_name}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {inv.invoice_date}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              <span className={isOverdue ? "text-amber-600 dark:text-amber-400 font-semibold" : "text-muted-foreground"}>
                                {inv.due_date}
                              </span>
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right font-medium">
                              ${parseFloat(inv.total_amount || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-muted-foreground">
                              ${parseFloat(inv.amount_paid || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right font-bold text-foreground">
                              ${bal.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge
                                variant="outline"
                                className={`text-[10px] capitalize ${
                                  inv.status === "paid"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                    : inv.status === "partial"
                                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                    : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                                }`}
                              >
                                {inv.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className={`text-[10px] ${agingColor}`}>
                                {inv.aging_bucket_label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              {inv.is_posted_to_gl ? (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-mono"
                                  title={`Posted via Journal Entry: ${inv.journal_entry_number}`}
                                >
                                  <CheckCircle2 className="h-2.5 w-2.5 mr-1" />
                                  {inv.journal_entry_number || "Posted"}
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                >
                                  Unposted
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {!inv.is_posted_to_gl && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handlePostInvoiceToAR(inv.id)}
                                    disabled={postingInvoiceId === inv.id}
                                    className="h-7 text-[11px] px-2 gap-1 border-primary/40 text-primary hover:bg-primary/10"
                                    title="Generate double-entry Journal Entry (Debit AR, Credit Revenue) and post to GL"
                                  >
                                    <BookOpen className="h-3 w-3" />
                                    {postingInvoiceId === inv.id ? "Posting..." : "Post to GL"}
                                  </Button>
                                )}

                                {bal > 0 && (
                                  <Button
                                    size="sm"
                                    variant="default"
                                    onClick={() => handleOpenPaymentModal(inv)}
                                    className="h-7 text-[11px] px-2 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                  >
                                    <Plus className="h-3 w-3" />
                                    Payment
                                  </Button>
                                )}

                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleOpenCustomerStatement(inv.customer_id)}
                                  className="h-7 text-[11px] px-2 gap-1 text-muted-foreground hover:text-foreground"
                                  title="View complete customer statement"
                                >
                                  <ReceiptText className="h-3 w-3" />
                                  Statement
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </Card>
            )}

            {/* SUB-VIEW 2: CUSTOMER AGING LEDGER */}
            {arSubTab === "aging" && (
              <Card className="border border-border/60 shadow-sm overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="font-semibold text-xs">Customer Name</TableHead>
                      <TableHead className="font-semibold text-xs">Terms</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Total Balance</TableHead>
                      <TableHead className="font-semibold text-xs text-right text-emerald-600 dark:text-emerald-400">Current</TableHead>
                      <TableHead className="font-semibold text-xs text-right text-sky-600 dark:text-sky-400">1–30 Days</TableHead>
                      <TableHead className="font-semibold text-xs text-right text-amber-600 dark:text-amber-400">31–60 Days</TableHead>
                      <TableHead className="font-semibold text-xs text-right text-orange-600 dark:text-orange-400">61–90 Days</TableHead>
                      <TableHead className="font-semibold text-xs text-right text-rose-600 dark:text-rose-400">90+ Days</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Overdue Total</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {arLoading ? (
                      <TableRow>
                        <TableCell colSpan={10} className="py-12 text-center text-muted-foreground">
                          <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                          <p className="text-xs">Loading Customer Aging breakdown...</p>
                        </TableCell>
                      </TableRow>
                    ) : !arAging?.customers || arAging.customers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="py-12 text-center text-muted-foreground">
                          <UserCheck className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                          <p className="text-sm font-medium text-foreground">All Customer Accounts Current</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            No customers currently have an outstanding balance.
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      arAging.customers.map((c: any) => {
                        const overdue = parseFloat(c.overdue_balance || "0");
                        return (
                          <TableRow key={c.customer_id} className="hover:bg-muted/30">
                            <TableCell className="font-medium text-xs text-foreground">
                              <div>
                                <p className="font-semibold">{c.customer_name}</p>
                                <p className="text-[10px] text-muted-foreground font-mono">{c.email || c.phone || "No contact"}</p>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs font-mono text-muted-foreground">
                              {c.payment_terms || "Net 30"}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right font-bold text-foreground">
                              ${parseFloat(c.total_balance || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-emerald-600 dark:text-emerald-400">
                              ${parseFloat(c.current || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-sky-600 dark:text-sky-400">
                              ${parseFloat(c.days_1_30 || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-amber-600 dark:text-amber-400">
                              ${parseFloat(c.days_31_60 || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-orange-600 dark:text-orange-400">
                              ${parseFloat(c.days_61_90 || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-rose-600 dark:text-rose-400 font-semibold">
                              ${parseFloat(c.days_90_plus || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right">
                              <span className={overdue > 0 ? "font-bold text-amber-600 dark:text-amber-400" : "text-muted-foreground"}>
                                ${overdue.toFixed(2)}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenCustomerStatement(c.customer_id)}
                                  className="h-7 text-[11px] px-2.5 gap-1"
                                >
                                  <ReceiptText className="h-3 w-3" />
                                  View Statement
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </Card>
            )}
          </div>
        )}

        {/* TAB 9: ACCOUNTS PAYABLE (Blueprint #11) */}
        {activeTab === "payables" && (
          <div className="space-y-6">
            {/* Header & Quick Action Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card p-4 rounded-xl border border-border/60 shadow-sm">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" />
                  Accounts Payable (AP) Subledger
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Track vendor obligations, monitor deterministic aging buckets, record disbursements, and post directly to the General Ledger.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={fetchAPData}
                  disabled={apLoading}
                  className="gap-1.5"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${apLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleOpenApPaymentModal()}
                  className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Record Payment
                </Button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {/* Total Payables */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">Total Payables</CardTitle>
                    <CreditCard className="h-4 w-4 text-primary" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-foreground">
                    ${parseFloat(apSummary?.total_payables || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                    <span className="font-semibold text-foreground">{apSummary?.bill_counts?.total_open || 0}</span> open / partial bills
                  </p>
                </CardContent>
              </Card>

              {/* Current / Not Due */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">Current (Not Due)</CardTitle>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    ${parseFloat(apSummary?.current_balance || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Due date within normal terms
                  </p>
                </CardContent>
              </Card>

              {/* Total Overdue */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">Total Overdue</CardTitle>
                    <Clock className="h-4 w-4 text-amber-500" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                    ${parseFloat(apSummary?.overdue_balance || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Past contractual payment due date
                  </p>
                </CardContent>
              </Card>

              {/* Critical Overdue (90+ Days) */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">90+ Days Critical</CardTitle>
                    <AlertTriangle className="h-4 w-4 text-rose-500" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
                    ${parseFloat(apSummary?.critical_90_plus || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Requires immediate vendor management
                  </p>
                </CardContent>
              </Card>

              {/* Paid This Month */}
              <Card className="border border-border/60 shadow-sm bg-card">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-medium text-muted-foreground">Paid This Month</CardTitle>
                    <ArrowDownRight className="h-4 w-4 text-emerald-500" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    ${parseFloat(apSummary?.paid_this_month || "0").toFixed(2)}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    <span className="font-semibold text-foreground">{apSummary?.bill_counts?.paid_this_month || 0}</span> bills settled
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Sub-tab Navigation and Filter Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-1.5 p-1 bg-muted/40 rounded-lg border border-border/60 w-fit">
                <button
                  onClick={() => setApSubTab("bills")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    apSubTab === "bills"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Vendor Bills ({apBills.length})
                </button>
                <button
                  onClick={() => setApSubTab("aging")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    apSubTab === "aging"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Aging Report ({apAging?.vendors?.length || 0} Vendors)
                </button>
              </div>

              {apSubTab === "bills" && (
                <div className="flex items-center gap-2">
                  <div className="relative w-48 sm:w-60">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search vendor or bill..."
                      value={apSearchQuery}
                      onChange={(e) => setApSearchQuery(e.target.value)}
                      className="pl-8 text-xs h-8"
                    />
                  </div>

                  <Select value={apStatusFilter} onValueChange={setApStatusFilter}>
                    <SelectTrigger className="w-32 h-8 text-xs">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Bills</SelectItem>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="partial">Partially Paid</SelectItem>
                      <SelectItem value="overdue">Overdue Only</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* VIEW 1: VENDOR BILLS TABLE */}
            {apSubTab === "bills" && (
              <Card className="border border-border/60 shadow-sm overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 text-[11px] uppercase tracking-wider">
                      <TableHead className="w-[120px]">Bill #</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Bill Date</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Original</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Balance Due</TableHead>
                      <TableHead>Aging</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>GL Posting</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {apLoading ? (
                      <TableRow>
                        <TableCell colSpan={11} className="py-12 text-center text-muted-foreground">
                          <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                          <p className="text-xs">Loading Accounts Payable bills...</p>
                        </TableCell>
                      </TableRow>
                    ) : apBills.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={11} className="py-12 text-center text-muted-foreground">
                          <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-40" />
                          <p className="text-sm font-medium text-foreground">No Payables Found</p>
                          <p className="text-xs mt-1">No vendor bills match the current filters.</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      apBills.map((b: any) => {
                        const bal = parseFloat(b.balance_due || "0");
                        return (
                          <TableRow key={b.id} className="hover:bg-muted/20 text-xs transition-colors">
                            <TableCell className="font-mono font-bold text-foreground">
                              {b.bill_number}
                              {b.purchase_order_id && (
                                <div className="text-[10px] text-muted-foreground font-normal">
                                  PO #{b.purchase_order_id}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="font-medium text-foreground">
                              {b.vendor_name}
                            </TableCell>
                            <TableCell className="text-muted-foreground font-mono text-[11px]">
                              {b.bill_date}
                            </TableCell>
                            <TableCell className="font-mono text-[11px]">
                              {b.due_date}
                              {b.is_overdue && (
                                <span className="block text-[10px] font-semibold text-rose-500">
                                  {b.days_overdue}d overdue
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right font-medium">
                              ${parseFloat(b.total_amount).toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-emerald-600 dark:text-emerald-400">
                              ${parseFloat(b.amount_paid || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right font-bold text-foreground">
                              ${bal.toFixed(2)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={`text-[10px] font-mono capitalize ${
                                  b.aging_bucket === "current"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                    : b.aging_bucket === "1_30"
                                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 font-semibold"
                                }`}
                              >
                                {b.aging_bucket_label}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  b.status === "paid"
                                    ? "default"
                                    : b.status === "partial"
                                    ? "secondary"
                                    : "outline"
                                }
                                className={`text-[10px] capitalize font-semibold ${
                                  b.status === "paid"
                                    ? "bg-emerald-600 text-white hover:bg-emerald-600"
                                    : b.status === "partial"
                                    ? "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30"
                                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                                }`}
                              >
                                {b.status === "partial" ? "Partially Paid" : b.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {b.is_posted_to_gl ? (
                                <Badge variant="secondary" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                                  <CheckCheck className="h-3 w-3 mr-1" />
                                  {b.journal_entry_number || "Posted"}
                                </Badge>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handlePostBillToAP(b.id)}
                                  disabled={postingBillId === b.id}
                                  className="h-6 text-[10px] px-2 gap-1 border-primary/40 text-primary hover:bg-primary/10"
                                >
                                  {postingBillId === b.id ? (
                                    <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                                  ) : (
                                    <FilePlus2 className="h-2.5 w-2.5" />
                                  )}
                                  Post to GL
                                </Button>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {bal > 0 && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleOpenApPaymentModal(b)}
                                    className="h-6 text-[10px] px-2 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                  >
                                    <BadgeDollarSign className="h-2.5 w-2.5" />
                                    Pay
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleOpenVendorStatement(b.vendor_id)}
                                  className="h-6 text-[10px] px-2 gap-1 text-muted-foreground hover:text-foreground"
                                >
                                  <ReceiptText className="h-2.5 w-2.5" />
                                  Statement
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </Card>
            )}

            {/* VIEW 2: AGING REPORT BREAKDOWN */}
            {apSubTab === "aging" && (
              <Card className="border border-border/60 shadow-sm overflow-hidden">
                <CardHeader className="p-4 border-b border-border/60 bg-muted/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold text-foreground">
                        Payables Aging Breakdown (As of {apAging?.as_of_date || "Today"})
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        Deterministic breakdown of vendor obligations categorized by contract due dates.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>

                {/* Aging Total Bar */}
                {(() => {
                  const total = parseFloat(apSummary?.total_payables || "0");
                  const current = parseFloat(apSummary?.aging_buckets?.current || "0");
                  const d1_30 = parseFloat(apSummary?.aging_buckets?.days_1_30 || "0");
                  const d31_60 = parseFloat(apSummary?.aging_buckets?.days_31_60 || "0");
                  const d61_90 = parseFloat(apSummary?.aging_buckets?.days_61_90 || "0");
                  const d90_plus = parseFloat(apSummary?.aging_buckets?.days_90_plus || "0");

                  return (
                    <div className="p-4 border-b border-border/60 bg-card">
                      <div className="text-xs text-muted-foreground mb-2 flex items-center justify-between">
                        <span>Aging Distribution (% of Total ${total.toFixed(2)})</span>
                        <span className="font-mono text-foreground font-semibold">
                          Overdue: ${parseFloat(apSummary?.overdue_balance || "0").toFixed(2)}
                        </span>
                      </div>
                      <div className="h-3 w-full bg-muted rounded-full overflow-hidden flex">
                        {total > 0 ? (
                          <>
                            <div style={{ width: `${(current / total) * 100}%` }} className="bg-emerald-500" title={`Current: $${current.toFixed(2)}`} />
                            <div style={{ width: `${(d1_30 / total) * 100}%` }} className="bg-sky-500" title={`1–30 Days: $${d1_30.toFixed(2)}`} />
                            <div style={{ width: `${(d31_60 / total) * 100}%` }} className="bg-amber-500" title={`31–60 Days: $${d31_60.toFixed(2)}`} />
                            <div style={{ width: `${(d61_90 / total) * 100}%` }} className="bg-orange-500" title={`61–90 Days: $${d61_90.toFixed(2)}`} />
                            <div style={{ width: `${(d90_plus / total) * 100}%` }} className="bg-rose-500" title={`90+ Days: $${d90_plus.toFixed(2)}`} />
                          </>
                        ) : (
                          <div className="w-full bg-emerald-500/20 text-[9px] text-center text-muted-foreground flex items-center justify-center">
                            Zero outstanding payables
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Vendor-by-Vendor Aging Table */}
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 text-[11px] uppercase tracking-wider">
                      <TableHead>Vendor</TableHead>
                      <TableHead>Terms</TableHead>
                      <TableHead className="text-right">Total Balance</TableHead>
                      <TableHead className="text-right text-emerald-600 dark:text-emerald-400">Current</TableHead>
                      <TableHead className="text-right text-sky-600 dark:text-sky-400">1–30 Days</TableHead>
                      <TableHead className="text-right text-amber-600 dark:text-amber-400">31–60 Days</TableHead>
                      <TableHead className="text-right text-orange-600 dark:text-orange-400">61–90 Days</TableHead>
                      <TableHead className="text-right text-rose-600 dark:text-rose-400">90+ Days</TableHead>
                      <TableHead className="text-right">Overdue</TableHead>
                      <TableHead className="text-right">Statement</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!apAging?.vendors || apAging.vendors.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="py-8 text-center text-muted-foreground text-xs">
                          No open balances found for any vendor.
                        </TableCell>
                      </TableRow>
                    ) : (
                      apAging.vendors.map((v: any) => {
                        const overdue = parseFloat(v.overdue_balance || "0");
                        return (
                          <TableRow key={v.vendor_id} className="hover:bg-muted/20 text-xs transition-colors">
                            <TableCell className="font-semibold text-foreground">
                              {v.vendor_name}
                              <div className="text-[10px] text-muted-foreground font-normal">
                                {v.category || "Supplier"}
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground text-[11px]">
                              {v.payment_terms}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right font-bold text-foreground">
                              ${parseFloat(v.total_balance || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-emerald-600 dark:text-emerald-400">
                              ${parseFloat(v.current || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-sky-600 dark:text-sky-400">
                              ${parseFloat(v.days_1_30 || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-amber-600 dark:text-amber-400">
                              ${parseFloat(v.days_31_60 || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-orange-600 dark:text-orange-400">
                              ${parseFloat(v.days_61_90 || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right text-rose-600 dark:text-rose-400 font-semibold">
                              ${parseFloat(v.days_90_plus || "0").toFixed(2)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-right">
                              <span className={overdue > 0 ? "font-bold text-amber-600 dark:text-amber-400" : "text-muted-foreground"}>
                                ${overdue.toFixed(2)}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenVendorStatement(v.vendor_id)}
                                  className="h-7 text-[11px] px-2.5 gap-1"
                                >
                                  <ReceiptText className="h-3 w-3" />
                                  View Statement
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </Card>
            )}
          </div>
        )}

        {/* TAB 11: SALES-TO-ACCOUNTING */}
        {activeTab === "sales" && (
          <div className="space-y-6">
            {/* Header info */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Sales-to-Accounting Subledger
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Synchronizes sales orders, customer invoices, revenue recognition, and output tax into the Double-Entry Engine & General Ledger.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={fetchSalesData}
                  disabled={salesLoading}
                  className="gap-1.5 shadow-sm"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${salesLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <Card className="border border-border/60 bg-card/60 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium flex items-center justify-between">
                    <span>Total Sales Invoices</span>
                    <ShoppingCart className="h-4 w-4 text-primary opacity-80" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight">
                    ${(salesSummary?.total_invoices_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{salesSummary?.total_invoices_count || 0}</span> total orders created
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-emerald-500/20 bg-emerald-500/5 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
                    <span>Posted to GL</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300">
                    ${(salesSummary?.posted_invoices_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">{salesSummary?.posted_invoices_count || 0}</span> invoices recognized
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-amber-500/20 bg-amber-500/5 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center justify-between">
                    <span>Unposted Invoices</span>
                    <Clock className="h-4 w-4 text-amber-500" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight text-amber-700 dark:text-amber-300">
                    ${(salesSummary?.unposted_invoices_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-amber-600/80 dark:text-amber-400/80">
                    <span className="font-semibold text-amber-700 dark:text-amber-300">{salesSummary?.unposted_invoices_count || 0}</span> awaiting posting
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-purple-500/20 bg-purple-500/5 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium text-purple-600 dark:text-purple-400 flex items-center justify-between">
                    <span>GL Sales Revenue</span>
                    <BookText className="h-4 w-4 text-purple-500" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight text-purple-700 dark:text-purple-300">
                    ${(salesSummary?.gl_sales_revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-purple-600/80 dark:text-purple-400/80">
                    Credit balance in Account 4010
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-blue-500/20 bg-blue-500/5 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium text-blue-600 dark:text-blue-400 flex items-center justify-between">
                    <span>GL Sales Tax</span>
                    <Scale className="h-4 w-4 text-blue-500" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight text-blue-700 dark:text-blue-300">
                    ${(salesSummary?.gl_tax_payable || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-blue-600/80 dark:text-blue-400/80">
                    Tax liability in Account 2200
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Filter Bar */}
            <Card className="border border-border/60">
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row items-center gap-3">
                  <div className="relative flex-1 w-full">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by invoice number, order #, or customer name..."
                      value={salesSearchQuery}
                      onChange={(e) => setSalesSearchQuery(e.target.value)}
                      className="pl-9 h-9"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto">
                    <Select value={salesStatusFilter} onValueChange={setSalesStatusFilter}>
                      <SelectTrigger className="w-[150px] h-9">
                        <SelectValue placeholder="Order Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="partial">Partially Paid</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={salesPostedFilter} onValueChange={setSalesPostedFilter}>
                      <SelectTrigger className="w-[160px] h-9">
                        <SelectValue placeholder="Accounting Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Posting States</SelectItem>
                        <SelectItem value="posted">Posted to GL</SelectItem>
                        <SelectItem value="unposted">Not Posted</SelectItem>
                        <SelectItem value="reversed">Reversed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Invoices Table */}
            <Card className="border border-border/60">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="font-semibold text-xs">Invoice #</TableHead>
                      <TableHead className="font-semibold text-xs">Sales Order</TableHead>
                      <TableHead className="font-semibold text-xs">Customer</TableHead>
                      <TableHead className="font-semibold text-xs">Invoice Date</TableHead>
                      <TableHead className="font-semibold text-xs">Due Date</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Total Amount</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Paid</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Balance Due</TableHead>
                      <TableHead className="font-semibold text-xs text-center">Order Status</TableHead>
                      <TableHead className="font-semibold text-xs text-center">Accounting Status</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {salesLoading ? (
                      <TableRow>
                        <TableCell colSpan={11} className="h-32 text-center text-muted-foreground">
                          <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                          Loading Sales Invoices...
                        </TableCell>
                      </TableRow>
                    ) : salesInvoices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={11} className="h-32 text-center text-muted-foreground">
                          No sales invoices found matching the selected filters.
                        </TableCell>
                      </TableRow>
                    ) : (
                      salesInvoices.map((inv) => {
                        return (
                          <TableRow key={inv.id} className="hover:bg-muted/30">
                            <TableCell className="font-mono font-semibold text-xs text-primary">
                              {inv.invoice_number}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {inv.sales_order_number}
                            </TableCell>
                            <TableCell className="font-medium text-xs">
                              {inv.customer_name}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {inv.invoice_date}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {inv.due_date || "-"}
                            </TableCell>
                            <TableCell className="text-xs text-right font-medium">
                              ${inv.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="text-xs text-right text-muted-foreground">
                              ${inv.amount_paid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="text-xs text-right font-semibold">
                              ${inv.balance_due.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge
                                variant="outline"
                                className={`text-[10px] uppercase font-semibold capitalize ${
                                  inv.status === "paid"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                    : inv.status === "partial"
                                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30"
                                    : inv.status === "cancelled"
                                    ? "bg-slate-500/10 text-slate-500 border-slate-500/30"
                                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                                }`}
                              >
                                {inv.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              {inv.accounting_status === "posted" ? (
                                <Badge className="text-[10px] font-mono bg-emerald-600 hover:bg-emerald-700 text-white gap-1 shadow-sm">
                                  <CheckCircle2 className="h-3 w-3" />
                                  {inv.journal_entry?.entry_number || "POSTED"}
                                </Badge>
                              ) : inv.accounting_status === "reversed" ? (
                                <Badge variant="outline" className="text-[10px] font-mono text-rose-600 border-rose-300 bg-rose-50 dark:bg-rose-950/20 gap-1">
                                  <Undo2 className="h-3 w-3" />
                                  REVERSED
                                </Badge>
                              ) : inv.accounting_status === "cancelled" ? (
                                <Badge variant="secondary" className="text-[10px]">
                                  CANCELLED
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] font-mono text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-950/20 gap-1">
                                  <Clock className="h-3 w-3" />
                                  NOT POSTED
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                {inv.accounting_status === "not_posted" && inv.status !== "cancelled" ? (
                                  <Button
                                    size="sm"
                                    onClick={() => handleOpenPreview(inv)}
                                    className="h-7 text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    Preview & Post
                                  </Button>
                                ) : inv.accounting_status === "posted" ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleOpenReverse(inv)}
                                    className="h-7 text-xs gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                                  >
                                    <Undo2 className="h-3 w-3" />
                                    Reverse
                                  </Button>
                                ) : null}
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
          </div>
        )}

        {/* Blueprint #13 — Purchase-to-Accounting Tab */}
        {activeTab === "purchases" && (
          <div className="space-y-6">
            {/* Header info */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-primary" />
                  Purchase-to-Accounting Subledger
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Synchronizes vendor bills, procurement costs, raw materials inventory/expense, and input tax into the Double-Entry Engine & General Ledger.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={fetchPurchasesData}
                  disabled={purchasesLoading}
                  className="gap-1.5 shadow-sm"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${purchasesLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <Card className="border border-border/60 bg-card/60 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium flex items-center justify-between">
                    <span>Total Purchase Bills</span>
                    <ReceiptText className="h-4 w-4 text-primary opacity-80" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight">
                    ${(purchasesSummary?.total_bills_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{purchasesSummary?.total_bills_count || 0}</span> total bills created
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-emerald-500/20 bg-emerald-500/5 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
                    <span>Posted to GL</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300">
                    ${(purchasesSummary?.posted_bills_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">{purchasesSummary?.posted_bills_count || 0}</span> bills recognized
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-amber-500/20 bg-amber-500/5 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center justify-between">
                    <span>Unposted Bills</span>
                    <Clock className="h-4 w-4 text-amber-500" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight text-amber-700 dark:text-amber-300">
                    ${(purchasesSummary?.unposted_bills_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-amber-600/80 dark:text-amber-400/80">
                    <span className="font-semibold text-amber-700 dark:text-amber-300">{purchasesSummary?.unposted_bills_count || 0}</span> awaiting posting
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-rose-500/20 bg-rose-500/5 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center justify-between">
                    <span>GL Purchase/Expense</span>
                    <Boxes className="h-4 w-4 text-rose-500" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight text-rose-700 dark:text-rose-300">
                    ${(purchasesSummary?.gl_purchase_expense || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-rose-600/80 dark:text-rose-400/80">
                    Balance in Inventory / Expense Account
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-blue-500/20 bg-blue-500/5 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium text-blue-600 dark:text-blue-400 flex items-center justify-between">
                    <span>GL Input Tax</span>
                    <Scale className="h-4 w-4 text-blue-500" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tracking-tight text-blue-700 dark:text-blue-300">
                    ${(purchasesSummary?.gl_input_tax || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-blue-600/80 dark:text-blue-400/80">
                    Tax asset in Account 1310
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Filter Bar */}
            <Card className="border border-border/60">
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row items-center gap-3">
                  <div className="relative flex-1 w-full">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by bill number, PO #, or vendor name..."
                      value={purchasesSearchQuery}
                      onChange={(e) => setPurchasesSearchQuery(e.target.value)}
                      className="pl-9 h-9"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto">
                    <Select value={purchasesStatusFilter} onValueChange={setPurchasesStatusFilter}>
                      <SelectTrigger className="w-[150px] h-9">
                        <SelectValue placeholder="Bill Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="received">Received</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={purchasesPostedFilter} onValueChange={setPurchasesPostedFilter}>
                      <SelectTrigger className="w-[160px] h-9">
                        <SelectValue placeholder="Accounting Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Posting States</SelectItem>
                        <SelectItem value="posted">Posted to GL</SelectItem>
                        <SelectItem value="unposted">Not Posted</SelectItem>
                        <SelectItem value="reversed">Reversed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Purchase Bills Table */}
            <Card className="border border-border/60">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="font-semibold text-xs">Bill #</TableHead>
                      <TableHead className="font-semibold text-xs">Purchase Order</TableHead>
                      <TableHead className="font-semibold text-xs">Vendor</TableHead>
                      <TableHead className="font-semibold text-xs">Bill Date</TableHead>
                      <TableHead className="font-semibold text-xs">Due Date</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Total Amount</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Paid</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Balance Due</TableHead>
                      <TableHead className="font-semibold text-xs text-center">Bill Status</TableHead>
                      <TableHead className="font-semibold text-xs text-center">Accounting Status</TableHead>
                      <TableHead className="font-semibold text-xs text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {purchasesLoading ? (
                      <TableRow>
                        <TableCell colSpan={11} className="h-32 text-center text-muted-foreground">
                          <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                          Loading Purchase Bills...
                        </TableCell>
                      </TableRow>
                    ) : purchasesBills.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={11} className="h-32 text-center text-muted-foreground">
                          No purchase bills found matching the selected filters.
                        </TableCell>
                      </TableRow>
                    ) : (
                      purchasesBills.map((bill) => {
                        return (
                          <TableRow key={bill.id} className="hover:bg-muted/30">
                            <TableCell className="font-mono font-semibold text-xs text-primary">
                              {bill.bill_number}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {bill.purchase_order_number || "-"}
                            </TableCell>
                            <TableCell className="font-medium text-xs">
                              {bill.vendor_name}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {bill.bill_date}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {bill.due_date || "-"}
                            </TableCell>
                            <TableCell className="text-xs text-right font-medium">
                              ${bill.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="text-xs text-right text-muted-foreground">
                              ${bill.amount_paid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="text-xs text-right font-semibold">
                              ${bill.balance_due.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge
                                variant="outline"
                                className={`text-[10px] uppercase font-semibold capitalize ${
                                  bill.status === "paid"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                    : bill.status === "received" || bill.status === "approved"
                                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30"
                                    : bill.status === "cancelled"
                                    ? "bg-slate-500/10 text-slate-500 border-slate-500/30"
                                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                                }`}
                              >
                                {bill.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              {bill.accounting_status === "posted" ? (
                                <Badge className="text-[10px] font-mono bg-emerald-600 hover:bg-emerald-700 text-white gap-1 shadow-sm">
                                  <CheckCircle2 className="h-3 w-3" />
                                  {bill.journal_entry?.entry_number || "POSTED"}
                                </Badge>
                              ) : bill.accounting_status === "reversed" ? (
                                <Badge variant="outline" className="text-[10px] font-mono text-rose-600 border-rose-300 bg-rose-50 dark:bg-rose-950/20 gap-1">
                                  <Undo2 className="h-3 w-3" />
                                  REVERSED
                                </Badge>
                              ) : bill.accounting_status === "cancelled" ? (
                                <Badge variant="secondary" className="text-[10px]">
                                  CANCELLED
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] font-mono text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-950/20 gap-1">
                                  <Clock className="h-3 w-3" />
                                  NOT POSTED
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                {bill.accounting_status === "not_posted" && bill.status !== "cancelled" ? (
                                  <Button
                                    size="sm"
                                    onClick={() => handleOpenPurchasePreview(bill)}
                                    className="h-7 text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    Preview & Post
                                  </Button>
                                ) : bill.accounting_status === "posted" ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleOpenPurchaseReverse(bill)}
                                    className="h-7 text-xs gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                                  >
                                    <Undo2 className="h-3 w-3" />
                                    Reverse
                                  </Button>
                                ) : null}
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
          </div>
        )}

        {/* TAB 13: INVENTORY-TO-ACCOUNTING */}
        {activeTab === "inventory" && (
          <div className="space-y-6">
            {/* Header & Revalue Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-4 rounded-xl border border-border/60 shadow-xs">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                  <Boxes className="h-5 w-5 text-primary" />
                  Inventory-to-Accounting Subledger
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Synchronizes warehouse receipts, production consumption, adjustments, scrap write-offs, and revaluations directly to the General Ledger.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsRevaluationModalOpen(true)}
                  className="gap-1.5 text-xs h-8"
                >
                  <Scale className="h-3.5 w-3.5 text-primary" />
                  Revalue Inventory
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => fetchInventoryData()}
                  disabled={inventoryLoading}
                  className="gap-1.5 text-xs h-8"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${inventoryLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>GL Total Inventory Value</span>
                    <Boxes className="h-4 w-4 text-emerald-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono tracking-tight text-foreground">
                    ${(inventorySummary?.total_inventory_gl_value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1 flex gap-2">
                    <span>Raw: ${(inventorySummary?.raw_materials_gl_value || 0).toFixed(2)}</span>
                    <span>•</span>
                    <span>FG: ${(inventorySummary?.finished_goods_gl_value || 0).toFixed(2)}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>Stock Movements</span>
                    <History className="h-4 w-4 text-blue-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono tracking-tight text-foreground">
                    {inventorySummary?.total_movements_count || 0}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {inventorySummary?.posted_movements_count || 0} movements posted to GL
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>Pending Accounting</span>
                    <Clock className="h-4 w-4 text-amber-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono tracking-tight text-amber-600 dark:text-amber-400">
                    {inventorySummary?.pending_movements_count || 0}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Awaiting accounting journal generation
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>Variance / Adjustments</span>
                    <Scale className="h-4 w-4 text-purple-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono tracking-tight text-foreground">
                    ${(inventorySummary?.net_adjustment_expense || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    GL Account 5090 (Net shrinkage/gain)
                  </p>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>Valuation Policy</span>
                    <Shield className="h-4 w-4 text-primary" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-lg font-bold font-mono tracking-tight text-foreground uppercase mt-1">
                    {inventorySummary?.policy?.costing_method || "FIFO"}
                  </div>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Perpetual Accounting Active
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Filter Bar */}
            <Card className="border border-border/60">
              <div className="p-3 flex flex-col md:flex-row items-center justify-between gap-3 bg-muted/20">
                <div className="flex items-center gap-2 w-full md:w-auto flex-1">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search by item, warehouse, reference..."
                      value={inventorySearchQuery}
                      onChange={(e) => setInventorySearchQuery(e.target.value)}
                      className="pl-8 h-8 text-xs bg-background"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <Select value={inventoryTypeFilter} onValueChange={setInventoryTypeFilter}>
                    <SelectTrigger className="h-8 text-xs w-[140px] bg-background">
                      <SelectValue placeholder="All Movement Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Movement Types</SelectItem>
                      <SelectItem value="IN">Stock In (Receipt)</SelectItem>
                      <SelectItem value="OUT">Stock Out (Issue)</SelectItem>
                      <SelectItem value="ADJUST">Adjustment</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={inventoryStatusFilter} onValueChange={setInventoryStatusFilter}>
                    <SelectTrigger className="h-8 text-xs w-[150px] bg-background">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="pending">Pending Posting</SelectItem>
                      <SelectItem value="posted">Posted to GL</SelectItem>
                      <SelectItem value="not_required">Not Required</SelectItem>
                      <SelectItem value="reversed">Reversed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Table of Stock Movements */}
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="text-xs">ID & Date</TableHead>
                      <TableHead className="text-xs">Type</TableHead>
                      <TableHead className="text-xs">Item & Category</TableHead>
                      <TableHead className="text-xs">Warehouse</TableHead>
                      <TableHead className="text-xs text-right">Quantity</TableHead>
                      <TableHead className="text-xs text-right">Unit Cost</TableHead>
                      <TableHead className="text-xs text-right">Total Valuation</TableHead>
                      <TableHead className="text-xs">Accounting Status</TableHead>
                      <TableHead className="text-xs">GL Journal Entry</TableHead>
                      <TableHead className="text-xs text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inventoryLoading ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-8 text-muted-foreground text-xs">
                          <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                          Loading inventory movements...
                        </TableCell>
                      </TableRow>
                    ) : inventoryMovements.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-8 text-muted-foreground text-xs">
                          No inventory stock movements found matching filter criteria.
                        </TableCell>
                      </TableRow>
                    ) : (
                      inventoryMovements.map((mov) => {
                        const isPosted = mov.accounting_status === "posted";
                        const isPending = mov.accounting_status === "pending";
                        const isNotRequired = mov.accounting_status === "not_required";
                        const isReversed = mov.accounting_status === "reversed";

                        return (
                          <TableRow key={mov.id} className="hover:bg-muted/30">
                            <TableCell className="text-xs font-mono">
                              <span className="font-semibold text-primary">#{mov.id}</span>
                              <span className="block text-[10px] text-muted-foreground">
                                {mov.created_at ? new Date(mov.created_at).toLocaleDateString() : ""}
                              </span>
                            </TableCell>

                            <TableCell className="text-xs">
                              {mov.movement_type === "IN" ? (
                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] gap-1 font-mono">
                                  <ArrowDownRight className="h-3 w-3" /> IN
                                </Badge>
                              ) : mov.movement_type === "OUT" ? (
                                <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-[10px] gap-1 font-mono">
                                  <ArrowUpRight className="h-3 w-3" /> OUT
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-[10px] gap-1 font-mono">
                                  <Scale className="h-3 w-3" /> ADJUST
                                </Badge>
                              )}
                              <span className="block text-[10px] text-muted-foreground capitalize mt-0.5">
                                {mov.event_subtype ? mov.event_subtype.replace("_", " ") : mov.reference}
                              </span>
                            </TableCell>

                            <TableCell className="text-xs">
                              <span className="font-semibold text-foreground">{mov.item_name}</span>
                              <span className="block text-[10px] text-muted-foreground capitalize">
                                {mov.item_category ? mov.item_category.replace("_", " ") : "Item"}
                              </span>
                            </TableCell>

                            <TableCell className="text-xs text-muted-foreground">
                              {mov.warehouse_name}
                            </TableCell>

                            <TableCell className="text-xs font-mono text-right font-medium">
                              {mov.quantity > 0 ? `+${mov.quantity}` : mov.quantity} {mov.unit}
                            </TableCell>

                            <TableCell className="text-xs font-mono text-right text-muted-foreground">
                              ${(mov.unit_cost || 0).toFixed(2)}
                            </TableCell>

                            <TableCell className="text-xs font-mono text-right font-semibold text-foreground">
                              ${(mov.valuation_amount || 0).toFixed(2)}
                            </TableCell>

                            <TableCell className="text-xs">
                              {isPosted ? (
                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] gap-1">
                                  <CheckCircle2 className="h-3 w-3" /> Posted
                                </Badge>
                              ) : isPending ? (
                                <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px] gap-1">
                                  <Clock className="h-3 w-3" /> Pending
                                </Badge>
                              ) : isReversed ? (
                                <Badge variant="outline" className="bg-rose-500/10 text-rose-600 border-rose-500/20 text-[10px] gap-1">
                                  <Undo2 className="h-3 w-3" /> Reversed
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-muted text-muted-foreground border-border text-[10px]">
                                  Not Required
                                </Badge>
                              )}
                            </TableCell>

                            <TableCell className="text-xs font-mono">
                              {mov.journal_entry_number ? (
                                <span className="font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded text-[11px]">
                                  {mov.journal_entry_number}
                                </span>
                              ) : (
                                <span className="text-muted-foreground text-[11px]">—</span>
                              )}
                            </TableCell>

                            <TableCell className="text-xs text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {isPending ? (
                                  <Button
                                    size="sm"
                                    onClick={() => handleOpenInventoryPreview(mov)}
                                    className="h-7 text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    Preview & Post
                                  </Button>
                                ) : isPosted ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleOpenInventoryReverse(mov)}
                                    className="h-7 text-xs gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                                  >
                                    <Undo2 className="h-3 w-3" />
                                    Reverse
                                  </Button>
                                ) : (
                                  <span className="text-[11px] text-muted-foreground">—</span>
                                )}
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
          </div>
        )}

        {/* TAB 12: MANUFACTURING-TO-ACCOUNTING SUBLEDGER */}
        {activeTab === "manufacturing" && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-4 rounded-xl border border-border/60 shadow-xs">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                  <Factory className="h-5 w-5 text-primary" />
                  Manufacturing-to-Accounting Subledger
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Converts production orders, raw material consumption, direct labor, and overhead into WIP & Finished Goods GL postings via Section #14 valuation and #8 Double-Entry engine.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => fetchManufacturingData()}
                  disabled={mfgLoading}
                  className="gap-1.5 text-xs h-8"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${mfgLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>GL WIP Balance</span>
                    <Factory className="h-4 w-4 text-amber-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono tracking-tight text-foreground">
                    ${(mfgSummary?.total_wip_gl_value || mfgSummary?.active_wip_balance || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                    <span className="text-amber-600 dark:text-amber-400 font-medium">Account 1220</span>
                    <span>• Active WIP</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>Finished Goods Output</span>
                    <Boxes className="h-4 w-4 text-emerald-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono tracking-tight text-foreground">
                    ${(mfgSummary?.finished_goods_gl_value || mfgSummary?.finished_goods_value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">Account 1230</span>
                    <span>• Completed stock</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>Production Orders</span>
                    <Layers className="h-4 w-4 text-blue-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono tracking-tight text-foreground">
                    {mfgSummary?.total_orders || mfgSummary?.total_orders_count || 0}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1 flex gap-2">
                    <span>In-Prog: {mfgSummary?.in_progress_orders || 0}</span>
                    <span>•</span>
                    <span>Done: {mfgSummary?.completed_orders || 0}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>Pending Postings</span>
                    <AlertCircle className="h-4 w-4 text-rose-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono tracking-tight text-foreground">
                    {mfgSummary?.pending_accounting_orders || mfgSummary?.pending_accounting_count || 0}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    <span>Requiring GL integration</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-xs bg-card/60">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                    <span>Total Cost Posted</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold font-mono tracking-tight text-foreground">
                    ${(mfgSummary?.total_production_cost_posted || mfgSummary?.total_scrap_value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    <span>Recognized manufacturing cost</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Filter & Search Bar */}
            <Card className="border border-border/60 shadow-xs">
              <CardContent className="p-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="flex flex-1 items-center gap-2">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        placeholder="Search production orders or products..."
                        value={mfgSearchQuery}
                        onChange={(e) => setMfgSearchQuery(e.target.value)}
                        className="pl-8 h-8 text-xs bg-background"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <Label className="text-xs text-muted-foreground whitespace-nowrap">Production:</Label>
                      <Select value={mfgStatusFilter} onValueChange={setMfgStatusFilter}>
                        <SelectTrigger className="h-8 text-xs w-[130px]">
                          <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                          <SelectItem value="draft">Draft</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Label className="text-xs text-muted-foreground whitespace-nowrap">Accounting:</Label>
                      <Select value={mfgAccountingStatusFilter} onValueChange={setMfgAccountingStatusFilter}>
                        <SelectTrigger className="h-8 text-xs w-[140px]">
                          <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Accounting</SelectItem>
                          <SelectItem value="pending">Pending GL</SelectItem>
                          <SelectItem value="posted">Posted to GL</SelectItem>
                          <SelectItem value="not_applicable">Not Applicable</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Orders Table */}
            <Card className="border border-border/60 shadow-xs">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="text-xs font-semibold">Order / Reference</TableHead>
                      <TableHead className="text-xs font-semibold">Product</TableHead>
                      <TableHead className="text-xs font-semibold text-center">Status</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Target / Done</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Material Cost</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Labor / Overhead</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Total Cost</TableHead>
                      <TableHead className="text-xs font-semibold text-right">FG Value</TableHead>
                      <TableHead className="text-xs font-semibold text-center">Accounting Status</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mfgLoading ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-10 text-muted-foreground">
                          <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                          <p className="text-xs">Loading manufacturing accounting data...</p>
                        </TableCell>
                      </TableRow>
                    ) : (Array.isArray(mfgOrders) ? mfgOrders : ((mfgOrders as any)?.results || [])).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-10 text-muted-foreground text-xs">
                          No production orders matching filters.
                        </TableCell>
                      </TableRow>
                    ) : (
                      (Array.isArray(mfgOrders) ? mfgOrders : ((mfgOrders as any)?.results || [])).map((order: any) => {
                        const isPosted = order.has_posted_accounting;
                        const isPending = order.requires_accounting;

                        return (
                          <TableRow key={order.id} className="hover:bg-muted/20">
                            <TableCell className="text-xs">
                              <span className="font-mono font-semibold text-primary block">
                                {order.order_number}
                              </span>
                              <span className="text-[10px] text-muted-foreground block">
                                {order.created_at ? new Date(order.created_at).toLocaleDateString() : ""}
                              </span>
                            </TableCell>

                            <TableCell className="text-xs">
                              <span className="font-medium text-foreground block truncate max-w-[160px]">
                                {order.product_name}
                              </span>
                              <span className="text-[10px] font-mono text-muted-foreground">
                                {order.product_sku || `ID: ${order.product_id}`}
                              </span>
                            </TableCell>

                            <TableCell className="text-xs text-center">
                              <Badge
                                variant="outline"
                                className={`text-[10px] capitalize ${
                                  order.status === "completed"
                                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                    : order.status === "in_progress"
                                    ? "bg-blue-500/10 text-blue-600 border-blue-500/20"
                                    : order.status === "closed"
                                    ? "bg-gray-500/10 text-gray-600 border-gray-500/20"
                                    : "bg-amber-500/10 text-amber-600 border-amber-500/20"
                                }`}
                              >
                                {order.status?.replace("_", " ")}
                              </Badge>
                            </TableCell>

                            <TableCell className="text-xs font-mono text-right">
                              <span className="font-semibold text-foreground">{order.completed_quantity}</span>
                              <span className="text-muted-foreground"> / {order.target_quantity}</span>
                            </TableCell>

                            <TableCell className="text-xs font-mono text-right">
                              ${(order.material_cost || 0).toFixed(2)}
                            </TableCell>

                            <TableCell className="text-xs font-mono text-right text-muted-foreground">
                              <span>${((order.labor_cost || 0) + (order.overhead_cost || 0)).toFixed(2)}</span>
                            </TableCell>

                            <TableCell className="text-xs font-mono text-right font-medium text-foreground">
                              ${(order.total_production_cost || 0).toFixed(2)}
                            </TableCell>

                            <TableCell className="text-xs font-mono text-right font-semibold text-emerald-600 dark:text-emerald-400">
                              ${(order.finished_goods_cost || 0).toFixed(2)}
                            </TableCell>

                            <TableCell className="text-xs text-center">
                              {isPosted ? (
                                <div className="inline-flex flex-col items-center">
                                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] gap-1">
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                    Posted to GL
                                  </Badge>
                                  {order.accounting_journal_number && (
                                    <span className="text-[10px] font-mono text-primary font-medium mt-0.5">
                                      {order.accounting_journal_number}
                                    </span>
                                  )}
                                </div>
                              ) : isPending ? (
                                <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] gap-1">
                                  <Clock className="h-2.5 w-2.5" />
                                  Pending GL
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="text-[10px] text-muted-foreground">
                                  Not Applicable
                                </Badge>
                              )}
                            </TableCell>

                            <TableCell className="text-xs text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {isPending ? (
                                  <Button
                                    size="sm"
                                    onClick={() => handleOpenMfgPreview(order)}
                                    className="h-7 text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    Preview & Post
                                  </Button>
                                ) : isPosted ? (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleOpenMfgVariance(order)}
                                      className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                                      title="Post manufacturing variance adjustment"
                                    >
                                      <Scale className="h-3 w-3" />
                                      Variance
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleOpenMfgReverse(order)}
                                      className="h-7 text-xs gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                                    >
                                      <Undo2 className="h-3 w-3" />
                                      Reverse
                                    </Button>
                                  </>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleOpenMfgPreview(order)}
                                    className="h-7 text-xs gap-1 text-muted-foreground"
                                  >
                                    <BookOpen className="h-3 w-3" />
                                    Inspect
                                  </Button>
                                )}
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
          </div>
        )}

        {/* TAB 13: EXPENSES SUBLEDGER */}
        {activeTab === "expenses" && (
          <div className="space-y-6">
            {/* Header & Quick Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-4 rounded-xl border border-border/60 shadow-xs">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-primary" />
                  Expenses Subledger & Operational Spend
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Track employee reimbursements and direct vendor expenses with approval workflows, receipt verification, and automated double-entry GL posting.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSeedDefaultCategories}
                  className="gap-1.5 text-xs h-8"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Seed Categories
                </Button>
                <Button
                  size="sm"
                  onClick={handleOpenCreateExpense}
                  className="gap-1.5 text-xs h-8 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Record Expense
                </Button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <Card className="border border-border/60 bg-card/60 backdrop-blur-xs">
                <CardContent className="p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Total Expenses</p>
                    <p className="text-xl font-bold mt-0.5">
                      ${Number(expensesSummary?.total_expenses_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {expensesSummary?.total_expenses_count || 0} recorded items
                    </p>
                  </div>
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <Receipt className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 bg-card/60 backdrop-blur-xs">
                <CardContent className="p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-amber-500 uppercase tracking-wider">Pending Approval</p>
                    <p className="text-xl font-bold mt-0.5 text-amber-500">
                      ${Number(expensesSummary?.pending_approval_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {expensesSummary?.pending_approval_count || 0} awaiting review
                    </p>
                  </div>
                  <div className="h-9 w-9 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
                    <Clock className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 bg-card/60 backdrop-blur-xs">
                <CardContent className="p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-blue-500 uppercase tracking-wider">Approved / Unposted</p>
                    <p className="text-xl font-bold mt-0.5 text-blue-500">
                      ${Number(expensesSummary?.approved_unposted_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {expensesSummary?.approved_unposted_count || 0} ready for GL
                    </p>
                  </div>
                  <div className="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 bg-card/60 backdrop-blur-xs">
                <CardContent className="p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-emerald-500 uppercase tracking-wider">Posted to GL</p>
                    <p className="text-xl font-bold mt-0.5 text-emerald-500">
                      ${Number(expensesSummary?.posted_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Tax Recov: ${Number(expensesSummary?.posted_tax_amount || 0).toFixed(2)}
                    </p>
                  </div>
                  <div className="h-9 w-9 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <Landmark className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 bg-card/60 backdrop-blur-xs">
                <CardContent className="p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-purple-500 uppercase tracking-wider">Employee Payables</p>
                    <p className="text-xl font-bold mt-0.5 text-purple-500">
                      ${Number(expensesSummary?.employee_reimbursements_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Reimbursements owed
                    </p>
                  </div>
                  <div className="h-9 w-9 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500">
                    <Users className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Filters Bar */}
            <Card className="border border-border/60 shadow-xs">
              <CardContent className="p-3">
                <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search expense #, title, payee, description..."
                      value={expensesSearchQuery}
                      onChange={(e) => setExpensesSearchQuery(e.target.value)}
                      className="pl-8 h-9 text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Select value={expensesTypeFilter} onValueChange={setExpensesTypeFilter}>
                      <SelectTrigger className="w-[130px] h-9 text-xs">
                        <SelectValue placeholder="Expense Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="employee">Employee</SelectItem>
                        <SelectItem value="vendor">Vendor</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={expensesApprovalFilter} onValueChange={setExpensesApprovalFilter}>
                      <SelectTrigger className="w-[140px] h-9 text-xs">
                        <SelectValue placeholder="Approval Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Approvals</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="submitted">Submitted</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={expensesAccountingFilter} onValueChange={setExpensesAccountingFilter}>
                      <SelectTrigger className="w-[140px] h-9 text-xs">
                        <SelectValue placeholder="Accounting Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Accounting</SelectItem>
                        <SelectItem value="unposted">Unposted</SelectItem>
                        <SelectItem value="posted">Posted to GL</SelectItem>
                        <SelectItem value="reversed">Reversed</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={expensesPaymentSourceFilter} onValueChange={setExpensesPaymentSourceFilter}>
                      <SelectTrigger className="w-[130px] h-9 text-xs">
                        <SelectValue placeholder="Payment Source" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Sources</SelectItem>
                        <SelectItem value="cash">Petty Cash</SelectItem>
                        <SelectItem value="bank">Bank</SelectItem>
                        <SelectItem value="payable">Payable</SelectItem>
                      </SelectContent>
                    </Select>

                    {(expensesSearchQuery || expensesTypeFilter !== "all" || expensesApprovalFilter !== "all" || expensesAccountingFilter !== "all" || expensesPaymentSourceFilter !== "all") && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setExpensesSearchQuery("");
                          setExpensesTypeFilter("all");
                          setExpensesApprovalFilter("all");
                          setExpensesAccountingFilter("all");
                          setExpensesPaymentSourceFilter("all");
                        }}
                        className="h-9 text-xs text-muted-foreground hover:text-foreground"
                      >
                        Reset
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Expenses Subledger Table */}
            <Card className="border border-border/60 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="w-[130px] text-xs font-semibold">Expense #</TableHead>
                      <TableHead className="text-xs font-semibold">Date</TableHead>
                      <TableHead className="text-xs font-semibold">Type & Payee</TableHead>
                      <TableHead className="text-xs font-semibold">Category</TableHead>
                      <TableHead className="text-xs font-semibold">Title / Memo</TableHead>
                      <TableHead className="text-xs font-semibold">Payment Source</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Amount (Net / Tax / Total)</TableHead>
                      <TableHead className="text-xs font-semibold text-center">Approval</TableHead>
                      <TableHead className="text-xs font-semibold text-center">Accounting</TableHead>
                      <TableHead className="text-xs font-semibold text-center">Receipt</TableHead>
                      <TableHead className="w-[160px] text-xs font-semibold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expensesLoading ? (
                      <TableRow>
                        <TableCell colSpan={11} className="h-32 text-center text-muted-foreground text-xs">
                          <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                          Loading expenses subledger...
                        </TableCell>
                      </TableRow>
                    ) : expensesList.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={11} className="h-32 text-center text-muted-foreground text-xs">
                          <Receipt className="h-7 w-7 mx-auto mb-2 text-muted-foreground/40" />
                          No expenses matching criteria. Click "Record Expense" to create one.
                        </TableCell>
                      </TableRow>
                    ) : (
                      expensesList.map((exp: any) => {
                        const isPosted = exp.accounting_status === "posted";
                        const isReversed = exp.accounting_status === "reversed";
                        const isApproved = exp.approval_status === "approved";
                        const isDraft = exp.approval_status === "draft";
                        const isSubmitted = exp.approval_status === "submitted";

                        return (
                          <TableRow key={exp.id} className="hover:bg-muted/30 transition-colors">
                            <TableCell className="font-mono text-xs font-semibold text-primary">
                              <button
                                onClick={() => handleOpenExpenseDetail(exp.id)}
                                className="hover:underline text-left"
                              >
                                {exp.expense_number}
                              </button>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {exp.expense_date}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${exp.expense_type === "employee" ? "bg-purple-500/10 text-purple-600 border-purple-500/20" : "bg-blue-500/10 text-blue-600 border-blue-500/20"}`}>
                                  {exp.expense_type === "employee" ? "Employee" : "Vendor"}
                                </Badge>
                                <span className="font-medium text-foreground truncate max-w-[130px]">
                                  {exp.employee_name || exp.vendor_name || exp.vendor_name_raw || "—"}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-secondary/50">
                                {exp.category_name || "Uncategorized"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs max-w-[200px] truncate" title={exp.title}>
                              <span className="font-medium text-foreground">{exp.title}</span>
                              {exp.description && (
                                <p className="text-[10px] text-muted-foreground truncate">{exp.description}</p>
                              )}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 capitalize">
                                {exp.payment_source === "cash" && "Petty Cash (1030)"}
                                {exp.payment_source === "bank" && "Bank (1010)"}
                                {exp.payment_source === "payable" && (exp.expense_type === "employee" ? "Payroll Reimburse (2100)" : "AP (2010)")}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right text-xs whitespace-nowrap font-mono">
                              <div>
                                <span className="font-bold text-foreground">${Number(exp.total_amount).toFixed(2)}</span>
                              </div>
                              {Number(exp.tax_amount) > 0 && (
                                <div className="text-[10px] text-muted-foreground">
                                  Net ${Number(exp.amount_before_tax).toFixed(2)} + Tax ${Number(exp.tax_amount).toFixed(2)}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="text-center whitespace-nowrap">
                              {exp.approval_status === "approved" ? (
                                <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] px-2">
                                  Approved
                                </Badge>
                              ) : exp.approval_status === "submitted" ? (
                                <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px] px-2">
                                  Submitted
                                </Badge>
                              ) : exp.approval_status === "rejected" ? (
                                <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20 text-[10px] px-2">
                                  Rejected
                                </Badge>
                              ) : exp.approval_status === "cancelled" ? (
                                <Badge className="bg-slate-500/15 text-slate-500 border-slate-500/20 text-[10px] px-2">
                                  Cancelled
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] px-2">
                                  Draft
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-center whitespace-nowrap">
                              {isPosted ? (
                                <div className="flex flex-col items-center">
                                  <Badge className="bg-emerald-600 text-white text-[10px] px-2">
                                    POSTED
                                  </Badge>
                                  {exp.journal_entry_number && (
                                    <span className="text-[9px] text-muted-foreground font-mono mt-0.5">
                                      #{exp.journal_entry_number}
                                    </span>
                                  )}
                                </div>
                              ) : isReversed ? (
                                <div className="flex flex-col items-center">
                                  <Badge className="bg-rose-600 text-white text-[10px] px-2">
                                    REVERSED
                                  </Badge>
                                  {exp.reversal_journal_entry_number && (
                                    <span className="text-[9px] text-muted-foreground font-mono mt-0.5">
                                      #{exp.reversal_journal_entry_number}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <Badge variant="outline" className="text-amber-600 border-amber-300 text-[10px] px-2">
                                  UNPOSTED
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-center whitespace-nowrap">
                              {exp.receipt_url ? (
                                <a
                                  href={exp.receipt_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                                  title="View Receipt"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  Receipt
                                </a>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleOpenReceiptUpload(exp)}
                                  className="h-6 text-[10px] px-1.5 text-muted-foreground hover:text-foreground"
                                >
                                  <Upload className="h-3 w-3 mr-1" />
                                  Attach
                                </Button>
                              )}
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1">
                                {isDraft && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleSubmitExpenseAction(exp.id)}
                                    className="h-7 text-xs px-2 gap-1 bg-primary text-primary-foreground hover:bg-primary/90"
                                  >
                                    Submit
                                  </Button>
                                )}
                                {isSubmitted && (
                                  <>
                                    <Button
                                      size="sm"
                                      onClick={() => handleApproveExpenseAction(exp.id)}
                                      className="h-7 text-xs px-2 gap-1 bg-emerald-600 text-white hover:bg-emerald-700"
                                    >
                                      Approve
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleRejectExpenseAction(exp.id)}
                                      className="h-7 text-xs px-2 text-rose-600 border-rose-200 hover:bg-rose-50"
                                    >
                                      Reject
                                    </Button>
                                  </>
                                )}
                                {isApproved && !isPosted && !isReversed && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleOpenExpensePreview(exp)}
                                    className="h-7 text-xs px-2 gap-1 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
                                  >
                                    <Sparkles className="h-3 w-3" />
                                    Preview & Post
                                  </Button>
                                )}
                                {isPosted && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleOpenExpenseReverse(exp)}
                                    className="h-7 text-xs px-2 gap-1 text-rose-600 border-rose-200 hover:bg-rose-50"
                                  >
                                    <Undo2 className="h-3 w-3" />
                                    Reverse
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleOpenExpenseDetail(exp.id)}
                                  className="h-7 text-xs px-2"
                                >
                                  Details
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
          </div>
        )}

        {/* TAB 15: CASH & BANK (BLUEPRINT #17) */}
        {activeTab === "banking" && (
          <BankingTab
            accounts={accounts}
            currency={settingsForm.default_currency || summary?.default_currency || "USD"}
          />
        )}

        {/* TAB 16: PAYMENTS & ALLOCATIONS (BLUEPRINT #18) */}
        {activeTab === "payments" && (
          <PaymentsTab
            accounts={accounts}
            currency={settingsForm.default_currency || summary?.default_currency || "USD"}
          />
        )}

        {/* TAB 17: TAX LAYER (BLUEPRINT #19) */}
        {activeTab === "taxes" && (
          <TaxesTab
            accounts={accounts}
            currency={settingsForm.default_currency || summary?.default_currency || "USD"}
          />
        )}

        {/* TAB 18: FINANCIAL REPORTS (BLUEPRINT #22) */}
        {activeTab === "reports" && (
          <FinancialReportsTab
            currency={settingsForm.default_currency || summary?.preferences?.default_currency || "USD"}
            onRefreshSummary={fetchData}
          />
        )}

        {/* TAB 19: SETTINGS */}
        {activeTab === "settings" && (
          <div className="space-y-6">
            <Card className="max-w-2xl border border-border/60">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Sliders className="h-5 w-5 text-primary" />
                  Accounting Policies & Defaults
                </CardTitle>
                <CardDescription>
                  Configure core parameters, currency, active period references, and audit locks.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="default_currency">Reporting Currency</Label>
                    <Select
                      value={settingsForm.default_currency}
                      onValueChange={(val) => setSettingsForm({ ...settingsForm, default_currency: val })}
                    >
                      <SelectTrigger id="default_currency">
                        <SelectValue placeholder="Select Currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD ($) - US Dollar</SelectItem>
                        <SelectItem value="EUR">EUR (€) - Euro</SelectItem>
                        <SelectItem value="GBP">GBP (£) - British Pound</SelectItem>
                        <SelectItem value="INR">INR (₹) - Indian Rupee</SelectItem>
                        <SelectItem value="CAD">CAD ($) - Canadian Dollar</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="current_fiscal_year">Current Fiscal Year</Label>
                    <Select
                      value={settingsForm.current_fiscal_year}
                      onValueChange={(val) => setSettingsForm({ ...settingsForm, current_fiscal_year: val })}
                    >
                      <SelectTrigger id="current_fiscal_year">
                        <SelectValue placeholder="Select Active Year" />
                      </SelectTrigger>
                      <SelectContent>
                        {fiscalYears.map((fy) => (
                          <SelectItem key={fy.id} value={String(fy.id)}>
                            {fy.name} ({fy.start_date} to {fy.end_date})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="retained_earnings_account">Retained Earnings Account</Label>
                    <Select
                      value={settingsForm.retained_earnings_account}
                      onValueChange={(val) => setSettingsForm({ ...settingsForm, retained_earnings_account: val })}
                    >
                      <SelectTrigger id="retained_earnings_account">
                        <SelectValue placeholder="Select Equity Account" />
                      </SelectTrigger>
                      <SelectContent>
                        {accounts
                          .filter((a) => a.account_type_category === "equity")
                          .map((acc) => (
                            <SelectItem key={acc.id} value={String(acc.id)}>
                              {acc.code} - {acc.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Used for closing net income balances at the conclusion of each fiscal year.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="opening_balance_equity_account">Opening Balance Equity Account</Label>
                    <Select
                      value={settingsForm.opening_balance_equity_account}
                      onValueChange={(val) => setSettingsForm({ ...settingsForm, opening_balance_equity_account: val })}
                    >
                      <SelectTrigger id="opening_balance_equity_account">
                        <SelectValue placeholder="Select Opening Balance Equity Account" />
                      </SelectTrigger>
                      <SelectContent>
                        {accounts
                          .filter((a) => a.account_type_category === "equity")
                          .map((acc) => (
                            <SelectItem key={acc.id} value={String(acc.id)}>
                              {acc.code} - {acc.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Used as the counterpart balancing equity account when establishing bank opening balances.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="lock_date">Global Accounting Lock Date</Label>
                    <Input
                      id="lock_date"
                      type="date"
                      value={settingsForm.lock_date}
                      onChange={(e) => setSettingsForm({ ...settingsForm, lock_date: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Entries dated on or prior to this date cannot be created, modified, or posted.
                    </p>
                  </div>

                  <div className="pt-2">
                    <Button type="submit" className="gap-2">
                      <Check className="h-4 w-4" />
                      Save Accounting Settings
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Network className="h-5 w-5 text-primary" />
                      Automatic GL Posting
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Post operational events to the General Ledger as they happen. Orders themselves are
                      commitments and are not posted; failures never block the operation and can be retried here.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="auto_post_enabled" className="text-sm">
                      {settings?.auto_post_enabled ? "On" : "Off"}
                    </Label>
                    <Switch
                      id="auto_post_enabled"
                      checked={!!settings?.auto_post_enabled}
                      disabled={autoPostBusy || !settings}
                      onCheckedChange={handleToggleAutoPost}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between gap-4 rounded-md border border-border/60 px-4 py-3">
                  <div>
                    <Label htmlFor="auto_bill_on_receipt" className="text-sm font-medium">
                      Create vendor bill on goods receipt
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      When goods are received against a purchase order, its vendor bill is raised automatically from the
                      PO (due date from the vendor's payment terms) and posted to Accounts Payable.
                    </p>
                  </div>
                  <Switch
                    id="auto_bill_on_receipt"
                    checked={!!settings?.auto_bill_on_receipt}
                    disabled={autoPostBusy || !settings}
                    onCheckedChange={handleToggleAutoBill}
                  />
                </div>

                <div className="overflow-x-auto rounded-md border border-border/60">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Event</TableHead>
                        <TableHead>Debit</TableHead>
                        <TableHead>Credit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {AUTO_POST_RULES.map((rule) => (
                        <TableRow key={rule.event}>
                          <TableCell className="font-medium">{rule.label}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{rule.debit}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{rule.credit}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Recent activity</h3>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="gap-1.5" onClick={fetchAutoPostLogs}>
                        <RefreshCw className="h-3.5 w-3.5" />
                        Refresh
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5"
                        disabled={autoPostBusy || !autoPostLogs.some((l) => l.status === "failed")}
                        onClick={() => handleRetryAutoPost()}
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        Retry all failed
                      </Button>
                    </div>
                  </div>
                  {autoPostLogs.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6 text-center border border-dashed rounded-md">
                      No automatic postings yet. They appear here when goods are received, bills recorded,
                      production completed, orders shipped, invoices generated or payments recorded.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-md border border-border/60">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>When</TableHead>
                            <TableHead>Event</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Result</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {autoPostLogs.slice(0, 50).map((log) => (
                            <TableRow key={log.id}>
                              <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                                {new Date(log.updated_at).toLocaleString()}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-sm">
                                {AUTO_POST_RULES.find((r) => r.event === log.event)?.label || log.event} #{log.source_id}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className={
                                    log.status === "posted"
                                      ? "border-emerald-500/30 text-emerald-600 bg-emerald-500/5"
                                      : log.status === "failed"
                                      ? "border-red-500/30 text-red-600 bg-red-500/5"
                                      : "text-muted-foreground"
                                  }
                                >
                                  {log.status}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm max-w-md">
                                {log.journal_entry_number ? (
                                  <span className="font-mono">{log.journal_entry_number}</span>
                                ) : (
                                  <span className="text-muted-foreground">{log.message}</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                {log.status === "failed" && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={autoPostBusy}
                                    onClick={() => handleRetryAutoPost(log.id)}
                                  >
                                    Retry
                                  </Button>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 20: DATABASE ARCHITECTURE (BLUEPRINT SECTION #24) */}
        {activeTab === "database_architecture" && (
          <DatabaseArchitectureTab onRefreshSummary={fetchData} />
        )}

        {/* TAB 21: API ARCHITECTURE (BLUEPRINT SECTION #25) */}
        {activeTab === "api_architecture" && (
          <APIArchitectureTab onRefreshSummary={fetchData} />
        )}

        {/* TAB 22: UI ARCHITECTURE (BLUEPRINT SECTION #26) */}
        {activeTab === "ui_architecture" && (
          <UIArchitectureTab
            onRefreshSummary={fetchData}
            onNavigateTab={(tabId) => setActiveTab(tabId as Tab)}
          />
        )}

        {/* QUICKBOOKS (main books): connection, sync, account mapping, errors */}
        {activeTab === "quickbooks" && <QuickBooksTab />}

        {/* TAB 23: ROLES & PERMISSIONS (BLUEPRINT SECTION #27) */}
        {activeTab === "roles_permissions" && (
          <RolesPermissionsTab onRefreshSummary={fetchData} />
        )}

        {/* TAB 24: APPROVAL WORKFLOW (BLUEPRINT SECTION #28) */}
        {activeTab === "approval_workflow" && (
          <ApprovalWorkflowTab onRefreshSummary={fetchData} />
        )}


        {/* MODAL: ADD / EDIT ACCOUNT */}
        <Dialog open={isAccountModalOpen} onOpenChange={setIsAccountModalOpen}>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle>{editingAccount ? "Edit Account" : "Add Account to Chart of Accounts"}</DialogTitle>
              <DialogDescription>
                Define the ledger account code, classification type, and hierarchy level.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveAccount} className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="code">Account Code *</Label>
                  <Input
                    id="code"
                    placeholder="e.g. 1040"
                    value={accountForm.code}
                    onChange={(e) => setAccountForm({ ...accountForm, code: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="currency">Currency</Label>
                  <Input
                    id="currency"
                    value={accountForm.currency}
                    onChange={(e) => setAccountForm({ ...accountForm, currency: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="name">Account Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g. Factory Operating Account"
                  value={accountForm.name}
                  onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="account_type">Account Type *</Label>
                <Select
                  value={accountForm.account_type}
                  onValueChange={(val) => setAccountForm({ ...accountForm, account_type: val })}
                >
                  <SelectTrigger id="account_type">
                    <SelectValue placeholder="Select Account Type" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {accountTypes.map((type) => (
                      <SelectItem key={type.id} value={String(type.id)}>
                        {type.name} ({type.category_display})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="parent">Parent Account (Hierarchy Header)</Label>
                <Select
                  value={accountForm.parent}
                  onValueChange={(val) => setAccountForm({ ...accountForm, parent: val === "none" ? "" : val })}
                >
                  <SelectTrigger id="parent">
                    <SelectValue placeholder="None (Root Header Account)" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    <SelectItem value="none">None (Root Header Account)</SelectItem>
                    {accounts
                      .filter((a) => !editingAccount || a.id !== editingAccount.id)
                      .map((acc) => (
                        <SelectItem key={acc.id} value={String(acc.id)}>
                          {acc.code} - {acc.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  placeholder="Optional usage notes or restrictions"
                  value={accountForm.description}
                  onChange={(e) => setAccountForm({ ...accountForm, description: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={accountForm.is_active}
                  onChange={(e) => setAccountForm({ ...accountForm, is_active: e.target.checked })}
                  className="rounded border-border"
                />
                <Label htmlFor="is_active" className="cursor-pointer text-xs">
                  Active (available for journal posting)
                </Label>
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setIsAccountModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editingAccount ? "Save Changes" : "Create Account"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* MODAL: CREATE FISCAL YEAR */}
        <Dialog open={isFyModalOpen} onOpenChange={setIsFyModalOpen}>
          <DialogContent className="sm:max-w-[420px]">
            <DialogHeader>
              <DialogTitle>New Fiscal Year</DialogTitle>
              <DialogDescription>Define corporate accounting year boundaries.</DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveFiscalYear} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="fy_name">Fiscal Year Name *</Label>
                <Input
                  id="fy_name"
                  placeholder="e.g. FY 2026 or 2026-2027"
                  value={fyForm.name}
                  onChange={(e) => setFyForm({ ...fyForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="start_date">Start Date *</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={fyForm.start_date}
                    onChange={(e) => setFyForm({ ...fyForm, start_date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="end_date">End Date *</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={fyForm.end_date}
                    onChange={(e) => setFyForm({ ...fyForm, end_date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setIsFyModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Fiscal Year</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* MODAL: CREATE JOURNAL ENTRY */}
        <Dialog open={isJournalModalOpen} onOpenChange={setIsJournalModalOpen}>
          <DialogContent className="sm:max-w-[850px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 pb-2">
              <DialogTitle className="text-lg flex items-center gap-2">
                <ReceiptText className="h-5 w-5 text-primary" />
                New Journal Entry
              </DialogTitle>
              <DialogDescription>
                Record a balanced double-entry transaction. Every transaction must satisfy Total Debits = Total Credits.
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto px-6 py-2 space-y-4">
              {/* Header Fields */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="je_date">Transaction Date *</Label>
                  <Input
                    id="je_date"
                    type="date"
                    value={journalForm.transaction_date}
                    onChange={(e) => setJournalForm({ ...journalForm, transaction_date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="je_ref">Reference / Voucher #</Label>
                  <Input
                    id="je_ref"
                    placeholder="e.g. INV-2026-001 or EXP-42"
                    value={journalForm.reference}
                    onChange={(e) => setJournalForm({ ...journalForm, reference: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="je_period">Accounting Period (Optional)</Label>
                  <Select
                    value={journalForm.accounting_period}
                    onValueChange={(val) => setJournalForm({ ...journalForm, accounting_period: val === "auto" ? "" : val })}
                  >
                    <SelectTrigger id="je_period">
                      <SelectValue placeholder="Auto-assign from date" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Auto-assign based on date</SelectItem>
                      {periods
                        .filter((p) => p.status === "open")
                        .map((p) => (
                          <SelectItem key={p.id} value={String(p.id)}>
                            {p.name} ({p.start_date} to {p.end_date})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="je_desc">Narration / Description</Label>
                <Input
                  id="je_desc"
                  placeholder="e.g. Allocation of manufacturing overhead or cash receipt from customer"
                  value={journalForm.description}
                  onChange={(e) => setJournalForm({ ...journalForm, description: e.target.value })}
                />
              </div>

              {/* Transaction Lines Editor */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    Transaction Lines ({journalForm.lines.length} lines)
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddJournalLine}
                    className="h-7 text-xs gap-1.5"
                  >
                    <Plus className="h-3 w-3" />
                    Add Line
                  </Button>
                </div>

                <div className="rounded-lg border border-border/70 overflow-hidden bg-background">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow className="text-[11px]">
                        <TableHead className="w-[280px]">Account *</TableHead>
                        <TableHead>Line Narration / Memo</TableHead>
                        <TableHead className="w-[125px] text-right">Debit ($)</TableHead>
                        <TableHead className="w-[125px] text-right">Credit ($)</TableHead>
                        <TableHead className="w-[45px] text-center"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {journalForm.lines.map((line, idx) => (
                        <TableRow key={idx} className="hover:bg-muted/20">
                          <TableCell className="p-2">
                            <Select
                              value={line.account}
                              onValueChange={(val) => handleJournalLineChange(idx, "account", val)}
                            >
                              <SelectTrigger className="h-8 text-xs font-medium">
                                <SelectValue placeholder="Select leaf account..." />
                              </SelectTrigger>
                              <SelectContent className="max-h-56">
                                {leafAccounts.map((acc) => (
                                  <SelectItem key={acc.id} value={String(acc.id)} className="text-xs">
                                    <span className="font-mono text-primary font-semibold mr-1.5">{acc.code}</span>
                                    {acc.name} ({acc.account_type_category})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>

                          <TableCell className="p-2">
                            <Input
                              placeholder="Line description (optional)"
                              value={line.description}
                              onChange={(e) => handleJournalLineChange(idx, "description", e.target.value)}
                              className="h-8 text-xs"
                            />
                          </TableCell>

                          <TableCell className="p-2">
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="0.00"
                              value={line.debit}
                              onChange={(e) => handleJournalLineChange(idx, "debit", e.target.value)}
                              className="h-8 text-xs text-right font-mono"
                            />
                          </TableCell>

                          <TableCell className="p-2">
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="0.00"
                              value={line.credit}
                              onChange={(e) => handleJournalLineChange(idx, "credit", e.target.value)}
                              className="h-8 text-xs text-right font-mono"
                            />
                          </TableCell>

                          <TableCell className="p-2 text-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={journalForm.lines.length <= 2}
                              onClick={() => handleRemoveJournalLine(idx)}
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-500 disabled:opacity-30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Mathematical Equilibrium Card */}
              {(() => {
                const { debits, credits, diff, isBalanced } = calculateJournalTotals();
                return (
                  <div className="space-y-2 pt-2">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3 rounded-lg border border-border/70 bg-muted/20 text-center">
                        <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">Total Debits</p>
                        <p className="text-base font-bold font-mono text-foreground mt-0.5">${debits.toFixed(2)}</p>
                      </div>
                      <div className="p-3 rounded-lg border border-border/70 bg-muted/20 text-center">
                        <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">Total Credits</p>
                        <p className="text-base font-bold font-mono text-foreground mt-0.5">${credits.toFixed(2)}</p>
                      </div>
                      <div
                        className={`p-3 rounded-lg border text-center ${
                          isBalanced
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        <p className="text-[11px] font-medium uppercase tracking-wider">Difference</p>
                        <p className="text-base font-bold font-mono mt-0.5">${diff.toFixed(2)}</p>
                      </div>
                    </div>

                    <div
                      className={`p-3 rounded-lg border text-xs flex items-center gap-2 font-medium ${
                        isBalanced
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {isBalanced ? (
                        <>
                          <CheckCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>
                            Equilibrium Achieved: Total Debits equal Total Credits (${debits.toFixed(2)}). Entry is eligible for posting.
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                          <span>
                            {debits === 0 && credits === 0
                              ? "Enter debit and credit amounts to balance the journal entry."
                              : `Unbalanced: Debits ($${debits.toFixed(2)}) ≠ Credits ($${credits.toFixed(2)}). Difference: $${diff.toFixed(2)}. Cannot post until balanced.`}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            <DialogFooter className="p-4 border-t border-border/70 bg-muted/20 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsJournalModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isPostingAction}
                onClick={() => handleSaveJournalEntry(false)}
                className="gap-1.5"
              >
                Save as Draft
              </Button>
              <Button
                type="button"
                disabled={!calculateJournalTotals().isBalanced || isPostingAction}
                onClick={() => handleSaveJournalEntry(true)}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Check className="h-4 w-4" />
                {isPostingAction ? "Posting..." : "Save & Post Entry"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MODAL: REVERSE JOURNAL ENTRY */}
        <Dialog open={isReversalModalOpen} onOpenChange={setIsReversalModalOpen}>
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base">
                <Undo2 className="h-5 w-5 text-rose-500" />
                Reverse Journal Entry
              </DialogTitle>
              <DialogDescription>
                Reverse {reversingEntry?.entry_number} by creating an atomic inverse double-entry transaction.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="rounded-lg p-3 bg-muted/40 border border-border/60 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Original Entry:</span>
                  <span className="font-mono font-semibold text-primary">{reversingEntry?.entry_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date:</span>
                  <span>{reversingEntry?.transaction_date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Balanced Amount:</span>
                  <span className="font-mono font-semibold">${parseFloat(reversingEntry?.total_debit || "0").toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rev_reason">Reversal Reason / Justification *</Label>
                <Input
                  id="rev_reason"
                  placeholder="e.g. Correction of incorrect expense allocation"
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  required
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Reversing will swap all debit and credit lines and immediately post the reversal entry. The original entry status will be updated to <strong>Reversed</strong>.
              </p>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsReversalModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={isPostingAction || !reversalReason.trim()}
                onClick={handleConfirmReversal}
                className="gap-1.5"
              >
                <Undo2 className="h-3.5 w-3.5" />
                {isPostingAction ? "Reversing..." : "Confirm Reversal"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: RECORD CUSTOMER PAYMENT & ALLOCATION */}
        <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base">
                <BadgeDollarSign className="h-5 w-5 text-primary" />
                Record Customer Payment & Allocate
              </DialogTitle>
              <DialogDescription>
                Posts an atomic double-entry transaction: <strong>Debit Bank/Cash</strong> and <strong>Credit Accounts Receivable</strong>.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleRecordPayment} className="space-y-4 pt-2">
              {paymentForm.invoice_id ? (
                <div className="p-3 rounded-lg border border-border/70 bg-muted/30 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Target Customer:</span>
                    <span className="font-semibold text-foreground">{paymentForm.customer_name}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Allocating to Invoice:</span>
                    <span className="font-mono font-semibold text-primary">{paymentForm.invoice_number}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Outstanding Balance Due:</span>
                    <span className="font-mono font-bold text-foreground">${paymentForm.max_amount.toFixed(2)}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="pmt_customer">Customer *</Label>
                  <Select
                    value={paymentForm.customer_id}
                    onValueChange={(val) => {
                      const cust = arAging?.customers?.find((c: any) => String(c.customer_id) === val);
                      setPaymentForm({
                        ...paymentForm,
                        customer_id: val,
                        customer_name: cust?.customer_name || "",
                        amount: cust?.total_balance ? parseFloat(cust.total_balance).toFixed(2) : "",
                        max_amount: cust?.total_balance ? parseFloat(cust.total_balance) : 0,
                      });
                    }}
                  >
                    <SelectTrigger id="pmt_customer">
                      <SelectValue placeholder="Select customer..." />
                    </SelectTrigger>
                    <SelectContent>
                      {arAging?.customers?.map((c: any) => (
                        <SelectItem key={c.customer_id} value={String(c.customer_id)}>
                          {c.customer_name} (Due: ${parseFloat(c.total_balance || "0").toFixed(2)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pmt_amount">Payment Amount ($) *</Label>
                  <Input
                    id="pmt_amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={paymentForm.max_amount > 0 ? paymentForm.max_amount : undefined}
                    placeholder="0.00"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pmt_date">Payment Date *</Label>
                  <Input
                    id="pmt_date"
                    type="date"
                    value={paymentForm.payment_date}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pmt_method">Payment Method</Label>
                  <Select
                    value={paymentForm.method}
                    onValueChange={(val) => setPaymentForm({ ...paymentForm, method: val })}
                  >
                    <SelectTrigger id="pmt_method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_transfer">Bank Transfer (Wire/ACH)</SelectItem>
                      <SelectItem value="cheque">Cheque</SelectItem>
                      <SelectItem value="card">Credit/Debit Card</SelectItem>
                      <SelectItem value="upi">UPI / Instant Transfer</SelectItem>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pmt_ref">Reference / Cheque #</Label>
                  <Input
                    id="pmt_ref"
                    placeholder="e.g. WIRE-98124"
                    value={paymentForm.reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                  />
                </div>
              </div>

              {/* Deposit Bank Account Selector */}
              <div className="space-y-1.5">
                <Label htmlFor="pmt_bank">Deposit Account</Label>
                <Select
                  value={paymentForm.bank_account_id}
                  onValueChange={(val) => setPaymentForm({ ...paymentForm, bank_account_id: val })}
                >
                  <SelectTrigger id="pmt_bank">
                    <SelectValue placeholder="Default Operating Bank Account (1010)" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts
                      .filter((a) => !a.is_header && (a.code.startsWith("10") || a.account_type_name?.toLowerCase().includes("cash") || a.account_type_name?.toLowerCase().includes("bank")))
                      .map((acc) => (
                        <SelectItem key={acc.id} value={String(acc.id)}>
                          {acc.code} - {acc.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Double-entry preview */}
              <div className="p-3 rounded-lg border border-border/60 bg-muted/20 space-y-1 text-xs">
                <p className="font-semibold text-foreground flex items-center gap-1">
                  <Scale className="h-3 w-3 text-primary" />
                  Double-Entry Ledger Impact:
                </p>
                <div className="flex justify-between text-muted-foreground pt-0.5">
                  <span>DEBIT Bank / Cash Account:</span>
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    +${paymentForm.amount ? parseFloat(paymentForm.amount || "0").toFixed(2) : "0.00"}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>CREDIT Accounts Receivable (1100):</span>
                  <span className="font-mono font-semibold text-primary">
                    -${paymentForm.amount ? parseFloat(paymentForm.amount || "0").toFixed(2) : "0.00"}
                  </span>
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setIsPaymentModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={paymentSubmitting || !paymentForm.customer_id || !paymentForm.amount}
                  className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {paymentSubmitting ? "Recording..." : "Record & Post Payment"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* DIALOG: CUSTOMER AR STATEMENT */}
        <Dialog open={isStatementOpen} onOpenChange={setIsStatementOpen}>
          <DialogContent className="sm:max-w-[750px] max-h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 pb-2 border-b border-border/70">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-base flex items-center gap-2">
                    <ReceiptText className="h-5 w-5 text-primary" />
                    Customer Receivable Statement
                  </DialogTitle>
                  <DialogDescription className="text-xs mt-0.5">
                    Chronological audit ledger of all invoices, payments, and running balance.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {statementLoading ? (
                <div className="py-12 text-center text-muted-foreground">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                  <p className="text-xs">Generating Customer Statement...</p>
                </div>
              ) : selectedStatement ? (
                <>
                  {/* Customer Information & Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
                      <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Customer Profile</p>
                      <p className="text-sm font-bold text-foreground mt-0.5">{selectedStatement.customer?.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{selectedStatement.customer?.email || selectedStatement.customer?.phone || "No contact"}</p>
                      <Badge variant="outline" className="text-[9px] mt-1.5">
                        Terms: {selectedStatement.customer?.payment_terms}
                      </Badge>
                    </div>

                    <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
                      <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Invoiced & Collected</p>
                      <div className="flex justify-between items-center mt-1 text-xs">
                        <span className="text-muted-foreground">Total Invoiced:</span>
                        <span className="font-mono font-bold text-foreground">
                          ${parseFloat(selectedStatement.summary?.total_invoiced || "0").toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-xs mt-0.5">
                        <span className="text-muted-foreground">Total Paid:</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          ${parseFloat(selectedStatement.summary?.total_paid || "0").toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-primary/30 bg-primary/5">
                      <p className="text-[10px] text-primary font-semibold uppercase tracking-wider">Current Balance Due</p>
                      <p className="text-xl font-bold font-mono text-primary mt-1">
                        ${parseFloat(selectedStatement.summary?.ending_balance || "0").toFixed(2)}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Overdue: ${parseFloat(selectedStatement.summary?.aging?.total_overdue || "0").toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Transaction Ledger Table */}
                  <div className="rounded-lg border border-border/60 overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40 hover:bg-muted/40">
                          <TableHead className="text-xs font-semibold">Date</TableHead>
                          <TableHead className="text-xs font-semibold">Document</TableHead>
                          <TableHead className="text-xs font-semibold">Type</TableHead>
                          <TableHead className="text-xs font-semibold">Description</TableHead>
                          <TableHead className="text-xs font-semibold text-right">Debit ($)</TableHead>
                          <TableHead className="text-xs font-semibold text-right">Credit ($)</TableHead>
                          <TableHead className="text-xs font-semibold text-right">Balance ($)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {!selectedStatement.transactions || selectedStatement.transactions.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-6 text-xs text-muted-foreground">
                              No transactions recorded for this customer.
                            </TableCell>
                          </TableRow>
                        ) : (
                          selectedStatement.transactions.map((tx: any, idx: number) => (
                            <TableRow key={idx} className="hover:bg-muted/30">
                              <TableCell className="font-mono text-xs text-muted-foreground">{tx.date}</TableCell>
                              <TableCell className="font-mono text-xs font-semibold text-foreground">{tx.document_number}</TableCell>
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className={`text-[9px] uppercase font-bold ${
                                    tx.type === "invoice"
                                      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  }`}
                                >
                                  {tx.type}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                                {tx.description}
                              </TableCell>
                              <TableCell className="font-mono text-xs text-right font-medium">
                                {parseFloat(tx.debit) > 0 ? `$${parseFloat(tx.debit).toFixed(2)}` : "—"}
                              </TableCell>
                              <TableCell className="font-mono text-xs text-right text-emerald-600 dark:text-emerald-400 font-medium">
                                {parseFloat(tx.credit) > 0 ? `$${parseFloat(tx.credit).toFixed(2)}` : "—"}
                              </TableCell>
                              <TableCell className="font-mono text-xs text-right font-bold text-foreground">
                                ${parseFloat(tx.running_balance).toFixed(2)}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </>
              ) : null}
            </div>

            <DialogFooter className="p-4 border-t border-border/70 bg-muted/20">
              <Button type="button" variant="outline" onClick={() => setIsStatementOpen(false)}>
                Close Statement
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: RECORD VENDOR PAYMENT & ALLOCATION */}
        <Dialog open={isApPaymentModalOpen} onOpenChange={setIsApPaymentModalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base">
                <CreditCard className="h-5 w-5 text-primary" />
                Record Vendor Payment & Allocate
              </DialogTitle>
              <DialogDescription>
                Posts an atomic double-entry transaction: <strong>Debit Accounts Payable</strong> and <strong>Credit Bank/Cash</strong>.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleRecordApPayment} className="space-y-4 pt-2">
              {apPaymentForm.bill_id ? (
                <div className="p-3 rounded-lg border border-border/70 bg-muted/30 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Target Vendor:</span>
                    <span className="font-semibold text-foreground">{apPaymentForm.vendor_name}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Allocating to Bill:</span>
                    <span className="font-mono font-semibold text-primary">{apPaymentForm.bill_number}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Outstanding Balance Due:</span>
                    <span className="font-mono font-bold text-foreground">${apPaymentForm.max_amount.toFixed(2)}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="ap_pmt_vendor">Vendor *</Label>
                  <Select
                    value={apPaymentForm.vendor_id}
                    onValueChange={(val) => {
                      const v = apAging?.vendors?.find((vend: any) => String(vend.vendor_id) === val);
                      setApPaymentForm({
                        ...apPaymentForm,
                        vendor_id: val,
                        vendor_name: v?.vendor_name || "",
                        amount: v?.total_balance ? parseFloat(v.total_balance).toFixed(2) : "",
                        max_amount: v?.total_balance ? parseFloat(v.total_balance) : 0,
                      });
                    }}
                  >
                    <SelectTrigger id="ap_pmt_vendor">
                      <SelectValue placeholder="Select vendor to disburse..." />
                    </SelectTrigger>
                    <SelectContent>
                      {apAging?.vendors?.map((v: any) => (
                        <SelectItem key={v.vendor_id} value={String(v.vendor_id)}>
                          {v.vendor_name} — Bal: ${parseFloat(v.total_balance).toFixed(2)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ap_pmt_amount">Payment Amount ($) *</Label>
                  <Input
                    id="ap_pmt_amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={apPaymentForm.max_amount > 0 ? apPaymentForm.max_amount : undefined}
                    placeholder="0.00"
                    value={apPaymentForm.amount}
                    onChange={(e) => setApPaymentForm({ ...apPaymentForm, amount: e.target.value })}
                    required
                  />
                  {apPaymentForm.max_amount > 0 && (
                    <p className="text-[10px] text-muted-foreground">
                      Max: ${apPaymentForm.max_amount.toFixed(2)}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ap_pmt_date">Disbursement Date *</Label>
                  <Input
                    id="ap_pmt_date"
                    type="date"
                    value={apPaymentForm.payment_date}
                    onChange={(e) => setApPaymentForm({ ...apPaymentForm, payment_date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ap_pmt_method">Payment Method</Label>
                  <Select
                    value={apPaymentForm.method}
                    onValueChange={(val) => setApPaymentForm({ ...apPaymentForm, method: val })}
                  >
                    <SelectTrigger id="ap_pmt_method">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_transfer">Bank Transfer (Wire/ACH)</SelectItem>
                      <SelectItem value="cheque">Cheque</SelectItem>
                      <SelectItem value="card">Commercial Card</SelectItem>
                      <SelectItem value="cash">Petty Cash</SelectItem>
                      <SelectItem value="upi">UPI / Instant</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ap_pmt_ref">Reference / Check #</Label>
                  <Input
                    id="ap_pmt_ref"
                    placeholder="e.g. CHK-1002, WIRE-991"
                    value={apPaymentForm.reference}
                    onChange={(e) => setApPaymentForm({ ...apPaymentForm, reference: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ap_pmt_bank">Disbursement Account (Cash & Bank)</Label>
                <Select
                  value={apPaymentForm.bank_account_id}
                  onValueChange={(val) => setApPaymentForm({ ...apPaymentForm, bank_account_id: val })}
                >
                  <SelectTrigger id="ap_pmt_bank">
                    <SelectValue placeholder="Default Operating Bank (1010)" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts
                      .filter((acc) => acc.account_type_category === "asset" && acc.is_active && !acc.is_header)
                      .map((acc) => (
                        <SelectItem key={acc.id} value={String(acc.id)}>
                          {acc.code} - {acc.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Double Entry Banner Preview */}
              <div className="p-3 bg-muted/40 rounded-lg border border-border/80 text-[11px] space-y-1">
                <div className="font-semibold text-foreground flex items-center justify-between">
                  <span>Double-Entry Posting Plan:</span>
                  <Badge variant="outline" className="text-[9px]">Atomic</Badge>
                </div>
                <div className="flex justify-between text-muted-foreground font-mono">
                  <span>DEBIT Accounts Payable (2010):</span>
                  <span className="text-foreground font-bold">
                    ${parseFloat(apPaymentForm.amount || "0").toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground font-mono">
                  <span>CREDIT Operating Bank/Cash:</span>
                  <span className="text-foreground font-bold">
                    ${parseFloat(apPaymentForm.amount || "0").toFixed(2)}
                  </span>
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsApPaymentModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={apPaymentSubmitting}
                  className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {apPaymentSubmitting ? "Recording..." : "Record & Post Payment"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* DIALOG: VENDOR AP STATEMENT */}
        <Dialog open={isVendorStatementOpen} onOpenChange={setIsVendorStatementOpen}>
          <DialogContent className="sm:max-w-[750px] max-h-[85vh] flex flex-col p-0 overflow-hidden">
            <DialogHeader className="p-6 pb-2 border-b border-border/70">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-base flex items-center gap-2">
                    <ReceiptText className="h-5 w-5 text-primary" />
                    Vendor Payable Statement
                  </DialogTitle>
                  <DialogDescription className="text-xs mt-0.5">
                    Chronological audit ledger of all vendor bills, disbursements, and running balance.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {vendorStatementLoading ? (
                <div className="py-12 text-center text-muted-foreground">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                  <p className="text-xs">Generating Vendor Statement...</p>
                </div>
              ) : selectedVendorStatement ? (
                <>
                  {/* Vendor Information & Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
                      <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Vendor Profile</p>
                      <p className="text-sm font-bold text-foreground mt-0.5">{selectedVendorStatement.vendor?.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{selectedVendorStatement.vendor?.email || selectedVendorStatement.vendor?.phone || "No contact"}</p>
                      <Badge variant="outline" className="text-[9px] mt-1.5">
                        Terms: {selectedVendorStatement.vendor?.payment_terms}
                      </Badge>
                    </div>

                    <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
                      <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Billed & Disbursed</p>
                      <div className="flex justify-between items-center mt-1 text-xs">
                        <span className="text-muted-foreground">Total Billed:</span>
                        <span className="font-mono font-bold text-foreground">
                          ${parseFloat(selectedVendorStatement.summary?.total_billed || "0").toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-xs mt-0.5">
                        <span className="text-muted-foreground">Total Paid:</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          ${parseFloat(selectedVendorStatement.summary?.total_paid || "0").toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-primary/30 bg-primary/5">
                      <p className="text-[10px] text-primary font-semibold uppercase tracking-wider">Current Balance Due</p>
                      <p className="text-xl font-bold font-mono text-primary mt-1">
                        ${parseFloat(selectedVendorStatement.summary?.ending_balance || "0").toFixed(2)}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        Overdue: ${parseFloat(selectedVendorStatement.summary?.aging?.total_overdue || "0").toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Chronological Statement Table */}
                  <div className="border border-border/60 rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40 text-[11px] uppercase tracking-wider">
                          <TableHead>Date</TableHead>
                          <TableHead>Document</TableHead>
                          <TableHead>Reference / Memo</TableHead>
                          <TableHead className="text-right">Debit (Paid)</TableHead>
                          <TableHead className="text-right">Credit (Billed)</TableHead>
                          <TableHead className="text-right">Running Balance</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedVendorStatement.transactions?.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="py-6 text-center text-muted-foreground text-xs">
                              No transactions found in this period.
                            </TableCell>
                          </TableRow>
                        ) : (
                          selectedVendorStatement.transactions?.map((tx: any, idx: number) => (
                            <TableRow key={idx} className="hover:bg-muted/20 text-xs">
                              <TableCell className="font-mono text-[11px] text-muted-foreground">
                                {tx.date}
                              </TableCell>
                              <TableCell>
                                <span className="font-mono font-semibold text-foreground">
                                  {tx.document_number}
                                </span>
                                <Badge variant="outline" className="text-[9px] ml-1.5 capitalize">
                                  {tx.type}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-muted-foreground text-xs max-w-[200px] truncate">
                                {tx.description}
                              </TableCell>
                              <TableCell className="font-mono text-xs text-right text-emerald-600 dark:text-emerald-400">
                                {parseFloat(tx.debit) > 0 ? `$${parseFloat(tx.debit).toFixed(2)}` : "—"}
                              </TableCell>
                              <TableCell className="font-mono text-xs text-right text-foreground font-medium">
                                {parseFloat(tx.credit) > 0 ? `$${parseFloat(tx.credit).toFixed(2)}` : "—"}
                              </TableCell>
                              <TableCell className="font-mono text-xs text-right font-bold text-foreground">
                                ${parseFloat(tx.running_balance).toFixed(2)}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </>
              ) : null}
            </div>

            <DialogFooter className="p-4 border-t border-border/70 bg-muted/20">
              <Button type="button" variant="outline" onClick={() => setIsVendorStatementOpen(false)}>
                Close Statement
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: SALES ACCOUNTING PREVIEW & POST */}
        <Dialog open={isPreviewModalOpen} onOpenChange={setIsPreviewModalOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Sales Invoice Accounting Impact Preview
              </DialogTitle>
              <DialogDescription>
                Inspect prospective balanced double-entry lines before posting to the General Ledger.
              </DialogDescription>
            </DialogHeader>

            {previewLoading ? (
              <div className="py-12 text-center text-muted-foreground">
                <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2 text-primary" />
                Calculating prospective double-entry impact...
              </div>
            ) : previewData ? (
              <div className="space-y-4">
                {/* Invoice summary cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-muted/30 p-3 rounded-lg border border-border/60 text-xs">
                  <div>
                    <span className="text-muted-foreground block">Invoice:</span>
                    <span className="font-mono font-semibold text-primary">{previewData.invoice_number}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Customer:</span>
                    <span className="font-semibold truncate block">{previewData.customer_name}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Invoice Date:</span>
                    <span className="font-semibold">{previewData.invoice_date}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Total Invoice:</span>
                    <span className="font-semibold text-foreground">${previewData.total_amount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Optional Configuration: Tax & Revenue Account */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-card border border-border/60 rounded-lg">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Sales Tax / Output Tax ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      max={previewData.total_amount}
                      value={postForm.tax_amount}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPostForm({ ...postForm, tax_amount: val });
                        handleUpdatePreview(val, postForm.revenue_account_id);
                      }}
                      placeholder="0.00"
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Credits 2200 Sales Tax Payable if &gt; $0.00
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Revenue Account</Label>
                    <Select
                      value={postForm.revenue_account_id || "default"}
                      onValueChange={(val) => {
                        const accId = val === "default" ? "" : val;
                        setPostForm({ ...postForm, revenue_account_id: accId });
                        handleUpdatePreview(postForm.tax_amount, accId);
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Default (4010 Finished Goods)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Default: 4010 - Finished Goods Sales</SelectItem>
                        {accounts
                          .filter((a) => !a.is_header && a.account_type_category === "revenue")
                          .map((a) => (
                            <SelectItem key={a.id} value={String(a.id)}>
                              {a.code} - {a.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[10px] text-muted-foreground">
                      Target leaf revenue account in Chart of Accounts
                    </p>
                  </div>
                </div>

                {/* Prospective Lines Table */}
                <div className="rounded-md border border-border/60 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead className="text-xs">Line</TableHead>
                        <TableHead className="text-xs">Account</TableHead>
                        <TableHead className="text-xs">Category</TableHead>
                        <TableHead className="text-xs text-right">Debit ($)</TableHead>
                        <TableHead className="text-xs text-right">Credit ($)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewData.lines.map((line: any) => (
                        <TableRow key={line.line_number}>
                          <TableCell className="font-mono text-xs">{line.line_number}</TableCell>
                          <TableCell className="text-xs">
                            <span className="font-mono font-semibold text-primary mr-1.5">{line.account_code}</span>
                            <span>{line.account_name}</span>
                          </TableCell>
                          <TableCell className="text-xs capitalize">
                            <Badge variant="outline" className="text-[10px]">
                              {line.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-medium text-emerald-600 dark:text-emerald-400">
                            {line.debit > 0 ? `$${line.debit.toFixed(2)}` : "—"}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-medium text-foreground">
                            {line.credit > 0 ? `$${line.credit.toFixed(2)}` : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Equilibrium Banner */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    Double-Entry Equilibrium Verified
                  </div>
                  <div className="flex items-center gap-4 font-mono">
                    <span>
                      Total Dr: <strong className="text-foreground">${previewData.total_debit.toFixed(2)}</strong>
                    </span>
                    <span>
                      Total Cr: <strong className="text-foreground">${previewData.total_credit.toFixed(2)}</strong>
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsPreviewModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmPost}
                disabled={salesPostingLoading || !previewData?.is_balanced}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <CheckCircle2 className="h-4 w-4" />
                {salesPostingLoading ? "Posting..." : "Confirm & Post to General Ledger"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: SALES INVOICE REVERSAL */}
        <Dialog open={isSalesReverseModalOpen} onOpenChange={setIsSalesReverseModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-rose-600">
                <Undo2 className="h-5 w-5" />
                Reverse Sales Invoice Accounting
              </DialogTitle>
              <DialogDescription>
                This action creates an atomic reversing journal entry in the General Ledger and marks the invoice as cancelled.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Invoice:</span>
                  <span className="font-mono font-semibold">{selectedInvoiceForReverse?.invoice_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Customer:</span>
                  <span className="font-semibold">{selectedInvoiceForReverse?.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Invoice Amount:</span>
                  <span className="font-semibold text-foreground">
                    ${(selectedInvoiceForReverse?.total_amount || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Posted Journal Entry:</span>
                  <span className="font-mono font-semibold text-primary">
                    {selectedInvoiceForReverse?.journal_entry?.entry_number || "-"}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reverse_reason" className="text-xs">Reason for Reversal / Cancellation</Label>
                <Input
                  id="reverse_reason"
                  placeholder="e.g., Customer cancelled order / billing adjustment"
                  value={salesReverseReason}
                  onChange={(e) => setSalesReverseReason(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsSalesReverseModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleConfirmSalesReverse}
                disabled={salesPostingLoading}
                className="gap-1.5"
              >
                <Undo2 className="h-4 w-4" />
                {salesPostingLoading ? "Reversing..." : "Confirm Reversal"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: PURCHASE BILL ACCOUNTING PREVIEW & POST */}
        <Dialog open={isPurchasePreviewModalOpen} onOpenChange={setIsPurchasePreviewModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Purchase Accounting Impact Preview
              </DialogTitle>
              <DialogDescription>
                Review prospective double-entry journal lines before posting vendor bill to General Ledger and Accounts Payable.
              </DialogDescription>
            </DialogHeader>

            {purchasePreviewLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-muted-foreground">
                <RefreshCw className="h-8 w-8 animate-spin text-primary mb-3" />
                <p className="text-sm">Generating prospective double-entry impact...</p>
              </div>
            ) : purchasePreviewData ? (
              <div className="space-y-4">
                {/* Bill summary cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-muted/30 p-3 rounded-lg border border-border/60 text-xs">
                  <div>
                    <span className="text-muted-foreground block">Bill #:</span>
                    <span className="font-mono font-semibold text-primary">{purchasePreviewData.bill_number}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Vendor:</span>
                    <span className="font-semibold truncate block">{purchasePreviewData.vendor_name}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Bill Date:</span>
                    <span className="font-semibold">{purchasePreviewData.bill_date}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Total Bill:</span>
                    <span className="font-semibold text-foreground">${purchasePreviewData.total_amount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Optional Configuration: Tax & Expense/Inventory Account */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-card border border-border/60 rounded-lg">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Input Tax / Recoverable Tax ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      max={purchasePreviewData.total_amount}
                      value={purchasePostForm.tax_amount}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPurchasePostForm({ ...purchasePostForm, tax_amount: val });
                        handleUpdatePurchasePreview(val, purchasePostForm.expense_account_id);
                      }}
                      placeholder="0.00"
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Debits 1310 Input Tax Recoverable if &gt; $0.00
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Expense / Inventory Account</Label>
                    <Select
                      value={purchasePostForm.expense_account_id || "default"}
                      onValueChange={(val) => {
                        const accId = val === "default" ? "" : val;
                        setPurchasePostForm({ ...purchasePostForm, expense_account_id: accId });
                        handleUpdatePurchasePreview(purchasePostForm.tax_amount, accId);
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Default (1210 / 5010 Material Cost)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Default: Materials / Inventory Account</SelectItem>
                        {accounts
                          .filter((a) => !a.is_header && (a.account_type_category === "expense" || a.account_type_category === "asset"))
                          .map((a) => (
                            <SelectItem key={a.id} value={String(a.id)}>
                              {a.code} - {a.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[10px] text-muted-foreground">
                      Target leaf expense or raw materials inventory account
                    </p>
                  </div>
                </div>

                {/* Prospective Lines Table */}
                <div className="rounded-md border border-border/60 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead className="text-xs">Line</TableHead>
                        <TableHead className="text-xs">Account</TableHead>
                        <TableHead className="text-xs">Category</TableHead>
                        <TableHead className="text-xs text-right">Debit ($)</TableHead>
                        <TableHead className="text-xs text-right">Credit ($)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {purchasePreviewData.lines.map((line: any) => (
                        <TableRow key={line.line_number}>
                          <TableCell className="font-mono text-xs">{line.line_number}</TableCell>
                          <TableCell className="text-xs">
                            <span className="font-mono font-semibold text-primary mr-1.5">{line.account_code}</span>
                            <span>{line.account_name}</span>
                          </TableCell>
                          <TableCell className="text-xs capitalize">
                            <Badge variant="outline" className="text-[10px]">
                              {line.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-medium text-emerald-600 dark:text-emerald-400">
                            {line.debit > 0 ? `$${line.debit.toFixed(2)}` : "—"}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-medium text-foreground">
                            {line.credit > 0 ? `$${line.credit.toFixed(2)}` : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Equilibrium Banner */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    Double-Entry Equilibrium Verified
                  </div>
                  <div className="flex items-center gap-4 font-mono">
                    <span>
                      Total Dr: <strong className="text-foreground">${purchasePreviewData.total_debit.toFixed(2)}</strong>
                    </span>
                    <span>
                      Total Cr: <strong className="text-foreground">${purchasePreviewData.total_credit.toFixed(2)}</strong>
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsPurchasePreviewModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmPurchasePost}
                disabled={purchasePostingLoading || !purchasePreviewData?.is_balanced}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <CheckCircle2 className="h-4 w-4" />
                {purchasePostingLoading ? "Posting..." : "Confirm & Post to General Ledger"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: PURCHASE BILL REVERSAL */}
        <Dialog open={isPurchaseReverseModalOpen} onOpenChange={setIsPurchaseReverseModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-rose-600">
                <Undo2 className="h-5 w-5" />
                Reverse Purchase Bill Accounting
              </DialogTitle>
              <DialogDescription>
                This action creates an atomic reversing journal entry in the General Ledger and marks the bill as cancelled/reversed.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Bill #:</span>
                  <span className="font-mono font-semibold">{selectedBillForReverse?.bill_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vendor:</span>
                  <span className="font-semibold">{selectedBillForReverse?.vendor_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Bill Amount:</span>
                  <span className="font-semibold text-foreground">
                    ${(selectedBillForReverse?.total_amount || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Posted Journal Entry:</span>
                  <span className="font-mono font-semibold text-primary">
                    {selectedBillForReverse?.journal_entry?.entry_number || "-"}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="purchase_reverse_reason" className="text-xs">Reason for Reversal / Cancellation</Label>
                <Input
                  id="purchase_reverse_reason"
                  placeholder="e.g., Goods returned to vendor / billing adjustment"
                  value={purchaseReverseReason}
                  onChange={(e) => setPurchaseReverseReason(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsPurchaseReverseModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleConfirmPurchaseReverse}
                disabled={purchasePostingLoading}
                className="gap-1.5"
              >
                <Undo2 className="h-4 w-4" />
                {purchasePostingLoading ? "Reversing..." : "Confirm Reversal"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: INVENTORY MOVEMENT ACCOUNTING PREVIEW & POST */}
        <Dialog open={isInventoryPreviewModalOpen} onOpenChange={setIsInventoryPreviewModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Inventory Accounting Impact Preview
              </DialogTitle>
              <DialogDescription>
                Review prospective double-entry journal lines before posting inventory movement to the General Ledger.
              </DialogDescription>
            </DialogHeader>

            {inventoryPreviewLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-muted-foreground">
                <RefreshCw className="h-8 w-8 animate-spin text-primary mb-3" />
                <p className="text-sm">Generating prospective inventory journal...</p>
              </div>
            ) : inventoryPreviewData ? (
              <div className="space-y-4">
                {/* Movement summary cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-muted/30 p-3 rounded-lg border border-border/60 text-xs">
                  <div>
                    <span className="text-muted-foreground block">Movement:</span>
                    <span className="font-mono font-semibold text-primary">#{inventoryPreviewData.movement_id} ({inventoryPreviewData.movement_type})</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Item:</span>
                    <span className="font-semibold truncate block">{inventoryPreviewData.item_name}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Quantity:</span>
                    <span className="font-semibold font-mono">{inventoryPreviewData.quantity}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Valuation:</span>
                    <span className="font-semibold text-foreground font-mono">${(inventoryPreviewData.valuation_amount || 0).toFixed(2)}</span>
                  </div>
                </div>

                {/* Optional Configuration: Accounts & Unit Cost */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-card border border-border/60 rounded-lg">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Unit Cost Override ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={inventoryPostForm.unit_cost_override}
                      onChange={(e) => {
                        const val = e.target.value;
                        setInventoryPostForm({ ...inventoryPostForm, unit_cost_override: val });
                        handleUpdateInventoryPreview(inventoryPostForm.inventory_account_id, inventoryPostForm.offset_account_id, val);
                      }}
                      placeholder="0.00"
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Method: {inventoryPreviewData.costing_method?.toUpperCase()}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Inventory Asset Account</Label>
                    <Select
                      value={inventoryPostForm.inventory_account_id || "default"}
                      onValueChange={(val) => {
                        const accId = val === "default" ? "" : val;
                        setInventoryPostForm({ ...inventoryPostForm, inventory_account_id: accId });
                        handleUpdateInventoryPreview(accId, inventoryPostForm.offset_account_id, inventoryPostForm.unit_cost_override);
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Default (1210 / 1230)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Default Asset Account</SelectItem>
                        {accounts
                          .filter((a) => !a.is_header && a.account_type_category === "asset")
                          .map((a) => (
                            <SelectItem key={a.id} value={String(a.id)}>
                              {a.code} - {a.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[10px] text-muted-foreground">
                      Leaf inventory asset account
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Offset / Clearing Account</Label>
                    <Select
                      value={inventoryPostForm.offset_account_id || "default"}
                      onValueChange={(val) => {
                        const accId = val === "default" ? "" : val;
                        setInventoryPostForm({ ...inventoryPostForm, offset_account_id: accId });
                        handleUpdateInventoryPreview(inventoryPostForm.inventory_account_id, accId, inventoryPostForm.unit_cost_override);
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Default (COGS / Clearing)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Default Offset Account</SelectItem>
                        {accounts
                          .filter((a) => !a.is_header && (a.account_type_category === "liability" || a.account_type_category === "expense"))
                          .map((a) => (
                            <SelectItem key={a.id} value={String(a.id)}>
                              {a.code} - {a.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[10px] text-muted-foreground">
                      Clearing or Expense account
                    </p>
                  </div>
                </div>

                {/* Prospective Lines Table */}
                <div className="rounded-md border border-border/60 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead className="text-xs">Account</TableHead>
                        <TableHead className="text-xs">Category</TableHead>
                        <TableHead className="text-xs text-right">Debit ($)</TableHead>
                        <TableHead className="text-xs text-right">Credit ($)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {inventoryPreviewData.lines.map((line: any, idx: number) => (
                        <TableRow key={idx}>
                          <TableCell className="text-xs">
                            <span className="font-mono font-semibold text-primary mr-1.5">{line.account_code}</span>
                            <span>{line.account_name}</span>
                          </TableCell>
                          <TableCell className="text-xs capitalize">
                            <Badge variant="outline" className="text-[10px]">
                              {line.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-medium text-emerald-600 dark:text-emerald-400">
                            {line.debit > 0 ? `$${line.debit.toFixed(2)}` : "—"}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-medium text-foreground">
                            {line.credit > 0 ? `$${line.credit.toFixed(2)}` : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Equilibrium Banner */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    Double-Entry Equilibrium Verified
                  </div>
                  <div className="flex items-center gap-4 font-mono">
                    <span>
                      Total Dr: <strong className="text-foreground">${inventoryPreviewData.total_debit?.toFixed(2)}</strong>
                    </span>
                    <span>
                      Total Cr: <strong className="text-foreground">${inventoryPreviewData.total_credit?.toFixed(2)}</strong>
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsInventoryPreviewModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmInventoryPost}
                disabled={inventoryPostingLoading || !inventoryPreviewData?.is_balanced}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <CheckCircle2 className="h-4 w-4" />
                {inventoryPostingLoading ? "Posting..." : "Confirm & Post to General Ledger"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: INVENTORY MOVEMENT REVERSAL */}
        <Dialog open={isInventoryReverseModalOpen} onOpenChange={setIsInventoryReverseModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-rose-600">
                <Undo2 className="h-5 w-5" />
                Reverse Inventory Accounting
              </DialogTitle>
              <DialogDescription>
                Creates an atomic reversing journal entry in the General Ledger that cancels out the financial impact of this stock movement.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Movement #:</span>
                  <span className="font-mono font-semibold">#{selectedMovementForReverse?.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Item:</span>
                  <span className="font-semibold">{selectedMovementForReverse?.item_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Posted Journal:</span>
                  <span className="font-mono font-semibold text-primary">
                    {selectedMovementForReverse?.journal_entry_number || "-"}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inventory_reverse_reason" className="text-xs">Reason for Reversal</Label>
                <Input
                  id="inventory_reverse_reason"
                  placeholder="e.g., Physical count discrepancy correction"
                  value={inventoryReverseReason}
                  onChange={(e) => setInventoryReverseReason(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsInventoryReverseModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleConfirmInventoryReverse}
                disabled={inventoryPostingLoading}
                className="gap-1.5"
              >
                <Undo2 className="h-4 w-4" />
                {inventoryPostingLoading ? "Reversing..." : "Confirm Reversal"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: INVENTORY REVALUATION */}
        <Dialog open={isRevaluationModalOpen} onOpenChange={setIsRevaluationModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-primary" />
                Inventory Revaluation
              </DialogTitle>
              <DialogDescription>
                Record standard cost revaluation or market adjustment across current on-hand stock with immediate delta General Ledger posting.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Select Inventory Item *</Label>
                <Select
                  value={revaluationForm.item_id}
                  onValueChange={(val) => setRevaluationForm({ ...revaluationForm, item_id: val })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Choose an item..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    {itemList.map((it: any) => (
                      <SelectItem key={it.id} value={String(it.id)}>
                        {it.name} (Current Cost: ${(Number(it.purchase_cost) || 0).toFixed(2)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Warehouse (Optional)</Label>
                <Select
                  value={revaluationForm.warehouse_id || "all"}
                  onValueChange={(val) => setRevaluationForm({ ...revaluationForm, warehouse_id: val === "all" ? "" : val })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="All Warehouses (Global Stock)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Warehouses (Global Stock)</SelectItem>
                    {warehouseList.map((wh: any) => (
                      <SelectItem key={wh.id} value={String(wh.id)}>
                        {wh.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">New Unit Cost ($) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={revaluationForm.new_unit_cost}
                  onChange={(e) => setRevaluationForm({ ...revaluationForm, new_unit_cost: e.target.value })}
                  className="h-8 text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Business Reason / Justification</Label>
                <Input
                  placeholder="e.g. Annual standard cost adjustment / index revaluation"
                  value={revaluationForm.reason}
                  onChange={(e) => setRevaluationForm({ ...revaluationForm, reason: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsRevaluationModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmRevaluation}
                disabled={revaluationLoading || !revaluationForm.item_id || !revaluationForm.new_unit_cost}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <CheckCircle2 className="h-4 w-4" />
                {revaluationLoading ? "Posting Revaluation..." : "Post Revaluation"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: MANUFACTURING ACCOUNTING PREVIEW & POST */}
        <Dialog open={isMfgPreviewModalOpen} onOpenChange={setIsMfgPreviewModalOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Manufacturing Accounting Impact Preview
              </DialogTitle>
              <DialogDescription>
                Review prospective double-entry journal lines before posting production completion and cost allocation to the General Ledger.
              </DialogDescription>
            </DialogHeader>

            {mfgPreviewLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-muted-foreground">
                <RefreshCw className="h-8 w-8 animate-spin text-primary mb-3" />
                <p className="text-sm">Calculating WIP accumulation and prospective journal lines...</p>
              </div>
            ) : mfgPreviewData ? (
              <div className="space-y-4">
                {/* Order Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-muted/30 p-3 rounded-lg border border-border/60 text-xs">
                  <div>
                    <span className="text-muted-foreground block">Order:</span>
                    <span className="font-mono font-semibold text-primary">{mfgPreviewData.order_number}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Product:</span>
                    <span className="font-semibold truncate block">{mfgPreviewData.product_name}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Quantities:</span>
                    <span className="font-semibold font-mono">{mfgPreviewData.completed_quantity} / {mfgPreviewData.target_quantity}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Total Prod Cost:</span>
                    <span className="font-semibold text-foreground font-mono">${(mfgPreviewData.total_production_cost || 0).toFixed(2)}</span>
                  </div>
                </div>

                {/* Cost Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-card border border-border/60 rounded-lg text-xs">
                  <div>
                    <span className="text-muted-foreground block">Material Cost:</span>
                    <span className="font-mono font-semibold">${(mfgPreviewData.material_cost || 0).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Labor Cost:</span>
                    <span className="font-mono font-semibold">${(mfgPreviewData.labor_cost || 0).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Overhead Cost:</span>
                    <span className="font-mono font-semibold">${(mfgPreviewData.overhead_cost || 0).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Finished Goods Value:</span>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      ${(mfgPreviewData.finished_goods_cost || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Overrides & Options Form */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-muted/20 border border-border/60 rounded-lg">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Completed Qty (Partial)</Label>
                    <Input
                      type="number"
                      step="1"
                      min="0"
                      value={mfgPostForm.completed_quantity_override}
                      onChange={(e) => {
                        const val = e.target.value;
                        const newF = { ...mfgPostForm, completed_quantity_override: val };
                        setMfgPostForm(newF);
                        handleUpdateMfgPreview(newF);
                      }}
                      placeholder={String(mfgPreviewData.completed_quantity)}
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Remaining WIP stays in account 1220
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Direct Labor Override ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={mfgPostForm.labor_cost_override}
                      onChange={(e) => {
                        const val = e.target.value;
                        const newF = { ...mfgPostForm, labor_cost_override: val };
                        setMfgPostForm(newF);
                        handleUpdateMfgPreview(newF);
                      }}
                      placeholder={String((mfgPreviewData.labor_cost || 0).toFixed(2))}
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Credits Labor Clearing
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Overhead Override ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={mfgPostForm.overhead_cost_override}
                      onChange={(e) => {
                        const val = e.target.value;
                        const newF = { ...mfgPostForm, overhead_cost_override: val };
                        setMfgPostForm(newF);
                        handleUpdateMfgPreview(newF);
                      }}
                      placeholder={String((mfgPreviewData.overhead_cost || 0).toFixed(2))}
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Credits Overhead Applied
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Scrap / Loss Qty</Label>
                    <Input
                      type="number"
                      step="1"
                      min="0"
                      value={mfgPostForm.scrap_quantity}
                      onChange={(e) => {
                        const val = e.target.value;
                        const newF = { ...mfgPostForm, scrap_quantity: val };
                        setMfgPostForm(newF);
                        handleUpdateMfgPreview(newF);
                      }}
                      placeholder="0"
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Expensed to Scrap Loss Account
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Scrap Reason / Loss Cause</Label>
                    <Input
                      value={mfgPostForm.scrap_reason}
                      onChange={(e) => setMfgPostForm({ ...mfgPostForm, scrap_reason: e.target.value })}
                      placeholder="e.g. Quality defect, thermal loss"
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Transaction Date</Label>
                    <Input
                      type="date"
                      value={mfgPostForm.transaction_date}
                      onChange={(e) => setMfgPostForm({ ...mfgPostForm, transaction_date: e.target.value })}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                {/* Prospective Journal Table */}
                <div className="rounded-lg border border-border/80 overflow-hidden">
                  <div className="bg-muted/60 px-3 py-2 text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Prospective Double-Entry Journal Lines</span>
                    <span className="text-[11px] font-normal text-muted-foreground">
                      Source: manufacturing / {mfgPreviewData.order_number}
                    </span>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="text-xs">Account</TableHead>
                        <TableHead className="text-xs">Description</TableHead>
                        <TableHead className="text-xs text-right">Debit ($)</TableHead>
                        <TableHead className="text-xs text-right">Credit ($)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mfgPreviewData.prospective_lines?.map((line: any, idx: number) => (
                        <TableRow key={idx}>
                          <TableCell className="text-xs">
                            <span className="font-mono font-semibold text-primary mr-1.5">{line.account_code}</span>
                            <span>{line.account_name}</span>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground truncate max-w-[200px]">
                            {line.description}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-medium text-emerald-600 dark:text-emerald-400">
                            {line.debit > 0 ? `$${Number(line.debit).toFixed(2)}` : "—"}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-medium text-foreground">
                            {line.credit > 0 ? `$${Number(line.credit).toFixed(2)}` : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Equilibrium Banner */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Balanced Double-Entry Journal</span>
                  </div>
                  <div className="font-mono text-xs text-right flex gap-4">
                    <span>Total Debits: <strong>${Number(mfgPreviewData.total_debit || 0).toFixed(2)}</strong></span>
                    <span>Total Credits: <strong>${Number(mfgPreviewData.total_credit || 0).toFixed(2)}</strong></span>
                  </div>
                </div>
              </div>
            ) : null}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsMfgPreviewModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmMfgPost}
                disabled={mfgPostingLoading || mfgPreviewLoading}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <CheckCircle2 className="h-4 w-4" />
                {mfgPostingLoading ? "Posting to GL..." : "Post to General Ledger"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: MANUFACTURING REVERSAL */}
        <Dialog open={isMfgReverseModalOpen} onOpenChange={setIsMfgReverseModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-rose-600">
                <Undo2 className="h-5 w-5" />
                Reverse Production Accounting
              </DialogTitle>
              <DialogDescription>
                This will generate an offsetting reversal journal in the General Ledger for production order{" "}
                <span className="font-mono font-semibold text-foreground">
                  {selectedOrderForReverse?.order_number}
                </span>.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-xs text-rose-700 dark:text-rose-400 flex gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Audit Compliance Warning:</strong> Historical journal entries are never deleted. A mirror-image reversing entry will be posted into the active accounting period.
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Reversal Reason / Justification</Label>
                <Input
                  placeholder="e.g. Production cancellation, rework reclassification"
                  value={mfgReverseReason}
                  onChange={(e) => setMfgReverseReason(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsMfgReverseModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmMfgReverse}
                disabled={mfgPostingLoading}
                className="gap-1.5 bg-rose-600 text-white hover:bg-rose-700"
              >
                <Undo2 className="h-4 w-4" />
                {mfgPostingLoading ? "Reversing..." : "Confirm Reversal"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* DIALOG: MANUFACTURING VARIANCE ADJUSTMENT */}
        <Dialog open={isMfgVarianceModalOpen} onOpenChange={setIsMfgVarianceModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-primary" />
                Manufacturing Variance Adjustment
              </DialogTitle>
              <DialogDescription>
                Post standard vs. actual cost variance or scrap loss adjustment for production order{" "}
                <span className="font-mono font-semibold text-foreground">
                  {selectedOrderForVariance?.order_number}
                </span>.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Variance Amount ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 150.00 (positive = unfavorable DR Variance / CR WIP)"
                  value={mfgVarianceAmount}
                  onChange={(e) => setMfgVarianceAmount(e.target.value)}
                  className="h-8 text-xs font-mono"
                />
                <p className="text-[10px] text-muted-foreground">
                  Positive: Unfavorable variance (DR 5090 Variance, CR 1220 WIP). Negative: Favorable.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Reason / Justification</Label>
                <Input
                  placeholder="e.g. Raw material price variance, machine downtime loss"
                  value={mfgVarianceReason}
                  onChange={(e) => setMfgVarianceReason(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsMfgVarianceModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmMfgVariance}
                disabled={mfgVarianceLoading || !mfgVarianceAmount}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Scale className="h-4 w-4" />
                {mfgVarianceLoading ? "Posting Variance..." : "Post Variance"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========================================== */}
        {/* EXPENSES SUBLEDGER MODALS                   */}
        {/* ========================================== */}

        {/* 1. CREATE EXPENSE MODAL */}
        <Dialog open={isCreateExpenseModalOpen} onOpenChange={setIsCreateExpenseModalOpen}>
          <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary" />
                Record New Operational Expense
              </DialogTitle>
              <DialogDescription>
                Submit an employee reimbursement or direct vendor expense for managerial review and automated GL posting.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateExpenseSubmit} className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Expense Type *</Label>
                  <Select
                    value={newExpenseForm.expense_type}
                    onValueChange={(val) => setNewExpenseForm({ ...newExpenseForm, expense_type: val })}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="employee">Employee Reimbursement</SelectItem>
                      <SelectItem value="vendor">Vendor / Supplier Expense</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Expense Category</Label>
                  <Select
                    value={newExpenseForm.category}
                    onValueChange={(val) => setNewExpenseForm({ ...newExpenseForm, category: val })}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select category..." />
                    </SelectTrigger>
                    <SelectContent>
                      {expenseCategories.map((c: any) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.code} - {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {newExpenseForm.expense_type === "employee" ? (
                <div className="space-y-1.5">
                  <Label className="text-xs">Employee *</Label>
                  <Select
                    value={newExpenseForm.employee}
                    onValueChange={(val) => setNewExpenseForm({ ...newExpenseForm, employee: val })}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select employee..." />
                    </SelectTrigger>
                    <SelectContent>
                      {expenseEmployees.map((emp: any) => (
                        <SelectItem key={emp.id} value={String(emp.id)}>
                          {emp.first_name} {emp.last_name} ({emp.employee_id || emp.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Select Vendor (Optional)</Label>
                    <Select
                      value={newExpenseForm.vendor}
                      onValueChange={(val) => setNewExpenseForm({ ...newExpenseForm, vendor: val })}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Select vendor from directory..." />
                      </SelectTrigger>
                      <SelectContent>
                        {expenseVendors.map((v: any) => (
                          <SelectItem key={v.id} value={String(v.id)}>
                            {v.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Or Vendor Name (Raw)</Label>
                    <Input
                      placeholder="e.g. Acme Brewing Supplies Ltd."
                      value={newExpenseForm.vendor_name_raw}
                      onChange={(e) => setNewExpenseForm({ ...newExpenseForm, vendor_name_raw: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Expense Title *</Label>
                  <Input
                    placeholder="e.g. Brewery Cleaning Chemicals"
                    value={newExpenseForm.title}
                    onChange={(e) => setNewExpenseForm({ ...newExpenseForm, title: e.target.value })}
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Expense Date *</Label>
                  <Input
                    type="date"
                    value={newExpenseForm.expense_date}
                    onChange={(e) => setNewExpenseForm({ ...newExpenseForm, expense_date: e.target.value })}
                    className="h-9 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Net Amount ($) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newExpenseForm.amount_before_tax}
                    onChange={(e) => setNewExpenseForm({ ...newExpenseForm, amount_before_tax: e.target.value })}
                    className="h-9 text-xs font-mono"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Tax Amount ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newExpenseForm.tax_amount}
                    onChange={(e) => setNewExpenseForm({ ...newExpenseForm, tax_amount: e.target.value })}
                    className="h-9 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Payment Source *</Label>
                  <Select
                    value={newExpenseForm.payment_source}
                    onValueChange={(val) => setNewExpenseForm({ ...newExpenseForm, payment_source: val })}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="payable">
                        {newExpenseForm.expense_type === "employee" ? "Payroll Reimburse (2100)" : "Accounts Payable (2010)"}
                      </SelectItem>
                      <SelectItem value="cash">Petty Cash (1030)</SelectItem>
                      <SelectItem value="bank">Operating Bank (1010)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Description / Business Purpose</Label>
                <Input
                  placeholder="Detailed justification or project code..."
                  value={newExpenseForm.description}
                  onChange={(e) => setNewExpenseForm({ ...newExpenseForm, description: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>

              <DialogFooter className="pt-3">
                <Button type="button" variant="outline" onClick={() => setIsCreateExpenseModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createExpenseLoading}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {createExpenseLoading ? "Saving..." : "Save Draft Expense"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* 2. PREVIEW & POST MODAL */}
        <Dialog open={isExpensePreviewModalOpen} onOpenChange={setIsExpensePreviewModalOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Expense Accounting Preview & GL Posting
              </DialogTitle>
              <DialogDescription>
                Inspect balanced prospective double-entry journal lines before committing to General Ledger.
              </DialogDescription>
            </DialogHeader>

            {expensePreviewLoading ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                Generating prospective journal entry...
              </div>
            ) : expensePreviewData ? (
              <div className="space-y-4 py-2">
                {/* Meta Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-muted/40 p-3 rounded-lg text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Expense #</span>
                    <span className="font-mono font-bold">{expensePreviewData.expense_number}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Payee / Party</span>
                    <span className="font-medium truncate block">{expensePreviewData.party_name || "—"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Payment Source</span>
                    <span className="capitalize">{expensePreviewData.payment_source}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Total Amount</span>
                    <span className="font-mono font-bold text-primary">${Number(expensePreviewData.total_amount).toFixed(2)}</span>
                  </div>
                </div>

                {/* Prospective Lines Table */}
                <div className="border border-border/60 rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="text-xs">Account</TableHead>
                        <TableHead className="text-xs text-right">Debit ($)</TableHead>
                        <TableHead className="text-xs text-right">Credit ($)</TableHead>
                        <TableHead className="text-xs">Description</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {expensePreviewData.prospective_lines?.map((line: any, idx: number) => (
                        <TableRow key={idx} className="text-xs font-mono">
                          <TableCell className="font-medium font-sans">
                            <span className="font-mono text-primary font-semibold mr-1.5">{line.account_code}</span>
                            {line.account_name}
                          </TableCell>
                          <TableCell className="text-right text-emerald-600 font-bold">
                            {Number(line.debit) > 0 ? `$${Number(line.debit).toFixed(2)}` : "—"}
                          </TableCell>
                          <TableCell className="text-right text-blue-600 font-bold">
                            {Number(line.credit) > 0 ? `$${Number(line.credit).toFixed(2)}` : "—"}
                          </TableCell>
                          <TableCell className="text-[11px] font-sans text-muted-foreground truncate max-w-[200px]">
                            {line.description}
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="bg-muted/30 font-bold text-xs font-mono">
                        <TableCell>Equilibrium Total</TableCell>
                        <TableCell className="text-right text-emerald-600">
                          ${Number(expensePreviewData.total_debit || expensePreviewData.total_amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-blue-600">
                          ${Number(expensePreviewData.total_credit || expensePreviewData.total_amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-[11px] text-emerald-600 font-sans">Balanced (DR = CR)</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                {/* Posting Options */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <Label className="text-xs">GL Posting Date</Label>
                    <Input
                      type="date"
                      value={expensePostDate}
                      onChange={(e) => setExpensePostDate(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Journal Memo / Notes</Label>
                    <Input
                      placeholder="Optional posting memo..."
                      value={expensePostNotes}
                      onChange={(e) => setExpensePostNotes(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <DialogFooter className="pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsExpensePreviewModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleConfirmPostExpense}
                    disabled={expensePostingLoading}
                    className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <Landmark className="h-4 w-4" />
                    {expensePostingLoading ? "Posting to GL..." : "Confirm & Post to General Ledger"}
                  </Button>
                </DialogFooter>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>

        {/* 3. REVERSAL MODAL */}
        <Dialog open={isExpenseReverseModalOpen} onOpenChange={setIsExpenseReverseModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-rose-600">
                <Undo2 className="h-5 w-5" />
                Reverse Expense Accounting
              </DialogTitle>
              <DialogDescription>
                Create a mirrored reversal journal entry (swapping debits and credits) and mark expense as reversed.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-600 dark:text-amber-400">
                Reversing Expense <strong>#{selectedExpenseForReverse?.expense_number}</strong> (${Number(selectedExpenseForReverse?.total_amount || 0).toFixed(2)}) will automatically reverse the General Ledger postings.
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Reversal Reason *</Label>
                <Input
                  placeholder="e.g. Duplicate entry, incorrect vendor, personal expense error"
                  value={expenseReverseReason}
                  onChange={(e) => setExpenseReverseReason(e.target.value)}
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Reversal Date</Label>
                <Input
                  type="date"
                  value={expenseReverseDate}
                  onChange={(e) => setExpenseReverseDate(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsExpenseReverseModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmReverseExpense}
                disabled={expenseReverseLoading || !expenseReverseReason.trim()}
                className="gap-1.5 bg-rose-600 text-white hover:bg-rose-700"
              >
                <Undo2 className="h-4 w-4" />
                {expenseReverseLoading ? "Reversing..." : "Confirm Reversal"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 4. EXPENSE DETAIL & AUDIT LOG MODAL */}
        <Dialog open={isExpenseDetailModalOpen} onOpenChange={setIsExpenseDetailModalOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary" />
                Expense Details & Audit Trail
              </DialogTitle>
              <DialogDescription>
                Comprehensive record, accounting status, digital receipt, and audit log history.
              </DialogDescription>
            </DialogHeader>

            {expenseDetailLoading ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                Loading details...
              </div>
            ) : selectedExpenseDetail ? (
              <div className="space-y-4 py-2">
                {/* Metadata Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted/40 p-3 rounded-lg text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Expense #</span>
                    <span className="font-mono font-bold text-primary">{selectedExpenseDetail.expense_number}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Expense Date</span>
                    <span>{selectedExpenseDetail.expense_date}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Type & Payee</span>
                    <span className="font-medium">{selectedExpenseDetail.employee_name || selectedExpenseDetail.vendor_name || selectedExpenseDetail.vendor_name_raw || "—"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Category</span>
                    <span>{selectedExpenseDetail.category_name || "Uncategorized"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Payment Source</span>
                    <span className="capitalize">{selectedExpenseDetail.payment_source}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Net / Tax / Total</span>
                    <span className="font-mono font-bold">${Number(selectedExpenseDetail.total_amount).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Approval Status</span>
                    <span className="capitalize font-semibold">{selectedExpenseDetail.approval_status}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Accounting Status</span>
                    <span className="capitalize font-semibold">{selectedExpenseDetail.accounting_status}</span>
                  </div>
                </div>

                {/* Receipt View */}
                {selectedExpenseDetail.receipt_url && (
                  <div className="p-3 border border-border/60 rounded-lg flex items-center justify-between bg-card">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      <span className="text-xs font-medium">Digital Receipt Document</span>
                    </div>
                    <a
                      href={selectedExpenseDetail.receipt_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      View / Download Receipt →
                    </a>
                  </div>
                )}

                {/* Journal Entry Info */}
                {selectedExpenseDetail.journal_entry && (
                  <div className="border border-border/60 rounded-lg p-3 space-y-2 bg-card">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="flex items-center gap-1.5">
                        <Landmark className="h-4 w-4 text-emerald-600" />
                        Posted Journal Entry #{selectedExpenseDetail.journal_entry.entry_number}
                      </span>
                      <Badge className="bg-emerald-600 text-white text-[10px]">POSTED</Badge>
                    </div>
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="text-[11px]">Account</TableHead>
                          <TableHead className="text-[11px] text-right">Debit ($)</TableHead>
                          <TableHead className="text-[11px] text-right">Credit ($)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedExpenseDetail.journal_entry.lines?.map((line: any) => (
                          <TableRow key={line.id} className="text-xs font-mono">
                            <TableCell className="font-sans font-medium">{line.account_name}</TableCell>
                            <TableCell className="text-right text-emerald-600">
                              {Number(line.debit) > 0 ? `$${Number(line.debit).toFixed(2)}` : "—"}
                            </TableCell>
                            <TableCell className="text-right text-blue-600">
                              {Number(line.credit) > 0 ? `$${Number(line.credit).toFixed(2)}` : "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {/* Audit Logs */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <History className="h-4 w-4 text-primary" />
                    Audit Trail History
                  </h4>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {selectedExpenseDetail.audit_logs?.map((log: any) => (
                      <div key={log.id} className="text-xs p-2 rounded-md bg-muted/30 border border-border/40 flex items-start justify-between">
                        <div>
                          <span className="font-semibold capitalize text-primary mr-2">{log.action}</span>
                          <span className="text-muted-foreground">{log.notes || ""}</span>
                        </div>
                        <div className="text-right text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                          <div>{log.actor_name || "System"}</div>
                          <div>{new Date(log.created_at).toLocaleString()}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <DialogFooter className="pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsExpenseDetailModalOpen(false)}>
                    Close
                  </Button>
                </DialogFooter>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>

        {/* 5. UPLOAD RECEIPT MODAL */}
        <Dialog open={isReceiptUploadModalOpen} onOpenChange={setIsReceiptUploadModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-primary" />
                Attach Digital Receipt
              </DialogTitle>
              <DialogDescription>
                Upload receipt or invoice image/PDF for #{selectedExpenseForReceipt?.expense_number}.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Select Document (.pdf, .jpg, .png max 10MB)</Label>
                <Input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setReceiptFile(f);
                  }}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsReceiptUploadModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmReceiptUpload}
                disabled={receiptUploadLoading || !receiptFile}
                className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Upload className="h-4 w-4" />
                {receiptUploadLoading ? "Uploading..." : "Attach Receipt"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}

// Tree Node Recursive Component
function AccountTreeNode({
  account,
  level,
  onEdit,
  onDelete,
  forceOpen = false,
}: {
  account: any;
  level: number;
  onEdit: (acc: any) => void;
  onDelete: (id: number, code: string) => void;
  forceOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    if (forceOpen) {
      setIsOpen(true);
    }
  }, [forceOpen]);

  const hasChildren = account.children && account.children.length > 0;

  return (
    <div className="text-sm">
      <div
        className={`flex items-center justify-between py-2 px-3 hover:bg-muted/40 transition-colors rounded-md ${
          level === 0 ? "font-semibold bg-muted/20 my-1" : ""
        }`}
        style={{ paddingLeft: `${level * 24 + 12}px` }}
      >
        <div className="flex items-center gap-2 flex-1">
          {hasChildren ? (
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="h-5 w-5 flex items-center justify-center text-muted-foreground hover:text-foreground"
            >
              {(isOpen || forceOpen) ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          ) : (
            <div className="w-5" />
          )}

          <span className="font-mono text-xs font-semibold text-primary">{account.code}</span>
          <span className="text-foreground">{account.name}</span>

          <Badge
            variant="outline"
            className={`text-[10px] ml-2 capitalize ${
              CATEGORY_COLORS[account.account_type_category] || ""
            }`}
          >
            {account.account_type_category}
          </Badge>

          <Badge variant="secondary" className="text-[9px] uppercase">
            {account.account_type_normal_balance}
          </Badge>
        </div>

        <div className="flex items-center gap-1 opacity-0 hover:opacity-100 group-hover:opacity-100 transition-opacity">
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6"
            onClick={() => onEdit(account)}
          >
            <Edit3 className="h-3 w-3" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6 text-rose-500"
            onClick={() => onDelete(account.id, account.code)}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {hasChildren && (isOpen || forceOpen) && (
        <div className="border-l border-border/40 ml-4">
          {account.children.map((child: any) => (
            <AccountTreeNode
              key={child.id}
              account={child}
              level={level + 1}
              onEdit={onEdit}
              onDelete={onDelete}
              forceOpen={forceOpen}
            />
          ))}
        </div>
      )}
    </div>
  );
}
