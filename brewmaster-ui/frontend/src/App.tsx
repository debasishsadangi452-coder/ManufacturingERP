import { useEffect } from "react";
import * as React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { AIProvider, useAI } from "@/contexts/AIContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useLiveSync } from "@/hooks/useLiveSync";
import { SubscriptionProvider, useSubscription } from "@/contexts/SubscriptionContext";
import { AIChatbot } from "@/components/ai/AIChatbot";
import Onboarding from "./pages/Onboarding";
import Landing from "./pages/Landing";
import CampaignLanding from "./pages/landing/CampaignLanding";
import { LocaleProvider, PREFIXED_LOCALES } from "@/i18n";
import PartnershipLanding from "./pages/PartnershipLanding";
import Index from "./pages/Index";
import Production from "./pages/Production";
import Projection from "./pages/Projection";
import Inventory from "./pages/Inventory";
import Procurement from "./pages/Procurement";
import Quality from "./pages/Quality";
import Maintenance from "./pages/Maintenance";
import Logistics from "./pages/Logistics";
import Workforce from "./pages/Workforce";
import AIAutomation from "./pages/AIAutomation";
import AITeam from "./pages/AITeam";
import DigitalTwin from "./pages/DigitalTwin";
import Placeholder from "./pages/Placeholder";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import RegisterCompany from "./pages/RegisterCompany";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";
import Finance from "./pages/Finance";
import Sales from "./pages/Sales";
import QuickBooksOnboarding from "./pages/QuickBooksOnboarding";
import OrdersFromEmail from "./pages/OrdersFromEmail";
import UnitSetup from "./pages/UnitSetup";
import Traceability from "./pages/Traceability";
import Fulfilment from "./pages/Fulfilment";
import SerialsReturns from "./pages/SerialsReturns";
import Factories from "./pages/Factories";
import Instruments from "./pages/Instruments";
import Intelligence from "./pages/Intelligence";
import Suite from "./pages/Suite";
import OrderTrace from "./pages/OrderTrace";
import Executive from "./pages/Executive";
import Operations from "./pages/Operations";
import Accounting from "./pages/AccountingRouter";
import AIReports from "./pages/AIReports";
import SuperAdmin from "./pages/SuperAdmin";
import NdaGate from "./pages/NdaGate";


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,  // prevents refetch storm on tab switch
      refetchOnReconnect: true,
      retry: 1,
      staleTime: 30_000,           // data is fresh for 30s — no needless refetches
    },
  },
});

