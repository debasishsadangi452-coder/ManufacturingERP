import React, { useState, useEffect } from "react";
import {
  Landmark,
  Plus,
  Search,
  RefreshCw,
  Upload,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  History,
  Shield,
  Layers,
  Sparkles,
  ExternalLink,
  RotateCcw,
  CheckCheck,
  Check,
  CreditCard,
  Building2,
  DollarSign,
  FileText,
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
  getBankingSummary,
  getBankAccounts,
  createBankAccount,
  updateBankAccount,
  toggleBankAccountActive,
  setBankAccountOpeningBalance,
  importBankStatement,
  getBankAccountUnreconciledQueue,
  getBankTransactions,
  recordBankDeposit,
  recordBankWithdrawal,
  recordBankTransfer,
  getBankReconciliations,
  reconcileBankAccount,
  reopenBankReconciliation,
  getReconciliationClearedItems,
} from "@/lib/api";

interface BankingTabProps {
  accounts: any[];
  currency?: string;
}

export const BankingTab: React.FC<BankingTabProps> = ({ accounts, currency = "USD" }) => {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [reconciliations, setReconciliations] = useState<any[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<string>("accounts");

  // Filters for transactions
  const [searchQuery, setSearchQuery] = useState("");
  const [directionFilter, setDirectionFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedAccountId, setSelectedAccountId] = useState("all");

  // Reconciliation Workspace State
  const [reconcileAccount, setReconcileAccount] = useState<any>(null);
  const [unreconciledData, setUnreconciledData] = useState<any>(null);
  const [queueLoading, setQueueLoading] = useState(false);
  const [selectedTxnIds, setSelectedTxnIds] = useState<number[]>([]);
  const [selectedJlIds, setSelectedJlIds] = useState<number[]>([]);
  const [statementDate, setStatementDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [statementBalance, setStatementBalance] = useState<string>("");
  const [reconciliationNotes, setReconciliationNotes] = useState<string>("");
  const [isSubmittingRec, setIsSubmittingRec] = useState(false);

  // Modals
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountForm, setAccountForm] = useState({
    account_name: "",
    bank_name: "",
    account_number: "",
    routing_number: "",
    swift_bic: "",
    account_type: "checking",
    currency: "USD",
    gl_account: "",
    description: "",
  });

  const [isOpeningBalanceModalOpen, setIsOpeningBalanceModalOpen] = useState(false);
  const [targetAccountForOB, setTargetAccountForOB] = useState<any>(null);
  const [obForm, setObForm] = useState({
    amount: "",
    date: new Date().toISOString().split("T")[0],
    equity_account: "",
    notes: "",
  });

  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositForm, setDepositForm] = useState({
    bank_account: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
    offset_account: "",
    description: "",
    reference: "",
    counterparty: "",
  });

  const [isWithdrawalModalOpen, setIsWithdrawalModalOpen] = useState(false);
  const [withdrawalForm, setWithdrawalForm] = useState({
    bank_account: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
    offset_account: "",
    description: "",
    reference: "",
    counterparty: "",
    transaction_type: "withdrawal",
  });

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({
    from_account: "",
    to_account: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
    description: "",
    reference: "",
  });

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importAccount, setImportAccount] = useState<any>(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const [isClearedItemsModalOpen, setIsClearedItemsModalOpen] = useState(false);
  const [clearedItems, setClearedItems] = useState<any>(null);

  // Filter leaf accounts for dropdowns
  const leafAccounts = accounts.filter((acc) => !acc.is_header && acc.is_active);
  const equityAccounts = leafAccounts.filter((acc) => acc.account_type_category === "equity");
  const assetAccounts = leafAccounts.filter((acc) => acc.account_type_category === "asset");

  const loadData = async () => {
    setLoading(true);
    try {
      const [sumRes, accRes, txnRes, recRes] = await Promise.all([
        getBankingSummary(),
        getBankAccounts(),
        getBankTransactions({
          search: searchQuery || undefined,
          direction: directionFilter !== "all" ? directionFilter : undefined,
          transaction_type: typeFilter !== "all" ? typeFilter : undefined,
          reconciliation_status: statusFilter !== "all" ? statusFilter : undefined,
          bank_account: selectedAccountId !== "all" ? selectedAccountId : undefined,
        }),
        getBankReconciliations(),
      ]);
      setSummary(sumRes.data);
      setBankAccounts(accRes.data);
      setTransactions(txnRes.data);
      setReconciliations(recRes.data);

      if (accRes.data.length > 0 && !reconcileAccount) {
        setReconcileAccount(accRes.data[0]);
      }
    } catch (err: any) {
      console.error("Error loading banking data:", err);
      toast.error("Failed to load banking data", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchQuery, directionFilter, typeFilter, statusFilter, selectedAccountId]);

  useEffect(() => {
    if (reconcileAccount) {
      loadUnreconciledQueue(reconcileAccount.id);
    }
  }, [reconcileAccount]);

  const loadUnreconciledQueue = async (accId: number | string) => {
    setQueueLoading(true);
    try {
      const res = await getBankAccountUnreconciledQueue(accId);
      setUnreconciledData(res.data);
      setSelectedTxnIds([]);
      setSelectedJlIds([]);
    } catch (err: any) {
      console.error("Failed to load unreconciled queue:", err);
      toast.error("Failed to load unreconciled transactions", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setQueueLoading(false);
    }
  };

  // Actions
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountForm.account_name || !accountForm.bank_name || !accountForm.account_number || !accountForm.gl_account) {
      toast.error("Please fill in all required fields.");
      return;
    }
    try {
      await createBankAccount(accountForm);
      toast.success("Bank account created successfully!");
      setIsAccountModalOpen(false);
      setAccountForm({
        account_name: "",
        bank_name: "",
        account_number: "",
        routing_number: "",
        swift_bic: "",
        account_type: "checking",
        currency: "USD",
        gl_account: "",
        description: "",
      });
      loadData();
    } catch (err: any) {
      toast.error("Failed to create bank account", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleToggleActive = async (account: any) => {
    try {
      const res = await toggleBankAccountActive(account.id);
      toast.success(`Bank account ${res.data.is_active ? "activated" : "deactivated"}.`);
      loadData();
    } catch (err: any) {
      toast.error("Failed to toggle status", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handlePostOpeningBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetAccountForOB || !obForm.amount || !obForm.date) {
      toast.error("Please specify amount and effective date.");
      return;
    }
    try {
      await setBankAccountOpeningBalance(targetAccountForOB.id, {
        amount: obForm.amount,
        date: obForm.date,
        equity_account: obForm.equity_account || undefined,
        notes: obForm.notes,
      });
      toast.success("Opening balance successfully posted to General Ledger!");
      setIsOpeningBalanceModalOpen(false);
      loadData();
    } catch (err: any) {
      toast.error("Failed to record opening balance", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositForm.bank_account || !depositForm.amount || !depositForm.offset_account) {
      toast.error("Bank account, amount, and offset account are required.");
      return;
    }
    try {
      await recordBankDeposit(depositForm);
      toast.success("Deposit recorded and posted to General Ledger!");
      setIsDepositModalOpen(false);
      setDepositForm({
        bank_account: "",
        amount: "",
        date: new Date().toISOString().split("T")[0],
        offset_account: "",
        description: "",
        reference: "",
        counterparty: "",
      });
      loadData();
    } catch (err: any) {
      toast.error("Failed to record deposit", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawalForm.bank_account || !withdrawalForm.amount || !withdrawalForm.offset_account) {
      toast.error("Bank account, amount, and offset account are required.");
      return;
    }
    try {
      await recordBankWithdrawal(withdrawalForm);
      toast.success("Withdrawal recorded and posted to General Ledger!");
      setIsWithdrawalModalOpen(false);
      setWithdrawalForm({
        bank_account: "",
        amount: "",
        date: new Date().toISOString().split("T")[0],
        offset_account: "",
        description: "",
        reference: "",
        counterparty: "",
        transaction_type: "withdrawal",
      });
      loadData();
    } catch (err: any) {
      toast.error("Failed to record withdrawal", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferForm.from_account || !transferForm.to_account || !transferForm.amount) {
      toast.error("Please specify source account, destination account, and amount.");
      return;
    }
    if (transferForm.from_account === transferForm.to_account) {
      toast.error("Source and destination accounts must be different.");
      return;
    }
    try {
      await recordBankTransfer(transferForm);
      toast.success("Internal transfer successfully posted between bank accounts!");
      setIsTransferModalOpen(false);
      setTransferForm({
        from_account: "",
        to_account: "",
        amount: "",
        date: new Date().toISOString().split("T")[0],
        description: "",
        reference: "",
      });
      loadData();
    } catch (err: any) {
      toast.error("Failed to record transfer", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleImportStatement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importAccount || !importFile) {
      toast.error("Please select a bank account and upload a CSV statement file.");
      return;
    }
    setIsImporting(true);
    try {
      const formData = new FormData();
      formData.append("file", importFile);
      const res = await importBankStatement(importAccount.id, formData);
      toast.success(`Statement import completed!`, {
        description: `${res.data.imported_count} transactions imported, ${res.data.skipped_count} duplicate rows skipped.`,
      });
      setIsImportModalOpen(false);
      setImportFile(null);
      loadData();
    } catch (err: any) {
      toast.error("Statement import failed", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleExecuteReconciliation = async () => {
    if (!reconcileAccount || !statementBalance) {
      toast.error("Please enter the external statement ending balance.");
      return;
    }
    setIsSubmittingRec(true);
    try {
      const res = await reconcileBankAccount({
        bank_account: reconcileAccount.id,
        statement_date: statementDate,
        statement_balance: statementBalance,
        transaction_ids: selectedTxnIds,
        journal_line_ids: selectedJlIds,
        notes: reconciliationNotes,
      });
      toast.success("Bank reconciliation completed successfully!", {
        description: `Reconciliation ${res.data.reconciliation.reconciliation_number} cleared ${selectedTxnIds.length} statement items and ${selectedJlIds.length} GL lines.`,
      });
      setSelectedTxnIds([]);
      setSelectedJlIds([]);
      setStatementBalance("");
      setReconciliationNotes("");
      loadData();
      loadUnreconciledQueue(reconcileAccount.id);
    } catch (err: any) {
      toast.error("Reconciliation failed", {
        description: err.response?.data?.error || err.message,
      });
    } finally {
      setIsSubmittingRec(false);
    }
  };

  const handleReopenReconciliation = async (rec: any) => {
    if (!confirm(`Are you sure you want to reopen reconciliation ${rec.reconciliation_number}? All cleared items will be returned to unreconciled status.`)) {
      return;
    }
    try {
      await reopenBankReconciliation(rec.id, { reason: "Manager manual adjustment" });
      toast.success(`Reconciliation ${rec.reconciliation_number} reopened.`);
      loadData();
      if (reconcileAccount && reconcileAccount.id === rec.bank_account) {
        loadUnreconciledQueue(reconcileAccount.id);
      }
    } catch (err: any) {
      toast.error("Failed to reopen reconciliation", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  const handleViewClearedItems = async (rec: any) => {
    try {
      const res = await getReconciliationClearedItems(rec.id);
      setClearedItems(res.data);
      setIsClearedItemsModalOpen(true);
    } catch (err: any) {
      toast.error("Failed to fetch cleared items", {
        description: err.response?.data?.error || err.message,
      });
    }
  };

  // Helper calculation for live reconciliation difference
  const currentStartingBal = Number(reconcileAccount?.reconciled_balance || 0);
  const targetEndingBal = statementBalance !== "" ? Number(statementBalance) : currentStartingBal;
  const clearedTxnsTotal = (unreconciledData?.bank_transactions || [])
    .filter((t: any) => selectedTxnIds.includes(t.id))
    .reduce((sum: number, t: any) => sum + (t.direction === "inflow" ? Number(t.amount) : -Number(t.amount)), 0);
  const calculatedClearedEnding = currentStartingBal + clearedTxnsTotal;
  const liveDiscrepancy = targetEndingBal - calculatedClearedEnding;

  return (
    <div className="space-y-6">
      {/* Top Header & Global Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-4 rounded-xl border border-border/60 shadow-xs">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <Landmark className="h-5 w-5 text-emerald-500" />
            Cash & Bank Management (Subledger)
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage institutional bank accounts, cash drawers, statement imports, two-sided matching, and General Ledger reconciliations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsTransferModalOpen(true)}
            className="gap-1.5 text-xs h-8"
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-blue-500" />
            Transfer
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsWithdrawalModalOpen(true)}
            className="gap-1.5 text-xs h-8"
          >
            <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" />
            Withdrawal
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsDepositModalOpen(true)}
            className="gap-1.5 text-xs h-8"
          >
            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" />
            Deposit
          </Button>
          <Button
            size="sm"
            onClick={() => setIsAccountModalOpen(true)}
            className="gap-1.5 text-xs h-8 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Bank Account
          </Button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border border-border/60 bg-card/60 backdrop-blur-xs">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Book GL Cash Balance</p>
              <p className="text-xl font-bold mt-0.5 text-emerald-600 dark:text-emerald-400">
                ${Number(summary?.total_book_balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {summary?.active_accounts_count || 0} active institutional accounts
              </p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Landmark className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur-xs">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Cleared Reconciled Total</p>
              <p className="text-xl font-bold mt-0.5 text-blue-600 dark:text-blue-400">
                ${Number(summary?.total_reconciled_balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Audited bank statement balances
              </p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <CheckCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur-xs">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Unreconciled Difference</p>
              <p className={`text-xl font-bold mt-0.5 ${
                Math.abs(Number(summary?.total_unreconciled_difference || 0)) < 0.01
                  ? "text-muted-foreground"
                  : "text-amber-600 dark:text-amber-400"
              }`}>
                ${Number(summary?.total_unreconciled_difference || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {Math.abs(Number(summary?.total_unreconciled_difference || 0)) < 0.01 ? "All accounts balanced" : "Pending matching items"}
              </p>
            </div>
            <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
              Math.abs(Number(summary?.total_unreconciled_difference || 0)) < 0.01
                ? "bg-emerald-500/10 text-emerald-600"
                : "bg-amber-500/10 text-amber-600"
            }`}>
              <Shield className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60 bg-card/60 backdrop-blur-xs">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Pending Transactions</p>
              <p className="text-xl font-bold mt-0.5">
                {summary?.unreconciled_transactions_count || 0}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {summary?.completed_reconciliations_count || 0} reconciliation cycles completed
              </p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <History className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sub Tabs Container */}
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="space-y-4">
        <TabsList className="bg-card border border-border/60 p-1">
          <TabsTrigger value="accounts" className="gap-2 text-xs">
            <Building2 className="h-3.5 w-3.5" />
            Bank Accounts ({bankAccounts.length})
          </TabsTrigger>
          <TabsTrigger value="transactions" className="gap-2 text-xs">
            <Layers className="h-3.5 w-3.5" />
            Transactions Subledger ({transactions.length})
          </TabsTrigger>
          <TabsTrigger value="reconciliation" className="gap-2 text-xs">
            <CheckCheck className="h-3.5 w-3.5" />
            Bank Reconciliation & History
          </TabsTrigger>
        </TabsList>

        {/* ------------------------------------------------------------- */}
        {/* SUBTAB 1: BANK ACCOUNTS MASTER */}
        {/* ------------------------------------------------------------- */}
        <TabsContent value="accounts" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {bankAccounts.map((acc: any) => {
              const diff = Number(acc.unreconciled_difference || 0);
              const isBalanced = Math.abs(diff) < 0.01;
              return (
                <Card key={acc.id} className="border border-border/70 hover:border-primary/50 transition-all bg-card shadow-xs flex flex-col justify-between">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge variant="outline" className="text-[10px] uppercase font-mono tracking-wider mb-1">
                          {acc.account_type.replace("_", " ")} • {acc.currency}
                        </Badge>
                        <CardTitle className="text-base font-semibold text-foreground">
                          {acc.account_name}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          {acc.bank_name} • <span className="font-mono">{acc.masked_account_number}</span>
                        </CardDescription>
                      </div>
                      <Badge variant={acc.is_active ? "secondary" : "destructive"} className="text-[10px]">
                        {acc.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-2 space-y-3">
                    <div className="bg-muted/40 p-2.5 rounded-lg space-y-1.5 text-xs font-mono">
                      <div className="flex justify-between items-center text-muted-foreground">
                        <span>Linked GL Account:</span>
                        <span className="text-foreground font-semibold">{acc.gl_account_code} - {acc.gl_account_name}</span>
                      </div>
                      <div className="flex justify-between items-center text-muted-foreground">
                        <span>Book GL Balance:</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">${Number(acc.current_gl_balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between items-center text-muted-foreground">
                        <span>Reconciled Balance:</span>
                        <span className="text-blue-600 dark:text-blue-400 font-bold">${Number(acc.reconciled_balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between items-center border-t border-border/40 pt-1">
                        <span className="text-muted-foreground">Discrepancy:</span>
                        <span className={isBalanced ? "text-muted-foreground" : "text-amber-600 dark:text-amber-400 font-bold"}>
                          ${diff.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] text-muted-foreground flex justify-between">
                      <span>Opening: ${Number(acc.opening_balance).toLocaleString(undefined, { minimumFractionDigits: 2 })} ({acc.opening_balance_posted ? "Posted" : "Pending"})</span>
                      <span>Last Rec: {acc.last_reconciliation_date || "None"}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 border-t border-border/40 pt-3">
                      {!acc.opening_balance_posted && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-[11px] h-7 px-2 gap-1 text-primary hover:bg-primary/10"
                          onClick={() => {
                            setTargetAccountForOB(acc);
                            setIsOpeningBalanceModalOpen(true);
                          }}
                        >
                          <Sparkles className="h-3 w-3" />
                          Set Opening Bal
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-[11px] h-7 px-2 gap-1"
                        onClick={() => {
                          setImportAccount(acc);
                          setIsImportModalOpen(true);
                        }}
                      >
                        <Upload className="h-3 w-3" />
                        Import CSV
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-[11px] h-7 px-2 gap-1"
                        onClick={() => {
                          setReconcileAccount(acc);
                          setActiveSubTab("reconciliation");
                        }}
                      >
                        <CheckCheck className="h-3 w-3" />
                        Reconcile
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-[11px] h-7 px-2 text-muted-foreground hover:text-foreground ml-auto"
                        onClick={() => handleToggleActive(acc)}
                      >
                        {acc.is_active ? "Deactivate" : "Activate"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* ------------------------------------------------------------- */}
        {/* SUBTAB 2: TRANSACTIONS SUBLEDGER */}
        {/* ------------------------------------------------------------- */}
        <TabsContent value="transactions" className="space-y-4">
          <Card className="border border-border/60">
            <CardHeader className="p-4 pb-2 border-b border-border/40">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative min-w-[200px] flex-1 max-w-sm">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search description, reference, external ID..."
                      className="pl-8 text-xs h-8"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                    <SelectTrigger className="w-[180px] text-xs h-8">
                      <SelectValue placeholder="All Bank Accounts" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Bank Accounts</SelectItem>
                      {bankAccounts.map((a: any) => (
                        <SelectItem key={a.id} value={String(a.id)}>{a.account_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={directionFilter} onValueChange={setDirectionFilter}>
                    <SelectTrigger className="w-[130px] text-xs h-8">
                      <SelectValue placeholder="Direction" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Directions</SelectItem>
                      <SelectItem value="inflow">Inflow (Deposit)</SelectItem>
                      <SelectItem value="outflow">Outflow (Withdrawal)</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[140px] text-xs h-8">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="unreconciled">Unreconciled</SelectItem>
                      <SelectItem value="reconciled">Reconciled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs" onClick={loadData}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs">
                      <TableHead>Date</TableHead>
                      <TableHead>Account</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Description / Reference</TableHead>
                      <TableHead>Counterparty</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Reconciled</TableHead>
                      <TableHead>Journal Entry</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs">
                    {transactions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          No transactions found matching criteria.
                        </TableCell>
                      </TableRow>
                    ) : (
                      transactions.map((t: any) => {
                        const isInflow = t.direction === "inflow";
                        return (
                          <TableRow key={t.id} className="hover:bg-muted/30">
                            <TableCell className="font-mono whitespace-nowrap">{t.transaction_date}</TableCell>
                            <TableCell className="font-medium whitespace-nowrap">{t.bank_account_name}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[10px] capitalize">
                                {t.transaction_type.replace("_", " ")}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-xs truncate">
                              <p className="font-medium truncate">{t.description || "—"}</p>
                              {t.reference && <p className="text-[10px] text-muted-foreground font-mono">Ref: {t.reference}</p>}
                              {t.external_id && <p className="text-[10px] text-muted-foreground font-mono truncate">Ext ID: {t.external_id}</p>}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">{t.counterparty || "—"}</TableCell>
                            <TableCell className={`text-right font-mono font-bold whitespace-nowrap ${
                              isInflow ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                            }`}>
                              {isInflow ? "+" : "-"}${Number(t.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell>
                              <Badge variant={t.reconciliation_status === "reconciled" ? "secondary" : "outline"} className={`text-[10px] ${
                                t.reconciliation_status === "reconciled" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : "text-amber-600"
                              }`}>
                                {t.reconciliation_status === "reconciled" ? "Cleared" : "Uncleared"}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-[11px] whitespace-nowrap">
                              {t.journal_entry_number ? (
                                <span className="text-primary">{t.journal_entry_number}</span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ------------------------------------------------------------- */}
        {/* SUBTAB 3: BANK RECONCILIATION WORKSPACE */}
        {/* ------------------------------------------------------------- */}
        <TabsContent value="reconciliation" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Reconciliation Config & Summary Card */}
            <Card className="border border-border/70 lg:col-span-1 space-y-4 p-4">
              <div>
                <Label className="text-xs font-semibold">Select Account to Reconcile</Label>
                <Select
                  value={reconcileAccount ? String(reconcileAccount.id) : ""}
                  onValueChange={(val) => {
                    const acc = bankAccounts.find((a: any) => String(a.id) === val);
                    setReconcileAccount(acc);
                  }}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue placeholder="Choose Bank Account" />
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts.map((a: any) => (
                      <SelectItem key={a.id} value={String(a.id)}>{a.account_name} ({a.bank_name})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3 border-t border-border/40 pt-3">
                <div>
                  <Label className="text-xs">Statement Ending Cut-Off Date</Label>
                  <Input
                    type="date"
                    value={statementDate}
                    onChange={(e) => setStatementDate(e.target.value)}
                    className="mt-1 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs">External Bank Statement Ending Balance</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 25000.00"
                    value={statementBalance}
                    onChange={(e) => setStatementBalance(e.target.value)}
                    className="mt-1 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <Label className="text-xs">Reconciliation Memo / Notes</Label>
                  <Input
                    placeholder="Monthly statement audit"
                    value={reconciliationNotes}
                    onChange={(e) => setReconciliationNotes(e.target.value)}
                    className="mt-1 text-xs"
                  />
                </div>
              </div>

              {/* Dynamic Live Balance Math Box */}
              <div className="bg-muted/50 p-3.5 rounded-lg border border-border/60 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Previous Reconciled:</span>
                  <span className="font-semibold">${currentStartingBal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Selected Net Cleared:</span>
                  <span className="font-semibold text-primary">
                    {clearedTxnsTotal >= 0 ? "+" : ""}${clearedTxnsTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border/40 pt-1">
                  <span className="text-muted-foreground">Calculated Book Balance:</span>
                  <span className="font-bold text-emerald-600">${calculatedClearedEnding.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Target Statement Balance:</span>
                  <span className="font-bold text-blue-600">${targetEndingBal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between border-t border-border/40 pt-1">
                  <span className="font-semibold">Reconciliation Discrepancy:</span>
                  <span className={`font-bold ${Math.abs(liveDiscrepancy) < 0.01 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600"}`}>
                    ${liveDiscrepancy.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <Button
                className="w-full text-xs font-semibold gap-2"
                onClick={handleExecuteReconciliation}
                disabled={isSubmittingRec || !reconcileAccount || !statementBalance}
              >
                <CheckCheck className="h-4 w-4" />
                {isSubmittingRec ? "Reconciling..." : "Complete Bank Reconciliation"}
              </Button>
            </Card>

            {/* Unreconciled Items Queues (Two-Sided) */}
            <div className="lg:col-span-2 space-y-4">
              <Card className="border border-border/60">
                <CardHeader className="p-3.5 pb-2 border-b border-border/40 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold">Unreconciled Bank Transactions Queue</CardTitle>
                    <CardDescription className="text-xs">
                      Check items that match your bank statement to clear them.
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs font-mono">
                    {selectedTxnIds.length} Selected
                  </Badge>
                </CardHeader>
                <CardContent className="p-0 max-h-60 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="text-xs">
                        <TableHead className="w-10">Select</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Ref</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-xs">
                      {(unreconciledData?.bank_transactions || []).length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                            No unreconciled bank transactions.
                          </TableCell>
                        </TableRow>
                      ) : (
                        (unreconciledData?.bank_transactions || []).map((t: any) => {
                          const isSelected = selectedTxnIds.includes(t.id);
                          return (
                            <TableRow
                              key={t.id}
                              className={`cursor-pointer hover:bg-muted/40 ${isSelected ? "bg-primary/5" : ""}`}
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedTxnIds(selectedTxnIds.filter((id) => id !== t.id));
                                } else {
                                  setSelectedTxnIds([...selectedTxnIds, t.id]);
                                }
                              }}
                            >
                              <TableCell className="w-10">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {}}
                                  className="rounded border-border"
                                />
                              </TableCell>
                              <TableCell className="font-mono whitespace-nowrap">{t.transaction_date}</TableCell>
                              <TableCell className="max-w-[200px] truncate">{t.description}</TableCell>
                              <TableCell className="font-mono text-muted-foreground">{t.reference || "—"}</TableCell>
                              <TableCell className={`text-right font-mono font-bold ${
                                t.direction === "inflow" ? "text-emerald-600" : "text-rose-600"
                              }`}>
                                {t.direction === "inflow" ? "+" : "-"}${Number(t.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              {/* Unreconciled General Ledger Journal Lines */}
              <Card className="border border-border/60">
                <CardHeader className="p-3.5 pb-2 border-b border-border/40 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold">General Ledger Journal Entries ({reconcileAccount?.gl_account_code})</CardTitle>
                    <CardDescription className="text-xs">
                      Posted journal lines for this bank GL account awaiting statement verification.
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs font-mono">
                    {selectedJlIds.length} Selected
                  </Badge>
                </CardHeader>
                <CardContent className="p-0 max-h-60 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="text-xs">
                        <TableHead className="w-10">Select</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Entry #</TableHead>
                        <TableHead>Memo</TableHead>
                        <TableHead className="text-right">Debit</TableHead>
                        <TableHead className="text-right">Credit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-xs">
                      {(unreconciledData?.journal_lines || []).length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                            No un-reconciled journal lines for this bank account.
                          </TableCell>
                        </TableRow>
                      ) : (
                        (unreconciledData?.journal_lines || []).map((jl: any) => {
                          const isSelected = selectedJlIds.includes(jl.id);
                          return (
                            <TableRow
                              key={jl.id}
                              className={`cursor-pointer hover:bg-muted/40 ${isSelected ? "bg-primary/5" : ""}`}
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedJlIds(selectedJlIds.filter((id) => id !== jl.id));
                                } else {
                                  setSelectedJlIds([...selectedJlIds, jl.id]);
                                }
                              }}
                            >
                              <TableCell className="w-10">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {}}
                                  className="rounded border-border"
                                />
                              </TableCell>
                              <TableCell className="font-mono whitespace-nowrap">{jl.transaction_date}</TableCell>
                              <TableCell className="font-mono text-primary whitespace-nowrap">{jl.journal_entry_number}</TableCell>
                              <TableCell className="max-w-[200px] truncate">{jl.description}</TableCell>
                              <TableCell className="text-right font-mono text-emerald-600">
                                {Number(jl.debit) > 0 ? `$${Number(jl.debit).toFixed(2)}` : "—"}
                              </TableCell>
                              <TableCell className="text-right font-mono text-rose-600">
                                {Number(jl.credit) > 0 ? `$${Number(jl.credit).toFixed(2)}` : "—"}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Historical Reconciliation Cycles */}
          <Card className="border border-border/60">
            <CardHeader className="p-4 pb-2 border-b border-border/40">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <History className="h-4 w-4 text-primary" />
                Audit Trail & Historical Reconciliation Cycles
              </CardTitle>
              <CardDescription className="text-xs">
                Immutable records of past reconciliations with option to inspect cleared items or reopen cycles.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="text-xs">
                    <TableHead>Cycle #</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Statement Cut-Off</TableHead>
                    <TableHead className="text-right">Starting Bal</TableHead>
                    <TableHead className="text-right">Reconciled Bal</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reconciled By</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {reconciliations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-6 text-muted-foreground">
                        No reconciliation history yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    reconciliations.map((rec: any) => (
                      <TableRow key={rec.id} className="hover:bg-muted/30">
                        <TableCell className="font-mono font-bold text-primary">{rec.reconciliation_number}</TableCell>
                        <TableCell>{rec.bank_account_name}</TableCell>
                        <TableCell className="font-mono">{rec.statement_date}</TableCell>
                        <TableCell className="text-right font-mono">${Number(rec.starting_balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                        <TableCell className="text-right font-mono font-bold text-emerald-600">${Number(rec.reconciled_balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                        <TableCell>
                          <Badge variant={rec.status === "completed" ? "secondary" : "outline"} className={`text-[10px] ${
                            rec.status === "completed" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : "text-amber-600"
                          }`}>
                            {rec.status.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>{rec.reconciled_by_name || "System"}</TableCell>
                        <TableCell className="text-right space-x-1 whitespace-nowrap">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-[11px] px-2"
                            onClick={() => handleViewClearedItems(rec)}
                          >
                            Inspect Items ({rec.transactions_count})
                          </Button>
                          {rec.status === "completed" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-[11px] px-2 text-rose-500 hover:text-rose-600"
                              onClick={() => handleReopenReconciliation(rec)}
                            >
                              <RotateCcw className="h-3 w-3 mr-1" />
                              Reopen
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 1: ADD BANK ACCOUNT */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={isAccountModalOpen} onOpenChange={setIsAccountModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Landmark className="h-5 w-5 text-primary" />
              Add Institutional Bank Account
            </DialogTitle>
            <DialogDescription className="text-xs">
              Link a commercial bank checking, savings, or vault account to a leaf GL asset account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateAccount} className="space-y-3.5 text-xs">
            <div>
              <Label className="text-xs">Account Title / Alias *</Label>
              <Input
                placeholder="e.g. Primary Operating Checking"
                value={accountForm.account_name}
                onChange={(e) => setAccountForm({ ...accountForm, account_name: e.target.value })}
                className="mt-1 text-xs"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Institution / Bank Name *</Label>
                <Input
                  placeholder="e.g. JPMorgan Chase"
                  value={accountForm.bank_name}
                  onChange={(e) => setAccountForm({ ...accountForm, bank_name: e.target.value })}
                  className="mt-1 text-xs"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">Account Type *</Label>
                <Select
                  value={accountForm.account_type}
                  onValueChange={(val) => setAccountForm({ ...accountForm, account_type: val })}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="checking">Checking</SelectItem>
                    <SelectItem value="savings">Savings</SelectItem>
                    <SelectItem value="money_market">Money Market</SelectItem>
                    <SelectItem value="credit_card">Credit Card</SelectItem>
                    <SelectItem value="cash">Petty Cash / Vault</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs">Account Number (Masked automatically in UI) *</Label>
              <Input
                placeholder="Full account number"
                value={accountForm.account_number}
                onChange={(e) => setAccountForm({ ...accountForm, account_number: e.target.value })}
                className="mt-1 text-xs font-mono"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Routing / Sort Code</Label>
                <Input
                  placeholder="e.g. 021000021"
                  value={accountForm.routing_number}
                  onChange={(e) => setAccountForm({ ...accountForm, routing_number: e.target.value })}
                  className="mt-1 text-xs font-mono"
                />
              </div>
              <div>
                <Label className="text-xs">SWIFT / BIC</Label>
                <Input
                  placeholder="e.g. CHASUS33"
                  value={accountForm.swift_bic}
                  onChange={(e) => setAccountForm({ ...accountForm, swift_bic: e.target.value })}
                  className="mt-1 text-xs font-mono uppercase"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">Linked Chart of Accounts Leaf Account *</Label>
              <Select
                value={accountForm.gl_account}
                onValueChange={(val) => setAccountForm({ ...accountForm, gl_account: val })}
              >
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Select active GL account" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {assetAccounts.map((a: any) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.code} - {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Description / Branch Memo</Label>
              <Input
                placeholder="Optional branch notes"
                value={accountForm.description}
                onChange={(e) => setAccountForm({ ...accountForm, description: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsAccountModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save Account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: SET OPENING BALANCE */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={isOpeningBalanceModalOpen} onOpenChange={setIsOpeningBalanceModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Set Opening Balance
            </DialogTitle>
            <DialogDescription className="text-xs">
              Establish opening balance for {targetAccountForOB?.account_name}. Creates an auditable balanced General Ledger entry offsetting against Owner Equity (3010).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePostOpeningBalance} className="space-y-3.5 text-xs">
            <div>
              <Label className="text-xs">Opening Balance Amount ($) *</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="e.g. 50000.00 (negative for overdraft)"
                value={obForm.amount}
                onChange={(e) => setObForm({ ...obForm, amount: e.target.value })}
                className="mt-1 text-xs font-mono font-bold"
                required
              />
            </div>
            <div>
              <Label className="text-xs">Effective Balance Date *</Label>
              <Input
                type="date"
                value={obForm.date}
                onChange={(e) => setObForm({ ...obForm, date: e.target.value })}
                className="mt-1 text-xs"
                required
              />
            </div>
            <div>
              <Label className="text-xs">Equity Offset Account (Default: 3010 Common Stock)</Label>
              <Select
                value={obForm.equity_account}
                onValueChange={(val) => setObForm({ ...obForm, equity_account: val })}
              >
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Standard Equity (3010 / Capital)" />
                </SelectTrigger>
                <SelectContent>
                  {equityAccounts.map((a: any) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.code} - {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Audit Memo / Reference</Label>
              <Input
                placeholder="e.g. Initial fiscal balance setup"
                value={obForm.notes}
                onChange={(e) => setObForm({ ...obForm, notes: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsOpeningBalanceModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Post Opening Balance
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 3: RECORD DEPOSIT */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={isDepositModalOpen} onOpenChange={setIsDepositModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowDownLeft className="h-5 w-5 text-emerald-500" />
              Record Bank Deposit (Money In)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Credits an offset account (e.g. Sales Revenue 4010 or Capital) and Debits the selected Bank Account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDeposit} className="space-y-3.5 text-xs">
            <div>
              <Label className="text-xs">Target Bank Account *</Label>
              <Select
                value={depositForm.bank_account}
                onValueChange={(val) => setDepositForm({ ...depositForm, bank_account: val })}
              >
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Select Bank Account" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((a: any) => (
                    <SelectItem key={a.id} value={String(a.id)}>{a.account_name} ({a.bank_name})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Deposit Amount ($) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={depositForm.amount}
                  onChange={(e) => setDepositForm({ ...depositForm, amount: e.target.value })}
                  className="mt-1 text-xs font-mono font-bold"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">Date *</Label>
                <Input
                  type="date"
                  value={depositForm.date}
                  onChange={(e) => setDepositForm({ ...depositForm, date: e.target.value })}
                  className="mt-1 text-xs"
                  required
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">Offset Account (Credit Source) *</Label>
              <Select
                value={depositForm.offset_account}
                onValueChange={(val) => setDepositForm({ ...depositForm, offset_account: val })}
              >
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Select Revenue / Equity / Clearing Account" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {leafAccounts.map((a: any) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.code} - {a.name} ({a.account_type_category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Reference # / Check #</Label>
                <Input
                  placeholder="e.g. DEP-2026-01"
                  value={depositForm.reference}
                  onChange={(e) => setDepositForm({ ...depositForm, reference: e.target.value })}
                  className="mt-1 text-xs font-mono"
                />
              </div>
              <div>
                <Label className="text-xs">Payer / Source</Label>
                <Input
                  placeholder="e.g. Apex Client"
                  value={depositForm.counterparty}
                  onChange={(e) => setDepositForm({ ...depositForm, counterparty: e.target.value })}
                  className="mt-1 text-xs"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Input
                placeholder="Deposit explanation"
                value={depositForm.description}
                onChange={(e) => setDepositForm({ ...depositForm, description: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsDepositModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                Post Deposit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 4: RECORD WITHDRAWAL */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={isWithdrawalModalOpen} onOpenChange={setIsWithdrawalModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowUpRight className="h-5 w-5 text-rose-500" />
              Record Bank Withdrawal / Fee (Money Out)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Debits an expense/clearing account and Credits the selected Bank Account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleWithdrawal} className="space-y-3.5 text-xs">
            <div>
              <Label className="text-xs">Source Bank Account *</Label>
              <Select
                value={withdrawalForm.bank_account}
                onValueChange={(val) => setWithdrawalForm({ ...withdrawalForm, bank_account: val })}
              >
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Select Bank Account" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((a: any) => (
                    <SelectItem key={a.id} value={String(a.id)}>{a.account_name} ({a.bank_name})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Withdrawal Amount ($) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={withdrawalForm.amount}
                  onChange={(e) => setWithdrawalForm({ ...withdrawalForm, amount: e.target.value })}
                  className="mt-1 text-xs font-mono font-bold"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">Date *</Label>
                <Input
                  type="date"
                  value={withdrawalForm.date}
                  onChange={(e) => setWithdrawalForm({ ...withdrawalForm, date: e.target.value })}
                  className="mt-1 text-xs"
                  required
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">Offset Account (Debit Expense / Clearing) *</Label>
              <Select
                value={withdrawalForm.offset_account}
                onValueChange={(val) => setWithdrawalForm({ ...withdrawalForm, offset_account: val })}
              >
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Select Expense / Clearing Account" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {leafAccounts.map((a: any) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.code} - {a.name} ({a.account_type_category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Reference / Check #</Label>
                <Input
                  placeholder="e.g. CHK-1002"
                  value={withdrawalForm.reference}
                  onChange={(e) => setWithdrawalForm({ ...withdrawalForm, reference: e.target.value })}
                  className="mt-1 text-xs font-mono"
                />
              </div>
              <div>
                <Label className="text-xs">Type</Label>
                <Select
                  value={withdrawalForm.transaction_type}
                  onValueChange={(val) => setWithdrawalForm({ ...withdrawalForm, transaction_type: val })}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="withdrawal">General Withdrawal</SelectItem>
                    <SelectItem value="fee">Bank Fee / Charge</SelectItem>
                    <SelectItem value="other">Other Outflow</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs">Payee / Description</Label>
              <Input
                placeholder="Withdrawal purpose"
                value={withdrawalForm.description}
                onChange={(e) => setWithdrawalForm({ ...withdrawalForm, description: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsWithdrawalModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-rose-600 hover:bg-rose-700">
                Post Withdrawal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 5: INTERNAL BANK TRANSFER */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={isTransferModalOpen} onOpenChange={setIsTransferModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-blue-500" />
              Transfer Between Bank Accounts
            </DialogTitle>
            <DialogDescription className="text-xs">
              Move funds internally between company accounts (Credits source, Debits destination). Creates linked transaction counterparts.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTransfer} className="space-y-3.5 text-xs">
            <div>
              <Label className="text-xs">From Account (Source) *</Label>
              <Select
                value={transferForm.from_account}
                onValueChange={(val) => setTransferForm({ ...transferForm, from_account: val })}
              >
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Source Bank Account" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((a: any) => (
                    <SelectItem key={a.id} value={String(a.id)}>{a.account_name} (${Number(a.current_gl_balance).toFixed(2)})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">To Account (Destination) *</Label>
              <Select
                value={transferForm.to_account}
                onValueChange={(val) => setTransferForm({ ...transferForm, to_account: val })}
              >
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue placeholder="Destination Bank Account" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((a: any) => (
                    <SelectItem key={a.id} value={String(a.id)}>{a.account_name} (${Number(a.current_gl_balance).toFixed(2)})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Transfer Amount ($) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={transferForm.amount}
                  onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                  className="mt-1 text-xs font-mono font-bold"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">Transfer Date *</Label>
                <Input
                  type="date"
                  value={transferForm.date}
                  onChange={(e) => setTransferForm({ ...transferForm, date: e.target.value })}
                  className="mt-1 text-xs"
                  required
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">Transfer Reference / Memo</Label>
              <Input
                placeholder="e.g. Monthly payroll reserve transfer"
                value={transferForm.description}
                onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsTransferModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-blue-600 hover:bg-blue-700">
                Execute Transfer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 6: IMPORT STATEMENT CSV */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={isImportModalOpen} onOpenChange={setIsImportModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-primary" />
              Import Statement CSV
            </DialogTitle>
            <DialogDescription className="text-xs">
              Upload bank statement for {importAccount?.account_name}. Safe idempotent parsing skips existing duplicates automatically.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleImportStatement} className="space-y-4 text-xs">
            <div className="border-2 border-dashed border-border rounded-xl p-5 text-center space-y-2 bg-muted/20">
              <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
              <div>
                <label className="text-primary font-medium cursor-pointer hover:underline">
                  Browse Statement CSV
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                  />
                </label>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {importFile ? importFile.name : "or drag and drop CSV file here"}
                </p>
              </div>
            </div>

            <div className="bg-muted/40 p-3 rounded-lg text-[11px] text-muted-foreground space-y-1">
              <p className="font-semibold text-foreground">Supported CSV Format:</p>
              <p>• Required columns: <code className="text-primary">Date</code>, <code className="text-primary">Amount</code> (or Debit and Credit)</p>
              <p>• Optional columns: <code className="text-primary">Description</code>, <code className="text-primary">Reference</code>, <code className="text-primary">Transaction ID</code></p>
              <p>• Formats: YYYY-MM-DD or MM/DD/YYYY</p>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsImportModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={!importFile || isImporting}>
                {isImporting ? "Importing..." : "Process Statement"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 7: VIEW CLEARED ITEMS */}
      {/* ------------------------------------------------------------- */}
      <Dialog open={isClearedItemsModalOpen} onOpenChange={setIsClearedItemsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-4 border-b border-border/40">
            <DialogTitle className="text-base flex items-center gap-2">
              <CheckCheck className="h-5 w-5 text-primary" />
              Reconciliation Items — {clearedItems?.reconciliation_number}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Statement lines and General Ledger entries cleared in this cycle.
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 overflow-y-auto space-y-4">
            <div>
              <h4 className="text-xs font-bold text-foreground mb-2">Cleared Bank Transactions ({(clearedItems?.transactions || []).length})</h4>
              <Table>
                <TableHeader>
                  <TableRow className="text-xs">
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Ref</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {(clearedItems?.transactions || []).map((t: any) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono">{t.transaction_date}</TableCell>
                      <TableCell>{t.description}</TableCell>
                      <TableCell className="font-mono text-muted-foreground">{t.reference || "—"}</TableCell>
                      <TableCell className="text-right font-mono font-bold">
                        ${Number(t.amount).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div>
              <h4 className="text-xs font-bold text-foreground mb-2">Cleared General Ledger Lines ({(clearedItems?.journal_lines || []).length})</h4>
              <Table>
                <TableHeader>
                  <TableRow className="text-xs">
                    <TableHead>Date</TableHead>
                    <TableHead>Journal Entry</TableHead>
                    <TableHead>Memo</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {(clearedItems?.journal_lines || []).map((jl: any) => (
                    <TableRow key={jl.id}>
                      <TableCell className="font-mono">{jl.transaction_date}</TableCell>
                      <TableCell className="font-mono text-primary">{jl.journal_entry_number}</TableCell>
                      <TableCell>{jl.description}</TableCell>
                      <TableCell className="text-right font-mono text-emerald-600">
                        {Number(jl.debit) > 0 ? `$${Number(jl.debit).toFixed(2)}` : "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-rose-600">
                        {Number(jl.credit) > 0 ? `$${Number(jl.credit).toFixed(2)}` : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
          <DialogFooter className="p-3 border-t border-border/40 bg-muted/20">
            <Button size="sm" onClick={() => setIsClearedItemsModalOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BankingTab;
