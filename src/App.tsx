import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Production from "./pages/Production";
import Inventory from "./pages/Inventory";
import Quality from "./pages/Quality";
import Maintenance from "./pages/Maintenance";
import Placeholder from "./pages/Placeholder";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/production" element={<Production />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/procurement" element={<Placeholder title="Procurement" subtitle="Manage vendors and purchase orders" />} />
          <Route path="/quality" element={<Quality />} />
          <Route path="/maintenance" element={<Maintenance />} />
          <Route path="/logistics" element={<Placeholder title="Logistics" subtitle="Manage packaging and delivery routes" />} />
          <Route path="/workforce" element={<Placeholder title="Workforce" subtitle="Manage shifts and labor allocation" />} />
          <Route path="/ai" element={<Placeholder title="AI & Automation" subtitle="AI-powered insights and automation" />} />
          <Route path="/finance" element={<Placeholder title="Finance" subtitle="Financial reporting and compliance" />} />
          <Route path="/settings" element={<Placeholder title="Settings" subtitle="System configuration" />} />
          <Route path="/help" element={<Placeholder title="Help & Support" subtitle="Get help and documentation" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
