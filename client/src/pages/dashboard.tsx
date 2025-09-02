import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import QuickStats from "@/components/dashboard/QuickStats";
import RecentAlerts from "@/components/dashboard/RecentAlerts";
import ThreatMap from "@/components/dashboard/ThreatMap";
import TrafficChart from "@/components/dashboard/TrafficChart";
import AttackTypesChart from "@/components/dashboard/AttackTypesChart";
import HoneypotActivity from "@/components/dashboard/HoneypotActivity";
import RuleManagement from "@/components/dashboard/RuleManagement";
import LogAnalysis from "@/components/dashboard/LogAnalysis";
import PerformanceMetrics from "@/components/dashboard/PerformanceMetrics";
import { useWebSocket } from "@/hooks/useWebSocket";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  // WebSocket connection for real-time updates
  const { isConnected } = useWebSocket({
    onMessage: (data) => {
      if (data.type === "alert") {
        toast({
          title: "New Security Alert",
          description: data.title,
          variant: data.severity === "high" ? "destructive" : "default",
        });
      }
    },
    onConnect: () => {
      console.log("Connected to real-time monitoring");
    },
    onDisconnect: () => {
      console.log("Disconnected from real-time monitoring");
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-foreground">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-6 overflow-y-auto">
          {/* Dashboard Header */}
          <div className="mb-8">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">Security Dashboard</h2>
                <p className="text-muted-foreground">Real-time monitoring and threat detection</p>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success' : 'bg-destructive'}`}></div>
                  <span className="text-sm text-muted-foreground">
                    {isConnected ? "Real-time Connected" : "Connection Lost"}
                  </span>
                </div>
              </div>
            </div>
            
            <QuickStats />
          </div>

          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="lg:col-span-2">
              <RecentAlerts />
            </div>
            <ThreatMap />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <TrafficChart />
            <AttackTypesChart />
          </div>

          {/* Detailed Panels Section */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
            <HoneypotActivity />
            <RuleManagement />
          </div>

          {/* Log Analysis Section */}
          <LogAnalysis />

          {/* Performance Metrics Section */}
          <PerformanceMetrics />
        </main>
      </div>
    </div>
  );
}
