import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, TrendingUp, Bug, Shield } from "lucide-react";

export default function QuickStats() {
  const { data: alertStats } = useQuery({
    queryKey: ["/api/alerts/stats"],
    refetchInterval: 5000,
  });

  const { data: systemMetrics } = useQuery({
    queryKey: ["/api/system/metrics"],
    refetchInterval: 10000,
  });

  const { data: honeypotStats } = useQuery({
    queryKey: ["/api/honeypot/stats"],
    refetchInterval: 15000,
  });

  const { data: trafficStats } = useQuery({
    queryKey: ["/api/traffic/stats"],
    refetchInterval: 5000,
  });

  const totalAlerts = (alertStats?.high || 0) + (alertStats?.medium || 0) + (alertStats?.low || 0);
  const eventsPerSecond = systemMetrics?.packetProcessingRate || 0;
  const honeypotHits = (honeypotStats?.ssh || 0) + (honeypotStats?.http || 0) + (honeypotStats?.ftp || 0);
  const blockedIps = trafficStats?.blockedIps || 0;

  const stats = [
    {
      title: "Active Alerts",
      value: totalAlerts,
      icon: AlertTriangle,
      color: "destructive",
      change: "+12%",
      changeType: "increase" as const,
      testId: "stat-active-alerts"
    },
    {
      title: "Events/Sec", 
      value: eventsPerSecond.toLocaleString(),
      icon: TrendingUp,
      color: "primary",
      change: "-3%",
      changeType: "decrease" as const,
      testId: "stat-events-per-second"
    },
    {
      title: "Honeypot Hits",
      value: honeypotHits,
      icon: Bug,
      color: "warning",
      change: "+24%", 
      changeType: "increase" as const,
      testId: "stat-honeypot-hits"
    },
    {
      title: "Blocked IPs",
      value: blockedIps.toLocaleString(),
      icon: Shield,
      color: "success",
      change: "+8%",
      changeType: "increase" as const,
      testId: "stat-blocked-ips"
    }
  ];

  const getColorClasses = (color: string) => {
    switch (color) {
      case "destructive":
        return "text-destructive bg-destructive/10";
      case "primary":
        return "text-primary bg-primary/10";
      case "warning":
        return "text-warning bg-warning/10";
      case "success":
        return "text-success bg-success/10";
      default:
        return "text-muted-foreground bg-muted/10";
    }
  };

  const getChangeColor = (changeType: string) => {
    return changeType === "increase" ? "text-destructive" : "text-success";
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.title} className="border-border bg-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className={`text-2xl font-bold ${stat.color === "destructive" ? "text-destructive" : stat.color === "primary" ? "text-primary" : stat.color === "warning" ? "text-warning" : "text-success"}`} data-testid={stat.testId}>
                    {stat.value}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${getColorClasses(stat.color)}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                <span className={getChangeColor(stat.changeType)}>{stat.change}</span> from last hour
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
