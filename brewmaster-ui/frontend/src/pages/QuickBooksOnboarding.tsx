import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  RefreshCw,
  Boxes,
  Package,
  MinusCircle,
  Info,
  ChevronDown,
  Send,
  Layers,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getOnboardingStatus,
  getItemsToClassify,
  acknowledgeDisclaimer,
  classifyItems,
  markOnboardingComplete,
  getBOMs,
  createBOM,
  addBOMLine,
  getItems,
  completeBomSetup,
  getSalesQBConfig,
  updateSalesQBConfig,
  confirmCustomerMapping,
  getCustomers,
  completeSalesConfig,
  getProcurementQBConfig,
  updateProcurementQBConfig,
  confirmVendorMapping,
  getVendors,
  syncQuickBooks,
  pushAllToQuickBooks,
  getQuickBooksOverview,
  type QuickBooksPushType,
} from "@/lib/api";

// Shared metadata for the four item classifications — drives the explainer
// cards, the bulk buttons, and the per-row pills so everything stays consistent.
const CLASS_META = {
  raw_material: {
    label: "Raw Material",
    short: "Raw",
    Icon: Boxes,
    blurb: "Purchased from vendors and consumed in production.",
    detail:
      "Ingredients or components you buy in. They can be added to a Bill of Materials and are tracked for procurement.",
    // tailwind classes for selected pill + row accent
    solid: "bg-blue-600 hover:bg-blue-700 text-white border-blue-600",
    soft: "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    accent: "border-l-blue-500",
    dot: "bg-blue-500",
  },
  intermediate: {
    label: "Semi-Finished",
    short: "Semi-finished",
    Icon: Layers,
    blurb: "Made by you from raw materials, then used to make another product.",
    detail:
      "Made in-house (for example a baked cookie or a drawn wire) and consumed by another product's Bill of Materials. It has its own BOM and is not bought or sold directly.",
    solid: "bg-amber-600 hover:bg-amber-700 text-white border-amber-600",
    soft: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    accent: "border-l-amber-500",
    dot: "bg-amber-500",
  },
  finished_good: {
    label: "Finished Good",
    short: "Finished",
    Icon: Package,
    blurb: "Produced by you and sold to customers.",
    detail:
      "Output of production. Gets a Bill of Materials describing which raw materials it's made from, and is available for sales.",
    solid: "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600",
    soft: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    accent: "border-l-emerald-500",
    dot: "bg-emerald-500",
  },
  out_of_scope: {
    label: "Out of Scope",
    short: "Out",
    Icon: MinusCircle,
    blurb: "Stays in QuickBooks only — not tracked in the ERP.",
    detail:
      "Excluded from ERP inventory, procurement, production and sales. It remains in your QuickBooks books untouched.",
    solid: "bg-slate-600 hover:bg-slate-700 text-white border-slate-600",
    soft: "bg-slate-100 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    accent: "border-l-slate-400",
    dot: "bg-slate-400",
  },
} as const;

const CLASS_ORDER = ["raw_material", "intermediate", "finished_good", "out_of_scope"] as const;

// What an item is for the BOM screens. Items created in the ERP carry only a
// category; items classified here also carry erp_classification. "semi_finished"
// is the legacy spelling of "intermediate".
const kindOf = (item: any): string => {
  const kind = item?.erp_classification || item?.category;
  return kind === "semi_finished" ? "intermediate" : kind;
};
const isSemiFinished = (kind?: string) => kind === "intermediate" || kind === "semi_finished";

// The ordered onboarding phases (excluding the terminal "completed" screen).
// Drives the Back / Skip footer so a user can navigate without being forced to
// fill in every step.
const PHASE_ORDER = [
  "classification",
  "bom_setup",
  "customer_mapping",
  "sales_config",
  "vendor_mapping",
  "procurement_config",
] as const;

