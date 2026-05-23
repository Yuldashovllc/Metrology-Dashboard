import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import InstrumentForm from "@/pages/instrument-form";
import InstrumentDetail from "@/pages/instrument-detail";
import PrintReport from "@/pages/print-report";
import Notifications from "@/pages/notifications";
import ImportPage from "@/pages/import";
import InstrumentLabel from "@/pages/instrument-label";
import Workshops from "@/pages/workshops";
import WorkshopDetail from "@/pages/workshop-detail";
import QrScan from "@/pages/qr-scan";
import Statistics from "@/pages/statistics";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/print">
        <PrintReport />
      </Route>
      <Route path="/instruments/:id/label">
        <InstrumentLabel />
      </Route>
      <Route>
        <Layout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/instruments/new" component={InstrumentForm} />
            <Route path="/notifications" component={Notifications} />
            <Route path="/import" component={ImportPage} />
            <Route path="/qr-scan" component={QrScan} />
            <Route path="/statistics" component={Statistics} />
            <Route path="/workshops" component={Workshops} />
            <Route path="/workshops/:sex" component={WorkshopDetail} />
            <Route path="/instruments/:id" component={InstrumentDetail} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
