import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, RefreshCw, Filter, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

export default function RecentAlerts() {
  const { data: alerts, refetch, isLoading } = useQuery({
    queryKey: ["/api/alerts"],
    refetchInterval: 10000,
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

  const getSeverityDot = (severity: string) => {
    switch (severity) {
      case "high":
        return "bg-destructive animate-pulse";
      case "medium":
        return "bg-warning";
      case "low":
        return "bg-success";
      case "info":
        return "bg-primary";
      default:
        return "bg-muted-foreground";
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">Recent Security Alerts</CardTitle>
          <div className="flex items-center space-x-2">
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={() => refetch()}
              disabled={isLoading}
              data-testid="button-refresh-alerts"
            >
              <RefreshCw className={`w-3 h-3 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" data-testid="button-filter-alerts">
              <Filter className="w-3 h-3 mr-1" />
              Filter
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <div className="max-h-96 overflow-y-auto">
          {!alerts || alerts.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No recent alerts found</p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div 
                key={alert.id} 
                className="p-4 border-b border-border hover:bg-muted/20 transition-colors cursor-pointer"
                data-testid={`alert-item-${alert.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    <div className={`w-2 h-2 rounded-full mt-2 ${getSeverityDot(alert.severity)}`}></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-sm font-semibold text-foreground truncate" data-testid={`text-alert-title-${alert.id}`}>
                          {alert.title}
                        </span>
                        <Badge className={`${getSeverityColor(alert.severity)} text-xs`}>
                          {alert.severity.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono mb-2 truncate" data-testid={`text-alert-description-${alert.id}`}>
                        {alert.description}
                      </p>
                      <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                        <span data-testid={`text-alert-time-${alert.id}`}>
                          {alert.createdAt ? format(new Date(alert.createdAt), 'yyyy-MM-dd HH:mm:ss') : ''}
                        </span>
                        {alert.rule && (
                          <span data-testid={`text-alert-rule-${alert.id}`}>
                            Rule: {alert.rule}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="p-1 h-auto"
                    data-testid={`button-view-alert-${alert.id}`}
                  >
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