const ProtectedRoute = ({
  children,
  roles,
  requiresAIPlan,
}: {
  children: React.ReactNode;
  roles?: string[];
  requiresAIPlan?: boolean;
}) => {
  const { isAuthenticated, user, isLoading } = useAuth();
  const { needsOnboarding, isLoading: subscriptionLoading, subscription } = useSubscription();

  if (isLoading) {
    return null; // The AuthWrapper already handles the main loading state
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // The platform super admin has no company; it only uses its own portal.
  if (user?.role === "superadmin") {
    return <Navigate to="/superadmin" replace />;
  }

  if (subscriptionLoading) {
    return null;
  }

  // The company hasn't picked a plan / finished setup yet — send the admin to the wizard.
  if (needsOnboarding && user?.role === "admin") {
    return <Navigate to="/onboarding" replace />;
  }

  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  // AI pages are sold only on the Premium AI plan. A missing subscription
  // (legacy/dev tenant) is allowed through, matching the backend behaviour.
  if (requiresAIPlan && subscription && subscription.plan !== "premium_ai") {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// Onboarding is admin-only and must not re-trigger the onboarding redirect above.
const OnboardingRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (user && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

// Platform super admin portal - the fixed super admin account only.
const SuperAdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (user && user.role !== "superadmin") {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

// QB Onboarding route - admin only
const QBOnboardingRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// The floating AI chatbot is a Premium AI feature. A missing subscription
// (legacy/dev tenant) keeps it visible, matching the backend behaviour.
const PlanGatedChatbot = () => {
  const { isAuthenticated, user } = useAuth();
  const { subscription } = useSubscription();
  if (!isAuthenticated || user?.role === "superadmin") {
    return null;
  }
  if (subscription && subscription.plan !== "premium_ai") {
    return null;
  }
  return <AIChatbot />;
};

const ToasterManager = () => {
  const { isChatOpen } = useAI();
  return (
    <>
      <Toaster position={isChatOpen ? "top" : "bottom"} />
      <Sonner position={isChatOpen ? "top-center" : "bottom-right"} />
    </>
  );
};

const App = () => {
  useEffect(() => {
    const handleUpdate = () => {
      console.log("ERP data updated event received - invalidating queries");
      queryClient.invalidateQueries();
    };
    window.addEventListener('erp-data-updated', handleUpdate);
    return () => window.removeEventListener('erp-data-updated', handleUpdate);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SubscriptionProvider>
          <AIProvider>
            <TooltipProvider>
              <ToasterManager />
              <AuthWrapper />
            </TooltipProvider>
          </AIProvider>
        </SubscriptionProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return null;
};

const AuthWrapper = () => {
  const { isLoading, isAuthenticated, ndaAccepted } = useAuth();
  useLiveSync(isAuthenticated && !isLoading);

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
          <p className="text-sm text-muted-foreground">Loading VGT ERP AI...</p>
        </div>
      </div>
    );
  }

  // Signed in but has not accepted the NDA for this login yet.
  if (isAuthenticated && !ndaAccepted) {
    return <NdaGate />;
  }

  return (
    <BrowserRouter>
      <ScrollToTop />
      <LocaleProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/superadmin" element={<SuperAdminRoute><SuperAdmin /></SuperAdminRoute>} />
        <Route path="/register-company" element={<RegisterCompany />} />
        <Route path="/onboarding" element={<OnboardingRoute><Onboarding /></OnboardingRoute>} />
        <Route path="/quickbooks-onboarding" element={<QBOnboardingRoute><QuickBooksOnboarding /></QBOnboardingRoute>} />
        <Route path="/" element={isAuthenticated ? <ProtectedRoute><Index /></ProtectedRoute> : <Landing />} />
        {/* Ad-group specific landing pages. Copy lives in src/i18n. */}
        <Route path="/erp-for-first-time-buyers" element={<CampaignLanding variant="first-time" />} />
        <Route path="/replace-legacy-erp" element={<CampaignLanding variant="legacy" />} />

        {/*
          Translated landing pages, one route subtree per prefixed locale.
          Generated from LOCALES so adding a language needs no routing change.
          Language is a path prefix on the same domain — never a subdomain.
          These are public marketing pages, so they are not auth-gated: /es
          always renders the Spanish landing page.
        */}
        {PREFIXED_LOCALES.map((loc) => (
          <Route key={loc} path={`/${loc}`} element={<LocaleProvider locale={loc}><Outlet /></LocaleProvider>}>
            <Route index element={<Landing />} />
            <Route path="erp-for-first-time-buyers" element={<CampaignLanding variant="first-time" />} />
            <Route path="replace-legacy-erp" element={<CampaignLanding variant="legacy" />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        ))}
        <Route path="/crm" element={<Navigate to="/" replace />} />
        <Route path="/industries" element={<Navigate to="/" replace />} />
        <Route path="/partnership" element={<PartnershipLanding />} />
        <Route path="/production" element={<ProtectedRoute roles={["admin", "production", "sales", "store"]}><Production /></ProtectedRoute>} />
        <Route path="/projection" element={<ProtectedRoute roles={["admin", "production", "quality"]}><Projection /></ProtectedRoute>} />
        <Route path="/inventory" element={<ProtectedRoute roles={["admin", "store", "production"]}><Inventory /></ProtectedRoute>} />
        <Route path="/procurement" element={<ProtectedRoute roles={["admin", "store"]}><Procurement /></ProtectedRoute>} />
        <Route path="/quality" element={<ProtectedRoute roles={["admin", "quality"]}><Quality /></ProtectedRoute>} />
        <Route path="/maintenance" element={<ProtectedRoute roles={["admin", "production", "quality"]}><Maintenance /></ProtectedRoute>} />
        <Route path="/audit-logs" element={<ProtectedRoute roles={["admin"]}><AuditLogs /></ProtectedRoute>} />
        <Route path="/sales" element={<ProtectedRoute roles={["admin", "sales", "store"]}><Sales /></ProtectedRoute>} />
        <Route path="/orders-from-email" element={<ProtectedRoute roles={["admin", "sales", "store"]}><OrdersFromEmail /></ProtectedRoute>} />
        <Route path="/unit-setup" element={<ProtectedRoute roles={["admin", "store", "production"]}><UnitSetup /></ProtectedRoute>} />
        <Route path="/traceability" element={<ProtectedRoute roles={["admin", "quality", "store", "production"]}><Traceability /></ProtectedRoute>} />
        <Route path="/people" element={<ProtectedRoute><Suite key="hr" group="hr" /></ProtectedRoute>} />
        <Route path="/business" element={<ProtectedRoute><Suite key="business" group="business" /></ProtectedRoute>} />
        <Route path="/factories" element={<ProtectedRoute roles={["admin", "sales", "store", "quality", "production", "finance"]}><Factories /></ProtectedRoute>} />
        <Route path="/instruments" element={<ProtectedRoute roles={["admin", "sales", "store", "quality", "production", "finance"]}><Instruments /></ProtectedRoute>} />
        <Route path="/intelligence" element={<ProtectedRoute roles={["admin", "sales", "store", "quality", "production", "finance"]}><Intelligence /></ProtectedRoute>} />
        <Route path="/serials" element={<ProtectedRoute roles={["admin", "sales", "store", "quality", "production", "finance"]}><SerialsReturns /></ProtectedRoute>} />
        <Route path="/fulfilment" element={<ProtectedRoute roles={["admin", "sales", "store"]}><Fulfilment /></ProtectedRoute>} />
        <Route path="/order-trace" element={<ProtectedRoute roles={["admin", "sales", "store", "production", "quality", "finance"]}><OrderTrace /></ProtectedRoute>} />
        <Route path="/executive" element={<ProtectedRoute roles={["admin", "finance"]}><Executive /></ProtectedRoute>} />
        <Route path="/operations" element={<ProtectedRoute roles={["admin", "store", "production"]}><Operations /></ProtectedRoute>} />
        <Route path="/logistics" element={<ProtectedRoute roles={["admin", "sales", "store"]}><Logistics /></ProtectedRoute>} />
        <Route path="/workforce" element={<ProtectedRoute><Workforce /></ProtectedRoute>} />
        <Route path="/ai" element={<ProtectedRoute roles={["admin", "production"]} requiresAIPlan><AIAutomation /></ProtectedRoute>} />
        <Route path="/ai-team" element={<ProtectedRoute requiresAIPlan><AITeam /></ProtectedRoute>} />
        <Route path="/digital-twin" element={<ProtectedRoute roles={["admin", "finance", "production"]}><DigitalTwin /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute roles={["admin"]}><Settings /></ProtectedRoute>} />
        <Route path="/finance" element={<ProtectedRoute roles={["admin", "finance"]}><Finance /></ProtectedRoute>} />
        <Route path="/accounting" element={<ProtectedRoute roles={["admin", "finance"]}><Accounting /></ProtectedRoute>} />
        <Route path="/ai-reports" element={<ProtectedRoute><AIReports /></ProtectedRoute>} />
        <Route path="/help" element={<ProtectedRoute><Placeholder title="Help & Support" subtitle="Get help and documentation" /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </LocaleProvider>
      <PlanGatedChatbot />
    </BrowserRouter>
  );
};

export default App;
