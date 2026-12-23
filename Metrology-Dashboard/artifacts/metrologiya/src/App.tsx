import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import AsboblarPage from "@/pages/asboblar";
import BilimPage from "@/pages/bilim";
import BilimMaqolaPage from "@/pages/bilim-maqola";
import BilimFormaPage from "@/pages/bilim-forma";
import InstrumentForm from "@/pages/instrument-form";
import InstrumentDetail from "@/pages/instrument-detail";
import PrintReport from "@/pages/print-report";
import HujjatlarPage from "@/pages/hujjatlar";
import Notifications from "@/pages/notifications";
import ImportPage from "@/pages/import";
import InstrumentLabel from "@/pages/instrument-label";
import HisoblagichlarPage from "@/pages/hisoblagichlar";
import Workshops from "@/pages/workshops";
import WorkshopDetail from "@/pages/workshop-detail";
import QrScan from "@/pages/qr-scan";
import Statistics from "@/pages/statistics";
import KirishSahifasi from "@/pages/kirish-sahifa";
import UsersPage from "@/pages/users";
import RequestsPage from "@/pages/requests";
import AboutPage from "@/pages/about";
import ArchivePage from "@/pages/archive";
import PlanPage from "@/pages/plan";
import EtalonlarPage from "@/pages/etalonlar";
import EtalonFormPage from "@/pages/etalon-form";
import EtalonDetailPage from "@/pages/etalon-detail";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";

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
            <Route path="/asboblar" component={AsboblarPage} />
            <Route path="/instruments/new" component={InstrumentForm} />
            <Route path="/notifications" component={Notifications} />
            <Route path="/hujjatlar" component={HujjatlarPage} />
            <Route path="/import" component={ImportPage} />
            <Route path="/qr-scan" component={QrScan} />
            <Route path="/bilim" component={BilimPage} />
            <Route path="/bilim/yangi" component={BilimFormaPage} />
            <Route path="/bilim/:id/tahrir" component={BilimFormaPage} />
            <Route path="/bilim/:id" component={BilimMaqolaPage} />
            <Route path="/statistics" component={Statistics} />
            <Route path="/plan" component={PlanPage} />
            <Route path="/users" component={UsersPage} />
            <Route path="/hisoblagichlar" component={HisoblagichlarPage} />
            <Route path="/requests" component={RequestsPage} />
            <Route path="/about" component={AboutPage} />
            <Route path="/archive" component={ArchivePage} />
            <Route path="/etalonlar" component={EtalonlarPage} />
            <Route path="/etalonlar/yangi" component={EtalonFormPage} />
            <Route path="/etalonlar/:id" component={EtalonDetailPage} />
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

// Kirmagan foydalanuvchiga bo'lim haqidagi bosh sahifa (landing) va kirish shakli ko'rsatiladi.
// Kirgandan keyin foydalanuvchi o'zi ochgan manzilda qoladi (masalan /instruments/5).
function AuthGate() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-[color:var(--c-6e6e73)]">Yuklanmoqda...</div>;
  }
  if (!user) return <KirishSahifasi />;
  return <Router />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AuthGate />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
