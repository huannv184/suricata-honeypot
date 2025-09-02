import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function HoneypotActivity() {
  const { data: honeypotStats } = useQuery({
    queryKey: ["/api/honeypot/stats"],
    refetchInterval: 15000,
  });

  const { data: recentInteractions } = useQuery({
    queryKey: ["/api/honeypot/interactions"],
    refetchInterval: 10000,
  });

  const getServiceColor = (service: string) => {
    switch (service.toLowerCase()) {
      case "ssh":
        return "bg-primary";
      case "http":
        return "bg-warning";
      case "ftp":
        return "bg-success";
      default:
        return "bg-muted-foreground";
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">Honeypot Activity</CardTitle>
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="text-warning border-warning/20">
              Live Feed
            </Badge>
            <Button variant="ghost" size="sm" className="p-2" data-testid="button-configure-honeypot">
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="text-center p-3 bg-muted/20 rounded-lg">
            <p className="text-xs text-muted-foreground">SSH Interactions</p>
            <p className="text-xl font-bold text-primary" data-testid="text-honeypot-ssh">
              {honeypotStats?.ssh || 0}
            </p>
          </div>
          <div className="text-center p-3 bg-muted/20 rounded-lg">
            <p className="text-xs text-muted-foreground">HTTP Probes</p>
            <p className="text-xl font-bold text-warning" data-testid="text-honeypot-http">
              {honeypotStats?.http || 0}
            </p>
          </div>
          <div className="text-center p-3 bg-muted/20 rounded-lg">
            <p className="text-xs text-muted-foreground">FTP Attempts</p>
            <p className="text-xl font-bold text-success" data-testid="text-honeypot-ftp">
              {honeypotStats?.ftp || 0}
            </p>
          </div>
        </div>
        
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-foreground">Recent Interactions</h4>
          
          {!recentInteractions || recentInteractions.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <p className="text-sm">No recent honeypot interactions</p>
            </div>
          ) : (
            recentInteractions.slice(0, 3).map((interaction) => (
              <div 
                key={interaction.id} 
                className="flex items-center space-x-3 p-3 bg-muted/10 rounded-lg"
                data-testid={`honeypot-interaction-${interaction.id}`}
              >
                <div className={`w-2 h-2 rounded-full ${getServiceColor(interaction.service)}`}></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-sm font-medium text-foreground" data-testid={`text-interaction-service-${interaction.id}`}>
                      {interaction.service}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono" data-testid={`text-interaction-ip-${interaction.id}`}>
                      {interaction.sourceIp}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate" data-testid={`text-interaction-details-${interaction.id}`}>
                    {interaction.details}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground shrink-0" data-testid={`text-interaction-time-${interaction.id}`}>
                  {interaction.createdAt ? formatDistanceToNow(new Date(interaction.createdAt), { addSuffix: true }) : ''}
                </span>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
