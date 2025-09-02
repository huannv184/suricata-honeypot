import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar } from "recharts";
import { Activity, TrendingUp, TrendingDown, Shield } from "lucide-react";

export default function NetworkTraffic() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [timeRange, setTimeRange] = useState("24h");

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

  const { data: trafficData, isLoading: trafficLoading } = useQuery({
    queryKey: ["/api/traffic/chart", timeRange],
    refetchInterval: 30000,
  });

  const { data: trafficStats } = useQuery({
    queryKey: ["/api/traffic/stats"],
    refetchInterval: 10000,
  });

  const { data: topTargets } = useQuery({
    queryKey: ["/api/analytics/top-targets"],
    refetchInterval: 30000,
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
          <div className="mb-8">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">Network Traffic Analysis</h2>
                <p className="text-muted-foreground">Monitor network flows and bandwidth utilization</p>
              </div>
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-40" data-testid="select-time-range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1h">Last Hour</SelectItem>
                  <SelectItem value="24h">Last 24 Hours</SelectItem>
                  <SelectItem value="7d">Last 7 Days</SelectItem>
                  <SelectItem value="30d">Last 30 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Traffic Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card className="border-border bg-card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Inbound Traffic</p>
                      <p className="text-2xl font-bold text-primary" data-testid="text-inbound-traffic">
                        {trafficStats?.inbound || "0 GB/s"}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-primary" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    <span className="text-success">+5%</span> from last hour
                  </p>
                </CardContent>
              </Card>
              
              <Card className="border-border bg-card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Outbound Traffic</p>
                      <p className="text-2xl font-bold text-secondary-foreground" data-testid="text-outbound-traffic">
                        {trafficStats?.outbound || "0 GB/s"}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                      <TrendingDown className="w-6 h-6 text-secondary-foreground" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    <span className="text-success">-2%</span> from last hour
                  </p>
                </CardContent>
              </Card>
              
              <Card className="border-border bg-card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Blocked Traffic</p>
                      <p className="text-2xl font-bold text-destructive" data-testid="text-blocked-traffic">
                        {trafficStats?.blocked || "0 GB/s"}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center">
                      <Shield className="w-6 h-6 text-destructive" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    <span className="text-warning">+15%</span> from last hour
                  </p>
                </CardContent>
              </Card>
              
              <Card className="border-border bg-card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Connections/sec</p>
                      <p className="text-2xl font-bold text-success" data-testid="text-connections-per-sec">
                        1,247
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                      <Activity className="w-6 h-6 text-success" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    <span className="text-success">+8%</span> from last hour
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Traffic Chart */}
          <Card className="border-border bg-card mb-8">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-lg font-semibold text-foreground">Traffic Flow Over Time</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {trafficLoading ? (
                <div className="w-full h-80 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
                    <p className="text-sm text-muted-foreground">Loading traffic data...</p>
                  </div>
                </div>
              ) : (
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trafficData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="time" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        label={{ value: 'MB/s', angle: -90, position: 'insideLeft' }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="inbound" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={2}
                        dot={false}
                        name="Inbound"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="outbound" 
                        stroke="hsl(var(--secondary-foreground))" 
                        strokeWidth={2}
                        dot={false}
                        name="Outbound"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="blocked" 
                        stroke="hsl(var(--destructive))" 
                        strokeWidth={2}
                        dot={false}
                        name="Blocked"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Additional Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Targets */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg font-semibold text-foreground">Top Traffic Destinations</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {!topTargets || topTargets.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">
                      <p className="text-sm">No traffic data available</p>
                    </div>
                  ) : (
                    topTargets.slice(0, 5).map((target, index) => (
                      <div 
                        key={target.ip} 
                        className="flex items-center justify-between p-3 bg-muted/10 rounded-lg"
                        data-testid={`traffic-target-${index}`}
                      >
                        <div>
                          <span className="text-sm font-medium text-foreground" data-testid={`text-target-ip-${index}`}>
                            {target.ip}
                          </span>
                          <p className="text-xs text-muted-foreground">
                            {target.ip.includes("10.0.1.50") ? "Web Server" : 
                             target.ip.includes("10.0.1.60") ? "Database Server" :
                             target.ip.includes("10.0.2.10") ? "Honeypot SSH" :
                             target.ip.includes("10.0.1.70") ? "Mail Server" : "Unknown Service"}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-mono text-primary" data-testid={`text-target-bytes-${index}`}>
                            {Math.floor(Math.random() * 1000)} MB
                          </span>
                          <p className="text-xs text-muted-foreground">{target.attacks} connections</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Protocol Distribution */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg font-semibold text-foreground">Protocol Distribution</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-primary rounded-full"></div>
                      <span className="text-sm text-foreground">HTTP/HTTPS</span>
                    </div>
                    <span className="text-sm font-mono text-muted-foreground">67%</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-success rounded-full"></div>
                      <span className="text-sm text-foreground">SSH</span>
                    </div>
                    <span className="text-sm font-mono text-muted-foreground">15%</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-warning rounded-full"></div>
                      <span className="text-sm text-foreground">DNS</span>
                    </div>
                    <span className="text-sm font-mono text-muted-foreground">8%</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-destructive rounded-full"></div>
                      <span className="text-sm text-foreground">FTP</span>
                    </div>
                    <span className="text-sm font-mono text-muted-foreground">5%</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-muted-foreground rounded-full"></div>
                      <span className="text-sm text-foreground">Other</span>
                    </div>
                    <span className="text-sm font-mono text-muted-foreground">5%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
