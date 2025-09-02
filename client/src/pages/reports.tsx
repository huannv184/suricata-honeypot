import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Download, Calendar as CalendarIcon, BarChart3, TrendingUp, Shield, Bug } from "lucide-react";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from "recharts";

export default function Reports() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [reportType, setReportType] = useState("summary");
  const [dateRange, setDateRange] = useState({ from: subDays(new Date(), 30), to: new Date() });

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

  const { data: alertStats } = useQuery({
    queryKey: ["/api/alerts/stats"],
    refetchInterval: 30000,
  });

  const { data: honeypotStats } = useQuery({
    queryKey: ["/api/honeypot/stats"],
    refetchInterval: 30000,
  });

  const { data: topAttackers } = useQuery({
    queryKey: ["/api/analytics/top-attackers"],
    refetchInterval: 30000,
  });

  const { data: attackTypes } = useQuery({
    queryKey: ["/api/analytics/attack-types"],
    refetchInterval: 60000,
  });

  // Mock data for demonstration
  const monthlyTrends = [
    { month: "Jan", alerts: 245, blocked: 1200, honeypot: 89 },
    { month: "Feb", alerts: 312, blocked: 1456, honeypot: 134 },
    { month: "Mar", alerts: 189, blocked: 987, honeypot: 67 },
    { month: "Apr", alerts: 421, blocked: 1876, honeypot: 156 },
    { month: "May", alerts: 367, blocked: 1634, honeypot: 123 },
    { month: "Jun", alerts: 298, blocked: 1323, honeypot: 98 },
  ];

  const dailyActivity = Array.from({ length: 24 }, (_, i) => ({
    hour: `${i.toString().padStart(2, '0')}:00`,
    alerts: Math.floor(Math.random() * 50) + 10,
    traffic: Math.floor(Math.random() * 1000) + 500,
  }));

  const handleExportReport = () => {
    const reportData = {
      reportType,
      dateRange,
      generatedAt: new Date().toISOString(),
      alertStats,
      honeypotStats,
      topAttackers,
      attackTypes,
      monthlyTrends,
      dailyActivity,
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `security-report-${reportType}-${format(new Date(), 'yyyy-MM-dd')}.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Report Exported",
      description: `${reportType} report exported successfully`,
    });
  };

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
                <h2 className="text-2xl font-bold text-foreground mb-2">Security Reports</h2>
                <p className="text-muted-foreground">Generate comprehensive security analytics and reports</p>
              </div>
              <div className="flex items-center space-x-2">
                <Select value={reportType} onValueChange={setReportType}>
                  <SelectTrigger className="w-40" data-testid="select-report-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="summary">Summary Report</SelectItem>
                    <SelectItem value="detailed">Detailed Analysis</SelectItem>
                    <SelectItem value="threats">Threat Intelligence</SelectItem>
                    <SelectItem value="compliance">Compliance Report</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={handleExportReport} data-testid="button-export-report">
                  <Download className="w-4 h-4 mr-2" />
                  Export Report
                </Button>
              </div>
            </div>

            {/* Report Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card className="border-destructive/20 bg-destructive/5">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Threats</p>
                      <p className="text-3xl font-bold text-destructive" data-testid="text-total-threats">
                        {(alertStats?.high || 0) + (alertStats?.medium || 0) + (alertStats?.low || 0)}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center">
                      <Shield className="w-6 h-6 text-destructive" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Last 30 days</p>
                </CardContent>
              </Card>
              
              <Card className="border-warning/20 bg-warning/5">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Honeypot Hits</p>
                      <p className="text-3xl font-bold text-warning" data-testid="text-total-honeypot-hits">
                        {(honeypotStats?.ssh || 0) + (honeypotStats?.http || 0) + (honeypotStats?.ftp || 0)}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center">
                      <Bug className="w-6 h-6 text-warning" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Last 30 days</p>
                </CardContent>
              </Card>
              
              <Card className="border-success/20 bg-success/5">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Blocked Attacks</p>
                      <p className="text-3xl font-bold text-success" data-testid="text-blocked-attacks">
                        2,156
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-success" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Last 30 days</p>
                </CardContent>
              </Card>
              
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Detection Rate</p>
                      <p className="text-3xl font-bold text-primary" data-testid="text-detection-rate">
                        94.2%
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <BarChart3 className="w-6 h-6 text-primary" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Avg accuracy</p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Monthly Trends */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg font-semibold text-foreground">Monthly Security Trends</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyTrends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="month" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="alerts" 
                        stroke="hsl(var(--destructive))" 
                        strokeWidth={2}
                        name="Alerts"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="blocked" 
                        stroke="hsl(var(--success))" 
                        strokeWidth={2}
                        name="Blocked"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="honeypot" 
                        stroke="hsl(var(--warning))" 
                        strokeWidth={2}
                        name="Honeypot"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Attack Types Distribution */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg font-semibold text-foreground">Attack Types Distribution</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={attackTypes || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={120}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {(attackTypes || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-4">
                  {(attackTypes || []).map((type, index) => (
                    <div key={type.name} className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: type.color }}></div>
                      <span className="text-sm text-foreground">{type.name}</span>
                      <span className="text-sm text-muted-foreground">{type.value}%</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Daily Activity Pattern */}
          <Card className="border-border bg-card mb-8">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-lg font-semibold text-foreground">24-Hour Activity Pattern</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyActivity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="hour" 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={10}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <Bar dataKey="alerts" fill="hsl(var(--destructive))" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Detailed Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Attackers */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg font-semibold text-foreground">Top Attack Sources</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-3">
                  {!topAttackers || topAttackers.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">
                      <p className="text-sm">No attacker data available</p>
                    </div>
                  ) : (
                    topAttackers.slice(0, 5).map((attacker, index) => (
                      <div 
                        key={attacker.ip} 
                        className="flex items-center justify-between p-3 bg-muted/10 rounded-lg"
                        data-testid={`report-attacker-${index}`}
                      >
                        <div>
                          <span className="text-sm font-medium text-foreground" data-testid={`text-attacker-ip-${index}`}>
                            {attacker.ip}
                          </span>
                          <p className="text-xs text-muted-foreground">
                            {attacker.ip.startsWith("192.168.1") ? "🇷🇺 Russia" :
                             attacker.ip.startsWith("203.0.113") ? "🇨🇳 China" :
                             attacker.ip.startsWith("198.51.100") ? "🇰🇵 North Korea" :
                             attacker.ip.startsWith("192.0.2") ? "🇮🇷 Iran" : "🌍 Unknown"}
                          </p>
                        </div>
                        <span className="text-sm font-mono text-destructive" data-testid={`text-attacker-attacks-${index}`}>
                          {attacker.attacks} attacks
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Security Recommendations */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg font-semibold text-foreground">Security Recommendations</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <h4 className="text-sm font-semibold text-destructive mb-1">High Priority</h4>
                    <p className="text-xs text-muted-foreground">
                      Increase monitoring on honeypot SSH services due to high attack volume
                    </p>
                  </div>
                  
                  <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg">
                    <h4 className="text-sm font-semibold text-warning mb-1">Medium Priority</h4>
                    <p className="text-xs text-muted-foreground">
                      Update detection rules to address new SQL injection patterns
                    </p>
                  </div>
                  
                  <div className="p-3 bg-primary/10 border border-primary/20 rounded-lg">
                    <h4 className="text-sm font-semibold text-primary mb-1">Recommendation</h4>
                    <p className="text-xs text-muted-foreground">
                      Consider implementing geoblocking for high-risk source countries
                    </p>
                  </div>
                  
                  <div className="p-3 bg-success/10 border border-success/20 rounded-lg">
                    <h4 className="text-sm font-semibold text-success mb-1">Good Practice</h4>
                    <p className="text-xs text-muted-foreground">
                      Current detection accuracy of 94.2% is within acceptable range
                    </p>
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
