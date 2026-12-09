import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CompanyDataImport } from "@/components/onboarding/CompanyDataImport";
import {
  getSubscriptionPlans,
  selectSubscriptionPlan,
  completeOnboarding,
  register as registerUser,
  getUsers,
  getQuickBooksStatus,
  connectQuickBooks,
  syncQuickBooks,
  getOnboardingStatus,
  getAccountingMode,
  setAccountingMode,
} from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Droplets,
  Check,
  X,
  Loader2,
  Users,
  Warehouse,
  Factory,
  Sparkles,
  ShieldCheck,
  UserPlus,
  Crown,
  Cloud,
  RefreshCw,
} from "lucide-react";

interface PlanInfo {
  id: string;
  name: string;
  tagline: string;
  user_limit: number | null;
  warehouse_limit: number | null;
  production_line_limit: number | null;
  ai_monthly_message_limit: number;
  features: string[];
  excluded: string[];
}

interface Member {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
}

const ROLES = [
  { value: "production", label: "Production" },
  { value: "store", label: "Store" },
  { value: "quality", label: "Quality" },
  { value: "sales", label: "Sales" },
  { value: "finance", label: "Finance" },
  { value: "hr", label: "HR" },
];

const limitLabel = (n: number | null) => (n === null ? "Unlimited" : String(n));

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subscription, refresh } = useSubscription();

  // Wizard step: 1 = select plan, 2 = register members
  const [step, setStep] = useState<1 | 2>(subscription && !subscription.onboarding_completed ? 2 : 1);

  // Step 1 state
  const [plans, setPlans] = useState<PlanInfo[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string>(subscription?.plan ?? "standard");
  const [confirmingPlan, setConfirmingPlan] = useState(false);

  // Step 2 state
  const [members, setMembers] = useState<Member[]>([]);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    role: "production",
  });
  const [addingMember, setAddingMember] = useState(false);

  // Accounting system choice (locked once chosen)
  const [acctMode, setAcctMode] = useState<"standard" | "indian" | null>(null);
  const [acctLocked, setAcctLocked] = useState(false);
  const [stateCode, setStateCode] = useState("");
  const [gstin, setGstin] = useState("");
  useEffect(() => {
    getAccountingMode()
      .then((r) => {
        if (r.data?.chosen) {
          setAcctMode(r.data.mode);
          setAcctLocked(true);
        }
      })
      .catch(() => undefined);
  }, []);
  const [finishing, setFinishing] = useState(false);

  // QuickBooks (development/sandbox account) integration state
  const [quickBooks, setQuickBooks] = useState<any>(null);
  const [qbBusy, setQbBusy] = useState(false);

  useEffect(() => {
    getSubscriptionPlans()
      .then((res) => setPlans(res.data.plans))
      .catch(() => toast.error("Failed to load subscription plans"))
      .finally(() => setPlansLoading(false));
  }, []);

  // Show the result of the QuickBooks OAuth redirect, then clean the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("quickbooks");
    if (!result) return;
    if (result === "connected") {
      toast.success("QuickBooks sandbox connected", {
        description: "You can sync data now or finish setup first.",
      });
    } else {
      toast.error("QuickBooks connection failed", {
        description: "Please try again from this page or from Settings later.",
      });
    }
    params.delete("quickbooks");
    const query = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, []);

  const loadMembers = () =>
    getUsers()
      .then((res) => setMembers(res.data))
      .catch(() => toast.error("Failed to load team members"));

  const loadQuickBooks = () =>
    getQuickBooksStatus()
      .then((res) => setQuickBooks(res.data))
      .catch(() => setQuickBooks(null));

  useEffect(() => {
    if (step === 2) {
      loadMembers();
      loadQuickBooks();
    }
  }, [step]);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === (subscription?.plan ?? selectedPlan)),
    [plans, subscription, selectedPlan]
  );

  const userLimit = subscription?.user_limit ?? null;
  const seatsUsed = members.length;
  const seatsLeft = userLimit === null ? null : Math.max(0, userLimit - seatsUsed);
  const atUserLimit = seatsLeft !== null && seatsLeft <= 0;

  const companySlug = user?.company_slug ?? "company";
  const usernamePreview = `${
    form.first_name.toLowerCase().replace(/[^a-z0-9]/g, "") || "name"
  }.${form.role}@${companySlug}`;

  const handleConfirmPlan = async () => {
    setConfirmingPlan(true);
    try {
      await selectSubscriptionPlan(selectedPlan);
      await refresh();
      toast.success(`${plans.find((p) => p.id === selectedPlan)?.name ?? "Plan"} plan activated`);
      setStep(2);
    } catch (error: any) {
      toast.error("Could not select plan", {
        description: error.response?.data?.detail || "Please try again.",
      });
    } finally {
      setConfirmingPlan(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (atUserLimit) {
      toast.error("User limit reached for your plan");
      return;
    }
    setAddingMember(true);
    try {
      const res = await registerUser(form);
      toast.success(`${res.data.username} registered as ${form.role}`, {
        description: "Share this username and password with them — they'll use it to sign in.",
        duration: 8000,
      });
      setForm({ first_name: "", last_name: "", email: "", password: "", role: form.role });
      await loadMembers();
    } catch (error: any) {
      const data = error.response?.data;
      const description =
        typeof data === "string"
          ? data
          : data
            ? Object.entries(data)
                .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(" ") : msgs}`)
                .join(" — ")
            : "Please check the details and try again.";
      toast.error("Could not register member", { description });
    } finally {
      setAddingMember(false);
    }
  };

  const handleQuickBooksConnect = async () => {
    setQbBusy(true);
    try {
      // First complete the company onboarding
      await completeOnboarding();
      await refresh();

      // Then connect to QB
      const res = await connectQuickBooks("/settings");
      window.location.href = res.data.authorization_url;
    } catch (error: any) {
      toast.error("Could not start QuickBooks connection", {
        description: error.response?.data?.detail || "Check the sandbox credentials and try again.",
      });
      setQbBusy(false);
    }
  };

  const handleQuickBooksSync = async () => {
    setQbBusy(true);
    try {
      await syncQuickBooks("all");
      await loadQuickBooks();
      toast.success("QuickBooks sandbox data synced", {
        description: "Customers, vendors and items were imported from your sandbox company.",
      });
    } catch (error: any) {
      toast.error("QuickBooks sync failed", {
        description: error.response?.data?.detail || "Please try again.",
      });
    } finally {
      setQbBusy(false);
    }
  };

  const handleFinish = async () => {
    if (!acctMode) {
      toast.error("Choose an accounting system to continue");
      return;
    }
    if (!acctLocked && acctMode === "indian" && !/^\d{1,2}$/.test(stateCode.trim())) {
      toast.error("Enter your GST state code (e.g. 27 for Maharashtra)");
      return;
    }
    setFinishing(true);
    try {
      if (!acctLocked) {
        await setAccountingMode({
          mode: acctMode,
          ...(acctMode === "indian" ? { state_code: stateCode.trim(), gstin: gstin.trim().toUpperCase() } : {}),
        });
        setAcctLocked(true);
      }
      await completeOnboarding();
      await refresh();
      toast.success("Company setup complete. Welcome to VGT ERP AI!");

      // Only route into QuickBooks onboarding if QB is actually connected and
      // its onboarding isn't finished yet. Otherwise the plan wizard ends at
      // the dashboard.
      try {
        const qb = await getQuickBooksStatus();
        if (qb.data?.connected) {
          const status = await getOnboardingStatus();
          if (status.data?.status && status.data.status !== "completed") {
            navigate("/quickbooks-onboarding", { replace: true });
            return;
          }
        }
      } catch (e) {
        console.error('Could not check QB onboarding status:', e);
      }

      // Otherwise go to dashboard
      navigate("/");
    } catch (error: any) {
      toast.error("Could not complete setup", {
        description: error.response?.data?.detail || "Please try again.",
      });
    } finally {
      setFinishing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded bg-primary">
              <Droplets className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">VGT ERP AI</p>
              <p className="mt-0.5 text-[10px] leading-none text-muted-foreground">Company Setup</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className={step === 1 ? "font-semibold text-foreground" : ""}>1. Select plan</span>
            <span>→</span>
            <span className={step === 2 ? "font-semibold text-foreground" : ""}>2. Register members</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {step === 1 ? (
          <>
            <div className="mb-8 text-center">
              <h1 className="text-2xl font-semibold">Select a plan for your company</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                The plan controls which modules and limits your company gets. User roles keep controlling daily access.
              </p>
            </div>

            {plansLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {plans.map((plan) => {
                  const selected = selectedPlan === plan.id;
                  const isAI = plan.id === "premium_ai";
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlan(plan.id)}
                      className={`flex flex-col rounded-lg border-2 bg-card p-5 text-left transition-all ${
                        selected ? "border-primary shadow-md" : "border-border hover:border-primary/40"
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-sm font-semibold">
                          {isAI && <Sparkles className="h-4 w-4 text-primary" />}
                          {plan.name}
                        </span>
                        {selected && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                            <Check className="h-3 w-3 text-white" />
                          </span>
                        )}
                      </div>
                      <p className="mb-4 min-h-8 text-xs text-muted-foreground">{plan.tagline}</p>

                      <div className="mb-4 space-y-1.5 rounded bg-muted/50 p-2.5 text-xs">
                        <div className="flex items-center gap-2">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{limitLabel(plan.user_limit)} users</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{limitLabel(plan.warehouse_limit)} warehouse{plan.warehouse_limit === 1 ? "" : "s"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Factory className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{limitLabel(plan.production_line_limit)} production lines</span>
                        </div>
                      </div>

                      <ul className="flex-1 space-y-1.5">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-1.5 text-xs">
                            <Check className="mt-0.5 h-3 w-3 shrink-0 text-green-600" />
                            <span>{f}</span>
                          </li>
                        ))}
                        {plan.excluded.map((f) => (
                          <li key={f} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                            <X className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground/60" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-8 flex justify-center">
              <Button
                size="lg"
                disabled={plansLoading || confirmingPlan}
                onClick={handleConfirmPlan}
                className="min-w-56"
              >
                {confirmingPlan ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Activating plan...</>
                ) : (
                  <>Continue with {plans.find((p) => p.id === selectedPlan)?.name ?? "selected plan"}</>
                )}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="mb-8 text-center">
              <h1 className="text-2xl font-semibold">Register your team members</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Add the people in your company. Only <strong>one admin</strong> is allowed — that's you
                {user ? ` (${user.username})` : ""}. Everyone else gets a functional role.
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
                {user?.company_name && <Badge>{user.company_name}</Badge>}
                {activePlan && <Badge variant="secondary">{activePlan.name} plan</Badge>}
                <Badge variant={atUserLimit ? "destructive" : "outline"}>
                  <Users className="mr-1 h-3 w-3" />
                  {seatsUsed}{userLimit !== null ? ` / ${userLimit}` : ""} users
                  {seatsLeft !== null && !atUserLimit ? ` — ${seatsLeft} left` : ""}
                  {userLimit === null ? " — unlimited" : ""}
                </Badge>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Add member form */}
              <div className="rounded-lg border border-border bg-card p-6">
                <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                  <UserPlus className="h-4 w-4 text-primary" />
                  Add a team member
                </h2>
                <form onSubmit={handleAddMember} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">First name *</Label>
                      <Input
                        value={form.first_name}
                        onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                        placeholder="First name"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Last name</Label>
                      <Input
                        value={form.last_name}
                        onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                        placeholder="Last name"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Email</Label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="jsmith@company.com"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Password *</Label>
                      <Input
                        type="password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="••••••••"
                        required
                        minLength={6}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Role *</Label>
                      <Select value={form.role} onValueChange={(role) => setForm({ ...form, role })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLES.map((r) => (
                            <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                          ))}
                          <SelectItem value="admin" disabled>
                            Admin — already taken
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="rounded border border-border bg-muted/40 px-3 py-2">
                    <p className="text-xs text-muted-foreground">
                      Username (auto-generated):{" "}
                      <span className="font-mono font-medium text-foreground">{usernamePreview}</span>
                    </p>
                  </div>
                  <Button type="submit" className="w-full" disabled={addingMember || atUserLimit}>
                    {addingMember ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Registering...</>
                    ) : atUserLimit ? (
                      "User limit reached for your plan"
                    ) : (
                      <><UserPlus className="mr-2 h-4 w-4" />Register member</>
                    )}
                  </Button>
                </form>
              </div>

              {/* Registered members */}
              <div className="rounded-lg border border-border bg-card p-6">
                <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Registered members
                </h2>
                {members.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No members yet.</p>
                ) : (
                  <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
                    {members.map((m) => (
                      <li
                        key={m.id}
                        className="flex items-center justify-between rounded border border-border/60 px-3 py-2"
                      >
                        <div>
                          <p className="text-sm font-medium">
                            {m.first_name || m.last_name ? `${m.first_name} ${m.last_name}`.trim() : m.username}
                          </p>
                          <p className="text-xs text-muted-foreground">{m.username}{m.email ? ` · ${m.email}` : ""}</p>
                        </div>
                        <Badge variant={m.role === "admin" ? "default" : "secondary"} className="capitalize">
                          {m.role === "admin" && <Crown className="mr-1 h-3 w-3" />}
                          {m.role}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Optional: bulk-import company data via Excel */}
            <div className="mt-8 rounded-2xl border border-border bg-card p-6">
              <CompanyDataImport />
            </div>

            {/* Optional: connect QuickBooks sandbox for accounting data */}
            <div className="mt-8 rounded-2xl border border-border bg-card p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Cloud className="h-4 w-4 text-primary" />
                    Connect QuickBooks
                    <Badge variant="outline" className="uppercase">
                      {quickBooks?.environment || "sandbox"}
                    </Badge>
                    {quickBooks?.connected && (
                      <Badge className="bg-green-600 text-white hover:bg-green-600">
                        <Check className="mr-1 h-3 w-3" />
                        Connected
                      </Badge>
                    )}
                  </h2>
                  <p className="mt-1 max-w-xl text-xs text-muted-foreground">
                    {quickBooks?.connected
                      ? `Linked to ${quickBooks?.connection?.company_name || "your QuickBooks sandbox company"}. Sync now to import customers, vendors and items, or finish setup and sync later.`
                      : "Optional — link your QuickBooks developer (sandbox) account to import customers, vendors and items into the ERP. You can also connect later from Settings."}
                  </p>
                  {quickBooks && !quickBooks.configured && (
                    <p className="mt-1 text-xs text-destructive">
                      QuickBooks sandbox credentials are not configured on the server.
                    </p>
                  )}
                </div>
                <div className="shrink-0">
                  {quickBooks?.connected ? (
                    <Button variant="outline" onClick={handleQuickBooksSync} disabled={qbBusy}>
                      {qbBusy ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Syncing...</>
                      ) : (
                        <><RefreshCw className="mr-2 h-4 w-4" />Sync sandbox data</>
                      )}
                    </Button>
                  ) : (
                    <Button
                      onClick={handleQuickBooksConnect}
                      disabled={qbBusy || (quickBooks ? !quickBooks.configured : false)}
                    >
                      {qbBusy ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Redirecting...</>
                      ) : (
                        <><Cloud className="mr-2 h-4 w-4" />Connect QuickBooks Sandbox</>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="mx-auto mt-8 max-w-3xl rounded-lg border bg-card p-5">
              <h3 className="text-sm font-semibold">Accounting system</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {acctLocked
                  ? "Your accounting system has been chosen and cannot be changed."
                  : "Choose how your company keeps its books. This cannot be changed later."}
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {([
                  ["standard", "Existing accounting system", "The current chart of accounts, journals and reports."],
                  ["indian", "Indian accounting system", "Tally-style groups & ledgers, vouchers, GST (CGST/SGST/IGST), INR, April–March year."],
                ] as const).map(([id, title, desc]) => (
                  <button
                    key={id}
                    type="button"
                    disabled={acctLocked}
                    onClick={() => setAcctMode(id)}
                    className={`rounded-lg border-2 p-4 text-left transition-all disabled:cursor-not-allowed ${
                      acctMode === id ? "border-primary shadow-sm" : "border-border hover:border-primary/40"
                    } ${acctLocked && acctMode !== id ? "opacity-40" : ""}`}
                  >
                    <p className="text-sm font-medium">{title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
                  </button>
                ))}
              </div>
              {acctMode === "indian" && !acctLocked && (
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <div>
                    <Label htmlFor="acct-state">GST state code *</Label>
                    <Input id="acct-state" value={stateCode} maxLength={2} placeholder="27" onChange={(e) => setStateCode(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="acct-gstin">GSTIN (optional)</Label>
                    <Input id="acct-gstin" value={gstin} maxLength={15} onChange={(e) => setGstin(e.target.value)} />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-center gap-3">
              <Button variant="outline" onClick={() => setStep(1)} disabled={finishing}>
                Back to plans
              </Button>
              <Button size="lg" onClick={handleFinish} disabled={finishing} className="min-w-48">
                {finishing ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Finishing...</>
                ) : (
                  "Finish setup & enter ERP"
                )}
              </Button>
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              You can register more members later from Settings, as long as you stay within your plan's user limit.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
