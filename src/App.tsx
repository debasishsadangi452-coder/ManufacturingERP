import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AIProvider, useAI } from "@/contexts/AIContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AIChatbot } from "@/components/ai/AIChatbot";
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
import Finance from "./pages/Finance";
import Sales from "./pages/Sales";
import Placeholder from "./pages/Placeholder";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";


const queryClient = new QueryClient();

const ProtectedRoute = ({ children, roles }: { children: React.ReactNode; roles?: string[] }) => {
  const { isAuthenticated, user, isLoading } = useAuth();
  
  if (isLoading) {
    return null; // The AuthWrapper already handles the main loading state
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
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
        <AIProvider>
          <TooltipProvider>
            <ToasterManager />
            <AuthWrapper />
          </TooltipProvider>
        </AIProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

const AuthWrapper = () => {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-muted-foreground animate-pulse">Initializing FreshFizz ERP...</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
        <Route path="/production" element={<ProtectedRoute roles={["admin", "production"]}><Production /></ProtectedRoute>} />
        <Route path="/projection" element={<ProtectedRoute roles={["admin", "production", "quality"]}><Projection /></ProtectedRoute>} />
        <Route path="/inventory" element={<ProtectedRoute roles={["admin", "store", "production"]}><Inventory /></ProtectedRoute>} />
        <Route path="/procurement" element={<ProtectedRoute roles={["admin", "store"]}><Procurement /></ProtectedRoute>} />
        <Route path="/quality" element={<ProtectedRoute roles={["admin", "quality"]}><Quality /></ProtectedRoute>} />
        <Route path="/maintenance" element={<ProtectedRoute roles={["admin", "production", "quality"]}><Maintenance /></ProtectedRoute>} />
        <Route path="/audit-logs" element={<ProtectedRoute roles={["admin"]}><AuditLogs /></ProtectedRoute>} />
        <Route path="/logistics" element={<ProtectedRoute roles={["admin", "sales", "store"]}><Logistics /></ProtectedRoute>} />
        <Route path="/workforce" element={<ProtectedRoute><Workforce /></ProtectedRoute>} />
        <Route path="/ai" element={<ProtectedRoute roles={["admin", "production"]}><AIAutomation /></ProtectedRoute>} />
        <Route path="/finance" element={<ProtectedRoute roles={["admin", "finance"]}><Finance /></ProtectedRoute>} />
        <Route path="/sales" element={<ProtectedRoute roles={["admin", "sales"]}><Sales /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute roles={["admin"]}><Settings /></ProtectedRoute>} />
        <Route path="/help" element={<ProtectedRoute><Placeholder title="Help & Support" subtitle="Get help and documentation" /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <AIChatbot />
    </BrowserRouter>
  );
};

export default App;

