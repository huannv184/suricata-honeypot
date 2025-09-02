import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Search, Filter, CheckCircle, X } from "lucide-react";
import { format } from "date-fns";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";

export default function Alerts() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");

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

  const { data: alerts, isLoading: alertsLoading, refetch } = useQuery({
    queryKey: ["/api/alerts"],
    refetchInterval: 10000,
  });

  const { data: alertStats } = useQuery({
    queryKey: ["/api/alerts/stats"],
    refetchInterval: 5000,
  });

  const resolveAlertMutation = useMutation({
    mutationFn: async (alertId: string) => {
      await apiRequest("PATCH", `/api/alerts/${alertId}/resolve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/alerts/stats"] });
      toast({
        title: "Success",
        description: "Alert resolved successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to resolve alert",
        variant: "destructive",
      });
    },
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high":
        return "bg-destructive text-destructive-foreground";
      case "medium":
        return "bg-warning text-black";
      case "low":
        return "bg-success text-white";
      case "info":
        return "bg-primary text-primary-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getSeverityIcon = (severity: string) => {
    return severity === "high" ? "animate-pulse" : "";
  };

  const filteredAlerts = alerts?.filter((alert) => {
    const matchesSearch = !searchTerm || 
      alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.sourceIp?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.destinationIp?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSeverity = severityFilter === "all" || alert.severity === severityFilter;
    
    return matchesSearch && matchesSeverity && !alert.isResolved;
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
                <h2 className="text-2xl font-bold text-foreground mb-2">Security Alerts</h2>
                <p className="text-muted-foreground">Monitor and manage security threats</p>
              </div>
            </div>

            {/* Alert Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <Card className="border-destructive/20 bg-destructive/5">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground">High Severity</p>
                  <p className="text-3xl font-bold text-destructive" data-testid="stat-high-alerts">
                    {alertStats?.high || 0}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-warning/20 bg-warning/5">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground">Medium Severity</p>
                  <p className="text-3xl font-bold text-warning" data-testid="stat-medium-alerts">
                    {alertStats?.medium || 0}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-success/20 bg-success/5">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground">Low Severity</p>
                  <p className="text-3xl font-bold text-success" data-testid="stat-low-alerts">
                    {alertStats?.low || 0}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground">Informational</p>
                  <p className="text-3xl font-bold text-primary" data-testid="stat-info-alerts">
                    {alertStats?.info || 0}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <div className="flex items-center space-x-4 mb-6">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search alerts, IPs, rules..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-alerts"
                />
              </div>
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="w-40" data-testid="select-severity-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="info">Info</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh-alerts">
                <Filter className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>

          {/* Alerts List */}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-foreground">
                Active Alerts ({filteredAlerts?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {alertsLoading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading alerts...</p>
                </div>
              ) : !filteredAlerts || filteredAlerts.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No active alerts found</p>
                  <p className="text-sm">All threats are currently under control</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="p-6 hover:bg-muted/20 transition-colors"
                      data-testid={`alert-row-${alert.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className="flex items-center space-x-2">
                            <div className={`w-3 h-3 rounded-full bg-${alert.severity === 'high' ? 'destructive' : alert.severity === 'medium' ? 'warning' : alert.severity === 'low' ? 'success' : 'primary'} ${getSeverityIcon(alert.severity)}`}></div>
                            <Badge className={getSeverityColor(alert.severity)}>
                              {alert.severity.toUpperCase()}
                            </Badge>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-semibold text-foreground mb-2" data-testid={`text-alert-title-${alert.id}`}>
                              {alert.title}
                            </h3>
                            <p className="text-sm text-muted-foreground mb-3" data-testid={`text-alert-description-${alert.id}`}>
                              {alert.description}
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              {alert.sourceIp && (
                                <div>
                                  <span className="text-muted-foreground">Source IP:</span>
                                  <p className="font-mono text-foreground" data-testid={`text-alert-source-${alert.id}`}>{alert.sourceIp}</p>
                                </div>
                              )}
                              {alert.destinationIp && (
                                <div>
                                  <span className="text-muted-foreground">Destination:</span>
                                  <p className="font-mono text-foreground" data-testid={`text-alert-destination-${alert.id}`}>
                                    {alert.destinationIp}:{alert.destinationPort}
                                  </p>
                                </div>
                              )}
                              {alert.rule && (
                                <div>
                                  <span className="text-muted-foreground">Rule:</span>
                                  <p className="font-mono text-foreground truncate" data-testid={`text-alert-rule-${alert.id}`}>{alert.rule}</p>
                                </div>
                              )}
                              <div>
                                <span className="text-muted-foreground">Time:</span>
                                <p className="text-foreground" data-testid={`text-alert-time-${alert.id}`}>
                                  {alert.createdAt ? format(new Date(alert.createdAt), 'MMM dd, HH:mm:ss') : ''}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => resolveAlertMutation.mutate(alert.id)}
                            disabled={resolveAlertMutation.isPending}
                            data-testid={`button-resolve-alert-${alert.id}`}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Resolve
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            data-testid={`button-dismiss-alert-${alert.id}`}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
