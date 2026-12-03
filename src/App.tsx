import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/lib/language";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import DividendsFlow from "./pages/DividendsFlow";
import ConvertOptions from "./pages/ConvertOptions";
import TaxCalculatorPage from "./pages/TaxCalculator";
import Checklist from "./pages/Checklist";
import Tax2027 from "./pages/Tax2027";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/dividends" element={<DividendsFlow />} />
            <Route path="/convert" element={<ConvertOptions />} />
            <Route path="/tax" element={<TaxCalculatorPage />} />
            <Route path="/tax-2027" element={<Tax2027 />} />
            <Route path="/checklist" element={<Checklist />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
