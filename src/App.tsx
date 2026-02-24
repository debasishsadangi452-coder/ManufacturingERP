import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AIProvider } from "@/contexts/AIContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AIChatbot } from "@/components/ai/AIChatbot";
import Index from "./pages/Index";
import Production from "./pages/Production";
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

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <AIProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
              <Route path="/production" element={<ProtectedRoute><Production /></ProtectedRoute>} />
              <Route path="/inventory" element={<ProtectedRoute><Inventory /></ProtectedRoute>} />
              <Route path="/procurement" element={<ProtectedRoute><Procurement /></ProtectedRoute>} />
              <Route path="/quality" element={<ProtectedRoute><Quality /></ProtectedRoute>} />
              <Route path="/maintenance" element={<ProtectedRoute><Maintenance /></ProtectedRoute>} />
              <Route path="/logistics" element={<ProtectedRoute><Logistics /></ProtectedRoute>} />
              <Route path="/workforce" element={<ProtectedRoute><Workforce /></ProtectedRoute>} />
              <Route path="/ai" element={<ProtectedRoute><AIAutomation /></ProtectedRoute>} />
              <Route path="/finance" element={<ProtectedRoute><Finance /></ProtectedRoute>} />
              <Route path="/sales" element={<ProtectedRoute><Sales /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><Placeholder title="Settings" subtitle="System configuration" /></ProtectedRoute>} />
              <Route path="/help" element={<ProtectedRoute><Placeholder title="Help & Support" subtitle="Get help and documentation" /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <AIChatbot />
          </BrowserRouter>
        </TooltipProvider>
      </AIProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;

