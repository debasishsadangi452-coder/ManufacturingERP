import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AIProvider } from "@/contexts/AIContext";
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

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AIProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/production" element={<Production />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/procurement" element={<Procurement />} />
            <Route path="/quality" element={<Quality />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/logistics" element={<Logistics />} />
            <Route path="/workforce" element={<Workforce />} />
            <Route path="/ai" element={<AIAutomation />} />
            <Route path="/finance" element={<Finance />} />
            <Route path="/sales" element={<Sales />} />
            <Route path="/settings" element={<Placeholder title="Settings" subtitle="System configuration" />} />
            <Route path="/help" element={<Placeholder title="Help & Support" subtitle="Get help and documentation" />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <AIChatbot />
        </BrowserRouter>
      </TooltipProvider>
    </AIProvider>
  </QueryClientProvider>
);

export default App;
