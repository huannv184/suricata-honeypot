import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Alerts from "@/pages/alerts";
import Logs from "@/pages/logs";
import NetworkTraffic from "@/pages/network-traffic";
import Honeypot from "@/pages/honeypot";
import Rules from "@/pages/rules";
import Reports from "@/pages/reports";
import Configuration from "@/pages/configuration";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/alerts" component={Alerts} />
          <Route path="/logs" component={Logs} />
          <Route path="/network-traffic" component={NetworkTraffic} />
          <Route path="/honeypot" component={Honeypot} />
          <Route path="/rules" component={Rules} />
          <Route path="/reports" component={Reports} />
          <Route path="/configuration" component={Configuration} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