export default function QuickBooksOnboarding() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<
    | "classification"
    | "bom_setup"
    | "customer_mapping"
    | "sales_config"
    | "vendor_mapping"
    | "procurement_config"
    | "completed"
  >("classification");
  const [disclaimerAcknowledged, setDisclaimerAcknowledged] = useState(false);
  const [showDisclaimerModal, setShowDisclaimerModal] = useState(false);

  // Phase 1: Classification
  const [classifications, setClassifications] = useState<Record<number, string>>({});
  const [allClassified, setAllClassified] = useState(false);
  // Bulk-select: set of item ids currently ticked, and whether the "what is this?" panel is open.
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [showExplainer, setShowExplainer] = useState(true);

  // Phase 3: BOM
  const [selectedFinishedGood, setSelectedFinishedGood] = useState("");
  const [showBOMModal, setShowBOMModal] = useState(false);
  const [bomLineData, setBOMLineData] = useState({ raw_material_id: "", quantity: 0, unit: "unit" });
  const [selectedBOM, setSelectedBOM] = useState<any>(null);

  // Phase 5: Sales config (local mirror of server config while editing)
  const [saleTrigger, setSaleTrigger] = useState<"shipment" | "confirmation">("shipment");
  const [defaultDocType, setDefaultDocType] = useState<"invoice" | "sales_receipt">("invoice");
  const [priceDisclaimerAck, setPriceDisclaimerAck] = useState(false);

  // Phase 7: Procurement config (local mirror of server config while editing)
  const [purchaseTrigger, setPurchaseTrigger] = useState<"goods_receipt" | "po_creation">("goods_receipt");
  const [costSource, setCostSource] = useState<"po_price" | "invoice_price">("po_price");
  const [payablesDisclaimerAck, setPayablesDisclaimerAck] = useState(false);

  // Queries
  const { data: onboarding, isLoading: onboardingLoading } = useQuery({
    queryKey: ["onboarding-status"],
    queryFn: getOnboardingStatus,
  });

  const { data: itemsToClassify = [] } = useQuery({
    queryKey: ["items-to-classify"],
    queryFn: async () => (await getItemsToClassify()).data,
    enabled: phase === "classification",
  });

  const { data: boms = [] } = useQuery({
    queryKey: ["boms"],
    queryFn: async () => (await getBOMs()).data,
    enabled: phase === "bom_setup",
  });

  const { data: items = [] } = useQuery({
    queryKey: ["items"],
    queryFn: async () => (await getItems()).data,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => (await getCustomers()).data,
    enabled: phase === "customer_mapping",
  });

  const { data: salesConfig } = useQuery({
    queryKey: ["sales-qb-config"],
    queryFn: async () => (await getSalesQBConfig()).data,
    enabled: phase === "customer_mapping" || phase === "sales_config",
  });

  const { data: vendors = [] } = useQuery({
    queryKey: ["vendors"],
    queryFn: async () => (await getVendors()).data,
    enabled: phase === "vendor_mapping",
  });

  const { data: procurementConfig } = useQuery({
    queryKey: ["procurement-qb-config"],
    queryFn: async () => (await getProcurementQBConfig()).data,
    enabled: phase === "vendor_mapping" || phase === "procurement_config",
  });

  // Mutations
  // Pull the latest data from QuickBooks (items, customers, vendors) so the
  // onboarding phases have records to work with.
  const pullDataMutation = useMutation({
    mutationFn: (syncType: Parameters<typeof syncQuickBooks>[0]) => syncQuickBooks(syncType),
    onSuccess: () => {
      toast.success("Data pulled from QuickBooks");
      queryClient.invalidateQueries({ queryKey: ["items-to-classify"] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
    },
    onError: (error: any) =>
      toast.error(
        "Failed to pull from QuickBooks: " +
          (error?.response?.data?.detail || error.message || "Unknown error")
      ),
  });
 
  // Send ERP records to QuickBooks. The server runs this in the background, so
  // watch the run until it finishes, then refresh the lists on screen.
  const [sendingRun, setSendingRun] = useState<{ id: number; label: string } | null>(null);
  const sendMutation = useMutation({
    mutationFn: ({ types }: { types?: QuickBooksPushType[]; label: string }) => pushAllToQuickBooks(types),
    onSuccess: (res, { label }) => {
      setSendingRun({ id: res.data.id, label });
      toast.info(`Sending ${label} to QuickBooks…`, { description: "This runs in the background." });
    },
    onError: (error: any) =>
      toast.error(
        "Could not send to QuickBooks: " +
          (error?.response?.data?.detail || error.message || "Unknown error")
      ),
  });
  const { data: sendProgress } = useQuery({
    queryKey: ["qb-send-progress", sendingRun?.id],
    queryFn: async () => (await getQuickBooksOverview()).data,
    enabled: !!sendingRun,
    refetchInterval: 3000,
  });
  useEffect(() => {
    if (!sendingRun || !sendProgress) return;
    const run = (sendProgress.recent_sync_runs || []).find((r: any) => r.id === sendingRun.id);
    if (!run || run.status === "running") return;
    if (run.status === "success") {
      toast.success(
        `Sent ${sendingRun.label} to QuickBooks: ${run.records_created} created, ${run.records_updated} updated`
      );
    } else {
      toast.error(`Sending ${sendingRun.label} finished with problems`, {
        description: run.error_message || "See Accounting > QuickBooks for the records that were not sent.",
      });
    }
    setSendingRun(null);
    queryClient.invalidateQueries({ queryKey: ["customers"] });
    queryClient.invalidateQueries({ queryKey: ["vendors"] });
    queryClient.invalidateQueries({ queryKey: ["items"] });
  }, [sendProgress, sendingRun, queryClient]);
  const sending = sendMutation.isPending || !!sendingRun;

  // Optional one-time backfill of existing QuickBooks orders. Sales orders
  // arrive as Estimates and purchase orders as PurchaseOrders, so this runs
  // both pulls and reports the combined totals.
  const [ordersPulled, setOrdersPulled] = useState<null | { created: number; updated: number }>(null);
  const pullOrdersMutation = useMutation({
    mutationFn: async () => {
      const so = await syncQuickBooks("estimates");
      const po = await syncQuickBooks("purchase_orders");
      const num = (v: any) => Number(v ?? 0);
      return {
        created: num(so.data?.records_created) + num(po.data?.records_created),
        updated: num(so.data?.records_updated) + num(po.data?.records_updated),
      };
    },
    onSuccess: (totals) => {
      setOrdersPulled(totals);
      toast.success(
        `Imported ${totals.created} new order(s) from QuickBooks` +
          (totals.updated ? `, updated ${totals.updated}` : "")
      );
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
    },
    onError: (error: any) =>
      toast.error(
        "Failed to import orders: " +
          (error?.response?.data?.detail || error.message || "Unknown error")
      ),
  });

  const disclaimerMutation = useMutation({
    mutationFn: acknowledgeDisclaimer,
    onSuccess: () => {
      setDisclaimerAcknowledged(true);
      setShowDisclaimerModal(false);
      toast.success("Disclaimer acknowledged");
    },
    onError: (error: any) => {
      console.error("Disclaimer error:", error);
      toast.error("Failed to acknowledge disclaimer: " + (error?.response?.data?.detail || error.message || "Unknown error"));
    },
  });

  const classifyMutation = useMutation({
    mutationFn: (data: any[]) => classifyItems(data),
    onSuccess: (res: any) => {
      if (res.data.next_status === "bom_setup") {
        setPhase("bom_setup");
        toast.success("All items classified! Now set up BOMs.");
      } else {
        toast.success("Items classified");
      }
      queryClient.invalidateQueries({ queryKey: ["onboarding-status"] });
      queryClient.invalidateQueries({ queryKey: ["items-to-classify"] });
      // The BOM phase derives finishedGoods/rawMaterials from ["items"],
      // and classification is what sets erp_classification -- without this
      // the BOM dropdown stays empty until a manual page reload.
      queryClient.invalidateQueries({ queryKey: ["items"] });
    },
    onError: () => toast.error("Failed to classify items"),
  });

  const createBOMMutation = useMutation({
    mutationFn: (finishedGoodId: number) => createBOM({ finished_good: finishedGoodId }),
    onSuccess: () => {
      setSelectedFinishedGood("");
      setShowBOMModal(false);
      toast.success("BOM created. Add components to complete setup.");
      queryClient.invalidateQueries({ queryKey: ["boms"] });
    },
  });

  const addBOMLineMutation = useMutation({
    mutationFn: (data: any) =>
      addBOMLine(selectedBOM.id, {
        raw_material_id: parseInt(data.raw_material_id),
        quantity: parseFloat(data.quantity),
        unit: data.unit,
      }),
    onSuccess: () => {
      setBOMLineData({ raw_material_id: "", quantity: 0, unit: "unit" });
      setSelectedBOM(null);
      toast.success("Component added to BOM");
      queryClient.invalidateQueries({ queryKey: ["boms"] });
    },
    onError: (err: any) => {
      const errorMsg = err?.response?.data?.error || "Failed to add component to BOM";
      toast.error(String(errorMsg));
    },
  });

  // BOM phase done → advance to customer mapping
  const completeBomMutation = useMutation({
    mutationFn: completeBomSetup,
    onSuccess: () => {
      setPhase("customer_mapping");
      toast.success("BOMs set up! Now map your customers to QuickBooks.");
      queryClient.invalidateQueries({ queryKey: ["onboarding-status"] });
    },
    onError: () => toast.error("Failed to advance from BOM setup"),
  });

  // Customer mapping reviewed → advance to sales config
  const confirmCustomersMutation = useMutation({
    mutationFn: confirmCustomerMapping,
    onSuccess: () => {
      setPhase("sales_config");
      toast.success("Customers confirmed! Configure how sales sync to QuickBooks.");
      queryClient.invalidateQueries({ queryKey: ["onboarding-status"] });
    },
    onError: () => toast.error("Failed to confirm customer mapping"),
  });

  // Persist a partial sales-config change
  const saveConfigMutation = useMutation({
    mutationFn: (data: Parameters<typeof updateSalesQBConfig>[0]) => updateSalesQBConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-qb-config"] });
    },
    onError: () => toast.error("Failed to save configuration"),
  });

  // Sales config done → advance to vendor mapping
  const completeSalesConfigMutation = useMutation({
    mutationFn: completeSalesConfig,
    onSuccess: () => {
      setPhase("vendor_mapping");
      toast.success("Sales configured! Now map your vendors to QuickBooks.");
      queryClient.invalidateQueries({ queryKey: ["onboarding-status"] });
    },
    onError: () => toast.error("Failed to advance from sales config"),
  });

  // Vendor mapping reviewed → advance to procurement config
  const confirmVendorsMutation = useMutation({
    mutationFn: confirmVendorMapping,
    onSuccess: () => {
      setPhase("procurement_config");
      toast.success("Vendors confirmed! Configure how procurement syncs to QuickBooks.");
      queryClient.invalidateQueries({ queryKey: ["onboarding-status"] });
    },
    onError: () => toast.error("Failed to confirm vendor mapping"),
  });

  // Persist a partial procurement-config change
  const saveProcurementConfigMutation = useMutation({
    mutationFn: (data: Parameters<typeof updateProcurementQBConfig>[0]) =>
      updateProcurementQBConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["procurement-qb-config"] });
    },
    onError: () => toast.error("Failed to save configuration"),
  });

  // Procurement config done → mark onboarding complete
  const completeMutation = useMutation({
    mutationFn: markOnboardingComplete,
    onSuccess: () => {
      setPhase("completed");
      toast.success("Onboarding complete!");
      queryClient.invalidateQueries({ queryKey: ["onboarding-status"] });
    },
  });

  // Initialize
  useEffect(() => {
    if (onboarding?.data?.status) {
      setPhase(onboarding.data.status as any);
      setDisclaimerAcknowledged(onboarding.data.disclaimer_acknowledged);
    }
  }, [onboarding]);

  // Hydrate local sales-config editing state once the server config loads
  useEffect(() => {
    if (salesConfig) {
      setSaleTrigger(salesConfig.sale_trigger);
      setDefaultDocType(salesConfig.default_doc_type);
      setPriceDisclaimerAck(salesConfig.price_disclaimer_acknowledged);
    }
  }, [salesConfig]);

  // Hydrate local procurement-config editing state once the server config loads
  useEffect(() => {
    if (procurementConfig) {
      setPurchaseTrigger(procurementConfig.purchase_trigger);
      setCostSource(procurementConfig.cost_source);
      setPayablesDisclaimerAck(procurementConfig.payables_disclaimer_acknowledged);
    }
  }, [procurementConfig]);

  // Check if all classified
  useEffect(() => {
    if (itemsToClassify.length > 0) {
      const allDone = itemsToClassify.every((item: any) => classifications[item.id]);
      setAllClassified(allDone);
    }
  }, [classifications, itemsToClassify]);

  const handleClassify = (itemId: number, classification: string) => {
    setClassifications({ ...classifications, [itemId]: classification });
  };

  // Toggle a single item's checkbox
  const toggleSelect = (itemId: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(itemId) ? next.delete(itemId) : next.add(itemId);
      return next;
    });
  };

  // Select all / clear all (across the full list)
  const allSelected =
    itemsToClassify.length > 0 && selectedIds.size === itemsToClassify.length;
  const toggleSelectAll = () => {
    setSelectedIds(
      allSelected ? new Set() : new Set(itemsToClassify.map((i: any) => i.id))
    );
  };

  // Apply a classification to every checked item at once
  const bulkClassify = (classification: string) => {
    if (selectedIds.size === 0) return;
    setClassifications((prev) => {
      const next = { ...prev };
      selectedIds.forEach((id) => {
        next[id] = classification;
      });
      return next;
    });
    setSelectedIds(new Set());
  };

  // Per-class live counts for the summary badges
  const classCounts = {
    raw_material: Object.values(classifications).filter((c) => c === "raw_material").length,
    intermediate: Object.values(classifications).filter((c) => c === "intermediate").length,
    finished_good: Object.values(classifications).filter((c) => c === "finished_good").length,
    out_of_scope: Object.values(classifications).filter((c) => c === "out_of_scope").length,
  };
  const classifiedCount = Object.keys(classifications).length;

  const submitClassifications = () => {
    const classificationData = Object.entries(classifications).map(([itemId, classification]) => ({
      item_id: parseInt(itemId),
      classification,
    }));
    classifyMutation.mutate(classificationData);
  };

  // ── Footer navigation (Back / Skip) ──────────────────────────────────────
  // These move only the *client* phase. They never call a step's own mutation,
  // so no data is required to pass a step. The server status advances normally
  // through the "Continue" buttons; skipping just lets the user move on without
  // completing the current step, and Back lets them revisit an earlier one.
  const phaseIndex = PHASE_ORDER.indexOf(phase as (typeof PHASE_ORDER)[number]);
  const canGoBack = phaseIndex > 0;
  const isLastPhase = phaseIndex === PHASE_ORDER.length - 1;

  const goBack = () => {
    if (canGoBack) setPhase(PHASE_ORDER[phaseIndex - 1]);
  };

  // Skip advances past the current step. On the final step, skipping means
  // finishing onboarding outright (same call as "Complete Onboarding").
  const skipPhase = () => {
    if (isLastPhase) {
      completeMutation.mutate();
    } else if (phaseIndex >= 0) {
      setPhase(PHASE_ORDER[phaseIndex + 1]);
    }
  };

  // TA-04: Two-Level BOM Architecture
  // Eligible BOM parents: finished goods and semi-finished items (SFG BOM & FG BOM)
  const finishedGoods = items.filter(
    (i: any) => kindOf(i) === "finished_good" || isSemiFinished(kindOf(i))
  );
  // Eligible BOM components: raw materials (including packaging/other materials) and semi-finished items
  const rawMaterials = items.filter(
    (i: any) => ["raw_material", "packaging"].includes(kindOf(i)) || isSemiFinished(kindOf(i))
  );

  if (onboardingLoading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading QuickBooks onboarding…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      {/* Slim top bar (no sidebar — full-screen onboarding) */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/80 px-6 py-3.5 backdrop-blur">
        <div>
          <h1 className="text-base font-semibold leading-none">QuickBooks Onboarding</h1>
          <p className="text-xs text-muted-foreground mt-1">Complete your setup to start using the ERP</p>
        </div>
        {phase === "completed" && (
          <Button variant="outline" size="sm" onClick={() => navigate("/")}>
            Go to Dashboard
          </Button>
        )}
      </header>

      <main className="flex-1 overflow-y-auto px-6 py-8">
        <div className="mx-auto w-full max-w-5xl space-y-6 pb-10">
        {/* Progress indicator — arrow stepper with completed / current / upcoming states */}
        {(() => {
          const steps = [
            { id: "classification", label: "Classify Items" },
            { id: "bom_setup", label: "Setup BOMs" },
            { id: "customer_mapping", label: "Map Customers" },
            { id: "sales_config", label: "Sales Config" },
            { id: "vendor_mapping", label: "Map Vendors" },
            { id: "procurement_config", label: "Procurement" },
            { id: "completed", label: "Complete" },
          ];
          const currentIndex = Math.max(0, steps.findIndex((s) => s.id === phase));
          return (
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {steps.map((step, idx) => {
                const state =
                  idx < currentIndex ? "done" : idx === currentIndex ? "current" : "upcoming";
                return (
                  <div key={step.id} className="flex items-center shrink-0">
                    {/* Step chip */}
                    <div
                      className={`flex items-center gap-2 rounded-full border pl-1.5 pr-3 py-1 transition-colors ${
                        state === "done"
                          ? "border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30"
                          : state === "current"
                          ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40 shadow-sm ring-2 ring-blue-500/20"
                          : "border-border bg-muted/40"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          state === "done"
                            ? "bg-emerald-500 text-white"
                            : state === "current"
                            ? "bg-blue-600 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {state === "done" ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                      </span>
                      <span
                        className={`text-xs whitespace-nowrap ${
                          state === "done"
                            ? "font-medium text-emerald-700 dark:text-emerald-300"
                            : state === "current"
                            ? "font-semibold text-blue-700 dark:text-blue-300"
                            : "font-medium text-muted-foreground"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                    {/* Arrow connector */}
                    {idx < steps.length - 1 && (
                      <ChevronRight
                        className={`h-4 w-4 mx-0.5 shrink-0 ${
                          idx < currentIndex ? "text-emerald-500" : "text-muted-foreground/40"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* ── PHASE 1: CLASSIFICATION ── */}
        {phase === "classification" && (
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Disclaimer Modal */}
              {!disclaimerAcknowledged && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="w-full max-w-md bg-white dark:bg-card border border-border rounded-lg shadow-xl p-6"
                  >
                    <div className="flex items-start gap-3 mb-4">
                      <BookOpen className="h-6 w-6 text-primary shrink-0 mt-1" />
                      <div>
                        <h3 className="text-lg font-semibold">Important Disclaimer</h3>
                      </div>
                    </div>
                    <div className="space-y-4 mb-6">
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        "All items you classify here will be treated as Inventory within the ERP for
                        tracking purposes. This ERP-side treatment does not change or affect how these
                        items are recorded in your QuickBooks books."
                      </p>
                      <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded p-3">
                        <p className="text-sm text-amber-800 dark:text-amber-200">
                          <strong>Note:</strong> Classification only affects ERP behavior, not QB records.
                        </p>
                      </div>
                    </div>
                    <Button
                      className="w-full bg-primary hover:bg-primary/90"
                      disabled={disclaimerMutation.isPending}
                      onClick={() => disclaimerMutation.mutate()}
                    >
                      {disclaimerMutation.isPending ? "Acknowledging..." : "I Understand"}
                    </Button>
                  </motion.div>
                </div>
              )}

              {/* What is this? — interactive explainer */}
              <Card className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowExplainer((v) => !v)}
                  className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/40 transition"
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Info className="h-4 w-4 text-primary" />
                    What do these classifications mean?
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform ${
                      showExplainer ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {showExplainer && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="grid gap-3 px-6 pb-5 sm:grid-cols-2 lg:grid-cols-4">
                        {CLASS_ORDER.map((cls) => {
                          const m = CLASS_META[cls];
                          return (
                            <div
                              key={cls}
                              className={`rounded-lg border p-3 ${m.soft}`}
                            >
                              <div className="flex items-center gap-2 font-semibold text-sm">
                                <m.Icon className="h-4 w-4" />
                                {m.label}
                              </div>
                              <p className="text-xs mt-1.5 opacity-90">{m.detail}</p>
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>

              <Card>
                <CardHeader className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle>Classify Inventory Items</CardTitle>
                      <p className="text-sm text-muted-foreground mt-2">
                        Tag each QuickBooks item so the ERP knows how to handle it. Use the
                        checkboxes to classify many at once.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-2 shrink-0"
                      disabled={pullDataMutation.isPending}
                      onClick={() => pullDataMutation.mutate("items")}
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${pullDataMutation.isPending ? "animate-spin" : ""}`}
                      />
                      {pullDataMutation.isPending ? "Pulling..." : "Pull data from QuickBooks"}
                    </Button>
                  </div>

                  {itemsToClassify.length > 0 && (
                    <>
                      {/* Progress + live counts */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>
                            {classifiedCount} of {itemsToClassify.length} classified
                          </span>
                          <div className="flex items-center gap-3">
                            {CLASS_ORDER.map((cls) => (
                              <span key={cls} className="flex items-center gap-1">
                                <span className={`h-2 w-2 rounded-full ${CLASS_META[cls].dot}`} />
                                {CLASS_META[cls].short} {classCounts[cls]}
                              </span>
                            ))}
                          </div>
                        </div>
                        <Progress
                          value={
                            itemsToClassify.length
                              ? (classifiedCount / itemsToClassify.length) * 100
                              : 0
                          }
                          className="h-1.5"
                        />
                      </div>

                      {/* Bulk toolbar */}
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 p-2.5">
                        <div className="flex items-center gap-2 pr-1">
                          <Checkbox
                            checked={allSelected}
                            onCheckedChange={toggleSelectAll}
                            aria-label="Select all items"
                          />
                          <span className="text-xs font-medium">
                            {selectedIds.size > 0
                              ? `${selectedIds.size} selected`
                              : "Select all"}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          Set selected to:
                        </span>
                        {CLASS_ORDER.map((cls) => {
                          const m = CLASS_META[cls];
                          return (
                            <Button
                              key={cls}
                              size="sm"
                              variant="outline"
                              disabled={selectedIds.size === 0}
                              onClick={() => bulkClassify(cls)}
                              className="h-7 gap-1.5 text-xs"
                            >
                              <span className={`h-2 w-2 rounded-full ${m.dot}`} />
                              {m.short}
                            </Button>
                          );
                        })}
                        {selectedIds.size > 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedIds(new Set())}
                            className="h-7 text-xs text-muted-foreground ml-auto"
                          >
                            Clear
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </CardHeader>
                <CardContent>
                  {itemsToClassify.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground space-y-2">
                      <Boxes className="h-8 w-8 mx-auto opacity-40" />
                      <p className="text-sm">No items to classify yet.</p>
                      <p className="text-xs">
                        Use “Pull data from QuickBooks” above to import your inventory items.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[26rem] overflow-y-auto pr-1">
                      {itemsToClassify.map((item: any) => {
                        const current = classifications[item.id];
                        const meta = current ? CLASS_META[current as keyof typeof CLASS_META] : null;
                        const isSelected = selectedIds.has(item.id);
                        return (
                          <div
                            key={item.id}
                            className={`flex items-center gap-3 p-3 border border-l-4 rounded-lg transition ${
                              meta ? meta.accent : "border-l-transparent"
                            } ${isSelected ? "bg-primary/5 border-primary/40" : "hover:bg-muted/30"}`}
                          >
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleSelect(item.id)}
                              aria-label={`Select ${item.name}`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-sm truncate">{item.name}</p>
                              {item.sku && (
                                <p className="text-xs text-muted-foreground truncate">{item.sku}</p>
                              )}
                            </div>
                            <div className="flex gap-1.5 shrink-0">
                              {CLASS_ORDER.map((cls) => {
                                const m = CLASS_META[cls];
                                const active = current === cls;
                                return (
                                  <Tooltip key={cls}>
                                    <TooltipTrigger asChild>
                                      <button
                                        type="button"
                                        onClick={() => handleClassify(item.id, cls)}
                                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                                          active
                                            ? m.solid
                                            : "border-border bg-transparent text-muted-foreground hover:bg-muted"
                                        }`}
                                      >
                                        <m.Icon className="h-3 w-3" />
                                        {m.short}
                                      </button>
                                    </TooltipTrigger>
                                    <TooltipContent side="top" className="max-w-[200px] text-xs">
                                      {m.blurb}
                                    </TooltipContent>
                                  </Tooltip>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {itemsToClassify.length > 0 && (
                <Button
                  className="w-full bg-primary hover:bg-primary/90 text-white h-10"
                  disabled={!allClassified || classifyMutation.isPending}
                  onClick={submitClassifications}
                >
                  {classifyMutation.isPending
                    ? "Saving Classification..."
                    : allClassified
                    ? "Proceed to BOM Setup"
                    : `Classify all items to continue (${classifiedCount}/${itemsToClassify.length})`}
                </Button>
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── PHASE 2: BOM SETUP ── */}
        {phase === "bom_setup" && (
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Bill of Materials Setup</CardTitle>
                      <p className="text-sm text-muted-foreground mt-2">
                        Define recipes for {finishedGoods.length} products (Finished Goods & Semi-Finished)
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => setShowBOMModal(true)}
                      className="gap-2"
                    >
                      <Plus className="h-4 w-4" /> Create BOM
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {boms.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No BOMs yet. Create one to get started.</p>
                    </div>
                  ) : (
                    boms.map((bom: any) => (
                      <div
                        key={bom.id}
                        className="border border-border rounded-lg p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">{bom.finished_good_name}</h4>
                            <Badge variant="outline" className="text-[10px]">
                              {isSemiFinished(bom.finished_good_category) ? "SFG (Level 1)" : "FG (Level 2)"}
                            </Badge>
                          </div>
                          {bom.lines.length > 0 && (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          )}
                        </div>

                        {bom.lines.length === 0 ? (
                          <p className="text-xs text-muted-foreground">No components defined</p>
                        ) : (
                          <div className="space-y-2">
                            {bom.lines.map((line: any) => (
                              <div
                                key={line.id}
                                className="flex items-center justify-between text-xs bg-muted/50 p-2 rounded"
                              >
                                <span className="flex items-center gap-1.5">
                                  <span>{line.quantity}x {line.raw_material_name}</span>
                                  <Badge variant="outline" className="text-[9px] px-1 py-0">
                                    {isSemiFinished(line.raw_material_category) ? "SFG" : "RM/Pack"}
                                  </Badge>
                                </span>
                                <span className="text-muted-foreground">{line.unit}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedBOM(bom)}
                          className="w-full gap-2"
                        >
                          <Plus className="h-3 w-3" /> Add Component
                        </Button>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Add Component Modal */}
              {selectedBOM && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="w-full max-w-sm bg-white dark:bg-card border border-border rounded-lg shadow-xl p-6"
                  >
                    <h3 className="text-lg font-semibold mb-4">
                      Add Component to {selectedBOM.finished_good_name}
                    </h3>
                    <div className="space-y-4 mb-6">
                      <div>
                        <Label className="text-sm font-medium">Component (Raw Material or SFG)</Label>
                        <Select
                          value={bomLineData.raw_material_id}
                          onValueChange={(val) =>
                            setBOMLineData({ ...bomLineData, raw_material_id: val })
                          }
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select component" />
                          </SelectTrigger>
                          <SelectContent>
                            {rawMaterials
                              .filter(
                                (m: any) =>
                                  !selectedBOM.lines.some((l: any) => l.raw_material === m.id) &&
                                  m.id !== selectedBOM.finished_good
                              )
                              .map((m: any) => (
                                <SelectItem key={m.id} value={m.id.toString()}>
                                  {m.name} {isSemiFinished(kindOf(m)) ? "(SFG)" : "(RM/Pack)"}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Quantity</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="1.00"
                          value={bomLineData.quantity || ""}
                          onChange={(e) =>
                            setBOMLineData({ ...bomLineData, quantity: parseFloat(e.target.value) })
                          }
                          className="h-9"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Unit</Label>
                        <Input
                          placeholder="kg"
                          value={bomLineData.unit}
                          onChange={(e) => setBOMLineData({ ...bomLineData, unit: e.target.value })}
                          className="h-9"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setSelectedBOM(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        className="flex-1 bg-primary hover:bg-primary/90"
                        disabled={!bomLineData.raw_material_id || bomLineData.quantity <= 0 || addBOMLineMutation.isPending}
                        onClick={() => addBOMLineMutation.mutate(bomLineData)}
                      >
                        Add
                      </Button>
                    </div>
                  </motion.div>
                </div>
              )}

              {/* Create BOM Modal */}
              {showBOMModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="w-full max-w-sm bg-white dark:bg-card border border-border rounded-lg shadow-xl p-6"
                  >
                    <h3 className="text-lg font-semibold mb-4">Create New BOM</h3>
                    <div className="space-y-4 mb-6">
                      <div>
                        <Label className="text-sm font-medium">Parent Product (Finished Good or Semi-Finished)</Label>
                        <Select value={selectedFinishedGood} onValueChange={setSelectedFinishedGood}>
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select finished good or semi-finished product" />
                          </SelectTrigger>
                          <SelectContent>
                            {finishedGoods
                              .filter((fg: any) => !boms.some((b: any) => b.finished_good === fg.id))
                              .map((fg: any) => (
                                <SelectItem key={fg.id} value={fg.id.toString()}>
                                  {fg.name} ({isSemiFinished(kindOf(fg)) ? "SFG - Level 1" : "FG - Level 2"})
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          setShowBOMModal(false);
                          setSelectedFinishedGood("");
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        className="flex-1 bg-primary hover:bg-primary/90"
                        disabled={!selectedFinishedGood || createBOMMutation.isPending}
                        onClick={() => createBOMMutation.mutate(parseInt(selectedFinishedGood))}
                      >
                        Create
                      </Button>
                    </div>
                  </motion.div>
                </div>
              )}

              <Button
                className="w-full bg-primary hover:bg-primary/90 text-white h-10"
                disabled={boms.length === 0 || completeBomMutation.isPending}
                onClick={() => completeBomMutation.mutate()}
              >
                {completeBomMutation.isPending ? "Saving..." : "Continue to Customer Mapping"}
              </Button>
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── PHASE 3: CUSTOMER MAPPING ── */}
        {phase === "customer_mapping" && (
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle>Map Customers to QuickBooks</CardTitle>
                      <p className="text-sm text-muted-foreground mt-2">
                        Review your customers below. Each customer must be linked to a QuickBooks
                        record before they can be invoiced through this integration.
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <Button
                        size="sm"
                        className="gap-2"
                        disabled={sending || customers.every((c: any) => !!c.quickbooks_id)}
                        onClick={() => sendMutation.mutate({ types: ["customer"], label: "customers" })}
                      >
                        <Send className={`h-4 w-4 ${sending ? "animate-pulse" : ""}`} />
                        {sending
                          ? "Sending..."
                          : customers.some((c: any) => !c.quickbooks_id)
                            ? `Send all customers to QuickBooks (${customers.filter((c: any) => !c.quickbooks_id).length})`
                            : "All customers sent"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2"
                        disabled={pullDataMutation.isPending}
                        onClick={() => pullDataMutation.mutate("customers")}
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${pullDataMutation.isPending ? "animate-spin" : ""}`}
                        />
                        {pullDataMutation.isPending ? "Pulling..." : "Pull customers from QuickBooks"}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded p-3">
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      <strong>Note:</strong> Customers not linked to QuickBooks cannot be invoiced
                      through this integration. Pull the matching customer from QuickBooks, or use
                      “Send all customers to QuickBooks” to create them there, before selling to
                      them.
                    </p>
                  </div>

                  {customers.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      No customers yet. You can add and map them later from the Sales module.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {customers.map((c: any) => {
                        const linked = !!c.quickbooks_id;
                        return (
                          <div
                            key={c.id}
                            className="flex items-center justify-between border border-border rounded-lg p-3"
                          >
                            <div>
                              <p className="font-medium">{c.name}</p>
                              {c.email && (
                                <p className="text-xs text-muted-foreground">{c.email}</p>
                              )}
                            </div>
                            {linked ? (
                              <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                                <CheckCircle2 className="h-4 w-4" /> Linked to QuickBooks
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-xs font-medium text-amber-600">
                                <AlertCircle className="h-4 w-4" /> Not linked
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Button
                className="w-full bg-primary hover:bg-primary/90 text-white h-10"
                disabled={confirmCustomersMutation.isPending}
                onClick={() => confirmCustomersMutation.mutate()}
              >
                {confirmCustomersMutation.isPending
                  ? "Saving..."
                  : "Continue to Sales Configuration"}
              </Button>
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── PHASE 4: SALES CONFIGURATION ── */}
        {phase === "sales_config" && (
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Sale trigger point */}
              <Card>
                <CardHeader>
                  <CardTitle>When is a sale sent to QuickBooks?</CardTitle>
                  <p className="text-sm text-muted-foreground mt-2">
                    A sale means an item physically leaves the warehouse. Choose the moment ERP
                    should notify QuickBooks. Earlier stages (quote, order, pick/pack) stay internal.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      value: "shipment",
                      title: "At shipment / dispatch",
                      desc: "Recommended — the document is created when goods are dispatched.",
                    },
                    {
                      value: "confirmation",
                      title: "At order confirmation",
                      desc: "The document is created as soon as the order is confirmed.",
                    },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setSaleTrigger(opt.value as any);
                        saveConfigMutation.mutate({ sale_trigger: opt.value as any });
                      }}
                      className={`w-full text-left border rounded-lg p-3 transition-colors ${
                        saleTrigger === opt.value
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{opt.title}</span>
                        {saleTrigger === opt.value && (
                          <CheckCircle2 className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </CardContent>
              </Card>

              {/* Default document type */}
              <Card>
                <CardHeader>
                  <CardTitle>Default sale document type</CardTitle>
                  <p className="text-sm text-muted-foreground mt-2">
                    Pick the default for most of your sales. You can override this per-sale later
                    for occasional cash/instant-payment transactions.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      value: "invoice",
                      title: "Invoice",
                      desc: "Bill the customer now, payment comes later (standard B2B/credit sale).",
                    },
                    {
                      value: "sales_receipt",
                      title: "Sales Receipt",
                      desc: "Customer pays immediately at the time of sale.",
                    },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setDefaultDocType(opt.value as any);
                        saveConfigMutation.mutate({ default_doc_type: opt.value as any });
                      }}
                      className={`w-full text-left border rounded-lg p-3 transition-colors ${
                        defaultDocType === opt.value
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{opt.title}</span>
                        {defaultDocType === opt.value && (
                          <CheckCircle2 className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </CardContent>
              </Card>

              {/* Price disclaimer */}
              <Card>
                <CardHeader>
                  <CardTitle>Pricing on sales</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded p-3">
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      Prices entered on a sale are sent to QuickBooks as the transaction amount,
                      regardless of the item's default price. The final (possibly discounted or
                      negotiated) price on the transaction is what gets recorded.
                    </p>
                  </div>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4"
                      checked={priceDisclaimerAck}
                      onChange={(e) => {
                        setPriceDisclaimerAck(e.target.checked);
                        saveConfigMutation.mutate({
                          price_disclaimer_acknowledged: e.target.checked,
                        });
                      }}
                    />
                    <span className="text-sm">
                      I understand that the price entered at time of sale is what's sent to
                      QuickBooks.
                    </span>
                  </label>
                </CardContent>
              </Card>

              <Button
                className="w-full bg-primary hover:bg-primary/90 text-white h-10"
                disabled={!priceDisclaimerAck || completeSalesConfigMutation.isPending}
                onClick={() => completeSalesConfigMutation.mutate()}
              >
                {completeSalesConfigMutation.isPending
                  ? "Saving..."
                  : "Continue to Vendor Mapping"}
              </Button>
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── PHASE 5: VENDOR MAPPING ── */}
        {phase === "vendor_mapping" && (
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle>Map Vendors to QuickBooks</CardTitle>
                      <p className="text-sm text-muted-foreground mt-2">
                        Review your vendors below. Each vendor must be linked to a QuickBooks record
                        before they can be billed through this integration.
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <Button
                        size="sm"
                        className="gap-2"
                        disabled={sending || vendors.every((v: any) => !!v.quickbooks_id)}
                        onClick={() => sendMutation.mutate({ types: ["vendor"], label: "vendors" })}
                      >
                        <Send className={`h-4 w-4 ${sending ? "animate-pulse" : ""}`} />
                        {sending
                          ? "Sending..."
                          : vendors.some((v: any) => !v.quickbooks_id)
                            ? `Send all vendors to QuickBooks (${vendors.filter((v: any) => !v.quickbooks_id).length})`
                            : "All vendors sent"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2"
                        disabled={pullDataMutation.isPending}
                        onClick={() => pullDataMutation.mutate("vendors")}
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${pullDataMutation.isPending ? "animate-spin" : ""}`}
                        />
                        {pullDataMutation.isPending ? "Pulling..." : "Pull vendors from QuickBooks"}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded p-3">
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      <strong>Note:</strong> Vendors not linked to QuickBooks cannot be billed
                      through this integration. Link or create a QuickBooks vendor record before
                      procuring from them.
                    </p>
                  </div>

                  {vendors.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      No vendors yet. You can add and map them later from the Procurement module.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {vendors.map((v: any) => {
                        const linked = !!v.quickbooks_id;
                        return (
                          <div
                            key={v.id}
                            className="flex items-center justify-between border border-border rounded-lg p-3"
                          >
                            <div>
                              <p className="font-medium">{v.name}</p>
                              {v.email && (
                                <p className="text-xs text-muted-foreground">{v.email}</p>
                              )}
                            </div>
                            {linked ? (
                              <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                                <CheckCircle2 className="h-4 w-4" /> Linked to QuickBooks
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-xs font-medium text-amber-600">
                                <AlertCircle className="h-4 w-4" /> Not linked
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Button
                className="w-full bg-primary hover:bg-primary/90 text-white h-10"
                disabled={confirmVendorsMutation.isPending}
                onClick={() => confirmVendorsMutation.mutate()}
              >
                {confirmVendorsMutation.isPending
                  ? "Saving..."
                  : "Continue to Procurement Configuration"}
              </Button>
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── PHASE 6: PROCUREMENT CONFIGURATION ── */}
        {phase === "procurement_config" && (
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Purchase trigger point */}
              <Card>
                <CardHeader>
                  <CardTitle>When is a purchase sent to QuickBooks?</CardTitle>
                  <p className="text-sm text-muted-foreground mt-2">
                    Choose the moment ERP should create a Bill in QuickBooks. Earlier PO stages
                    (creation, approval) stay internal to ERP.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      value: "goods_receipt",
                      title: "At goods receipt",
                      desc: "Recommended — the Bill is created when material is physically received into the warehouse.",
                    },
                    {
                      value: "po_creation",
                      title: "At PO creation / approval",
                      desc: "The Bill is created as soon as the purchase order is created or approved.",
                    },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setPurchaseTrigger(opt.value as any);
                        saveProcurementConfigMutation.mutate({ purchase_trigger: opt.value as any });
                      }}
                      className={`w-full text-left border rounded-lg p-3 transition-colors ${
                        purchaseTrigger === opt.value
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{opt.title}</span>
                        {purchaseTrigger === opt.value && (
                          <CheckCircle2 className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </CardContent>
              </Card>

              {/* Cost source */}
              <Card>
                <CardHeader>
                  <CardTitle>Which cost is sent on the Bill?</CardTitle>
                  <p className="text-sm text-muted-foreground mt-2">
                    Quantity and price can vary between the PO and what's actually received. Choose
                    which amount ERP sends to QuickBooks.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      value: "po_price",
                      title: "PO-negotiated price",
                      desc: "Send the price agreed on the purchase order.",
                    },
                    {
                      value: "invoice_price",
                      title: "Actual vendor invoice amount",
                      desc: "Use the actual received / vendor-invoice amount when it differs from the PO.",
                    },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setCostSource(opt.value as any);
                        saveProcurementConfigMutation.mutate({ cost_source: opt.value as any });
                      }}
                      className={`w-full text-left border rounded-lg p-3 transition-colors ${
                        costSource === opt.value
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{opt.title}</span>
                        {costSource === opt.value && (
                          <CheckCircle2 className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </CardContent>
              </Card>

              {/* Payables disclaimer */}
              <Card>
                <CardHeader>
                  <CardTitle>Vendor payments</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded p-3">
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      ERP does not record or manage vendor payments (Bill Payments) — those stay in
                      QuickBooks / your accountant's hands. Any "Outstanding Payables" shown in ERP
                      is a read-only reflection of QuickBooks Bill status.
                    </p>
                  </div>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4"
                      checked={payablesDisclaimerAck}
                      onChange={(e) => {
                        setPayablesDisclaimerAck(e.target.checked);
                        saveProcurementConfigMutation.mutate({
                          payables_disclaimer_acknowledged: e.target.checked,
                        });
                      }}
                    />
                    <span className="text-sm">
                      I understand that ERP does not handle vendor payments, and payables status is
                      read-only from QuickBooks.
                    </span>
                  </label>
                </CardContent>
              </Card>

              {/* Optional: bring across orders that already exist in QuickBooks */}
              <Card>
                <CardHeader>
                  <CardTitle>Import existing orders from QuickBooks</CardTitle>
                  <p className="text-sm text-muted-foreground mt-2">
                    Optional. Brings your existing QuickBooks sales orders (Estimates) and
                    purchase orders into the ERP so you start with your current order book
                    instead of an empty one. You can skip this and import later from
                    Settings &rarr; QuickBooks.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                    Orders are matched on their QuickBooks ID, so running this more than once
                    updates the same records rather than creating duplicates.
                  </div>
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    disabled={pullOrdersMutation.isPending}
                    onClick={() => pullOrdersMutation.mutate()}
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${pullOrdersMutation.isPending ? "animate-spin" : ""}`}
                    />
                    {pullOrdersMutation.isPending
                      ? "Importing orders..."
                      : "Import sales & purchase orders"}
                  </Button>
                  {ordersPulled && (
                    <p className="text-xs text-emerald-600 font-medium">
                      Imported {ordersPulled.created} new order(s)
                      {ordersPulled.updated ? `, updated ${ordersPulled.updated}` : ""}.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-10"
                disabled={!payablesDisclaimerAck || completeMutation.isPending}
                onClick={() => completeMutation.mutate()}
              >
                {completeMutation.isPending ? "Completing..." : "Complete Onboarding"}
              </Button>
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── PHASE 7: COMPLETED ── */}
        {phase === "completed" && (
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-12"
            >
              <div className="mb-6 flex justify-center">
                <CheckCircle2 className="h-20 w-20 text-emerald-600" />
              </div>
              <h2 className="text-3xl font-bold mb-2">Onboarding Complete!</h2>
              <p className="text-muted-foreground mb-8">
                Your inventory has been configured. You can now use the ERP system fully.
              </p>
              <div className="mx-auto mb-8 flex max-w-md flex-col items-center gap-2">
                <Button
                  variant="outline"
                  size="lg"
                  className="gap-2"
                  disabled={sending}
                  onClick={() => sendMutation.mutate({ label: "everything" })}
                >
                  <Send className={`h-5 w-5 ${sending ? "animate-pulse" : ""}`} />
                  {sending ? "Sending..." : "Send everything to QuickBooks"}
                </Button>
                <p className="text-xs text-muted-foreground">
                  Sends customers, vendors, items, orders, invoices, bills, payments and journal
                  entries that are not in QuickBooks yet. It runs in the background; progress and
                  anything that could not be sent show in Accounting &gt; QuickBooks.
                </p>
              </div>
              <Button
                className="bg-primary hover:bg-primary/90"
                size="lg"
                onClick={() => navigate("/")}
              >
                Go to Dashboard
              </Button>
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── Shared footer: Back / Skip (hidden on the completed screen) ── */}
        {phase !== "completed" && (
          <div className="flex items-center justify-between gap-3 border-t-2 border-border pt-5">
            <Button
              variant="outline"
              size="lg"
              className="gap-2 border-2 border-primary/60 font-semibold text-primary hover:bg-primary/10 disabled:opacity-40"
              disabled={!canGoBack}
              onClick={goBack}
            >
              <ChevronLeft className="h-5 w-5" />
              Back
            </Button>
            <Button
              size="lg"
              className="gap-2 bg-amber-500 font-semibold text-white shadow-md hover:bg-amber-600"
              disabled={isLastPhase && completeMutation.isPending}
              onClick={skipPhase}
            >
              {isLastPhase
                ? completeMutation.isPending
                  ? "Finishing…"
                  : "Skip & Finish"
                : "Skip this step"}
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        )}
        </div>
      </main>
    </div>
  );
}
