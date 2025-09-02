import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bug, Server, Globe, Activity, Settings } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Honeypot() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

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

  const { data: honeypotStats } = useQuery({
    queryKey: ["/api/honeypot/stats"],
    refetchInterval: 15000,
  });

  const { data: interactions } = useQuery({
    queryKey: ["/api/honeypot/interactions"],
    refetchInterval: 10000,
  });

  const getServiceIcon = (service: string) => {
    switch (service.toLowerCase()) {
      case "ssh":
        return <Server className="w-4 h-4" />;
      case "http":
        return <Globe className="w-4 h-4" />;
      case "ftp":
        return <Activity className="w-4 h-4" />;
      default:
        return <Bug className="w-4 h-4" />;
    }
  };

  const getServiceColor = (service: string) => {
    switch (service.toLowerCase()) {
      case "ssh":
        return "border-primary/20 bg-primary/5";
      case "http":
        return "border-warning/20 bg-warning/5";
      case "ftp":
        return "border-success/20 bg-success/5";
      default:
        return "border-muted/20 bg-muted/5";
    }
  };

  const getCountryFlag = (ip: string) => {
    if (ip.startsWith("198.51.100")) return "🇰🇵";
    if (ip.startsWith("203.0.113")) return "🇨🇳";
    if (ip.startsWith("192.0.2")) return "🇮🇷";
    if (ip.startsWith("198.51.100")) return "🇷🇺";
    return "🌍";
  };

  const getCountryName = (ip: string) => {
    if (ip.startsWith("198.51.100")) return "North Korea";
    if (ip.startsWith("203.0.113")) return "China";
    if (ip.startsWith("192.0.2")) return "Iran";
    if (ip.startsWith("198.51.100")) return "Russia";
    return "Unknown";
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
                <h2 className="text-2xl font-bold text-foreground mb-2">Honeypot Activity</h2>
                <p className="text-muted-foreground">Monitor attacker behavior and techniques</p>
              </div>
              <Button variant="outline" data-testid="button-configure-honeypots">
                <Settings className="w-4 h-4 mr-2" />
                Configure Honeypots
              </Button>
            </div>

            {/* Honeypot Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">SSH Honeypot</p>
                      <p className="text-3xl font-bold text-primary" data-testid="text-ssh-interactions">
                        {honeypotStats?.ssh || 0}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">interactions today</p>
                    </div>
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Server className="w-6 h-6 text-primary" />
                    </div>
                  </div>
                  <Badge variant="outline" className="mt-3 text-primary border-primary/20">
                    Active
                  </Badge>
                </CardContent>
              </Card>
              
              <Card className="border-warning/20 bg-warning/5">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">HTTP Honeypot</p>
                      <p className="text-3xl font-bold text-warning" data-testid="text-http-interactions">
                        {honeypotStats?.http || 0}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">probes today</p>
                    </div>
                    <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center">
                      <Globe className="w-6 h-6 text-warning" />
                    </div>
                  </div>
                  <Badge variant="outline" className="mt-3 text-warning border-warning/20">
                    Active
                  </Badge>
                </CardContent>
              </Card>
              
              <Card className="border-success/20 bg-success/5">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">FTP Honeypot</p>
                      <p className="text-3xl font-bold text-success" data-testid="text-ftp-interactions">
                        {honeypotStats?.ftp || 0}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">attempts today</p>
                    </div>
                    <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                      <Activity className="w-6 h-6 text-success" />
                    </div>
                  </div>
                  <Badge variant="outline" className="mt-3 text-success border-success/20">
                    Active
                  </Badge>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Recent Interactions */}
          <Card className="border-border bg-card mb-8">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-foreground">Recent Interactions</CardTitle>
                <Badge variant="outline" className="text-warning border-warning/20">
                  Live Feed
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!interactions || interactions.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Bug className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No recent interactions</p>
                  <p className="text-sm">Honeypots are active and waiting for attackers</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {interactions.map((interaction) => (
                    <div
                      key={interaction.id}
                      className="p-6 hover:bg-muted/20 transition-colors"
                      data-testid={`interaction-row-${interaction.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className={`p-3 rounded-lg ${getServiceColor(interaction.service)}`}>
                            {getServiceIcon(interaction.service)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-2">
                              <h3 className="text-lg font-semibold text-foreground" data-testid={`text-interaction-service-${interaction.id}`}>
                                {interaction.service.toUpperCase()} Interaction
                              </h3>
                              <Badge variant="outline">
                                Port {interaction.destinationPort}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mb-3" data-testid={`text-interaction-details-${interaction.id}`}>
                              {interaction.details}
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Source IP:</span>
                                <div className="flex items-center space-x-2">
                                  <span className="font-mono text-foreground" data-testid={`text-interaction-ip-${interaction.id}`}>
                                    {interaction.sourceIp}
                                  </span>
                                  <span className="text-lg">
                                    {getCountryFlag(interaction.sourceIp)}
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  {getCountryName(interaction.sourceIp)}
                                </p>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Protocol:</span>
                                <p className="font-mono text-foreground">{interaction.protocol || 'TCP'}</p>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Time:</span>
                                <p className="text-foreground" data-testid={`text-interaction-time-${interaction.id}`}>
                                  {interaction.createdAt ? formatDistanceToNow(new Date(interaction.createdAt), { addSuffix: true }) : ''}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          <Button variant="outline" size="sm" data-testid={`button-view-details-${interaction.id}`}>
                            View Details
                          </Button>
                          <Button variant="outline" size="sm" data-testid={`button-block-ip-${interaction.id}`}>
                            Block IP
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Honeypot Configuration */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg font-semibold text-foreground">Honeypot Status</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-success rounded-full animate-pulse"></div>
                      <div>
                        <span className="text-sm font-medium text-foreground">SSH Honeypot</span>
                        <p className="text-xs text-muted-foreground">Port 22</p>
                      </div>
                    </div>
                    <Badge className="bg-success/10 text-success">Running</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-success rounded-full animate-pulse"></div>
                      <div>
                        <span className="text-sm font-medium text-foreground">HTTP Honeypot</span>
                        <p className="text-xs text-muted-foreground">Port 80, 443</p>
                      </div>
                    </div>
                    <Badge className="bg-success/10 text-success">Running</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 bg-success rounded-full animate-pulse"></div>
                      <div>
                        <span className="text-sm font-medium text-foreground">FTP Honeypot</span>
                        <p className="text-xs text-muted-foreground">Port 21</p>
                      </div>
                    </div>
                    <Badge className="bg-success/10 text-success">Running</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-lg font-semibold text-foreground">Attack Patterns</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div>
                      <span className="text-sm font-medium text-foreground">Brute Force Attempts</span>
                      <p className="text-xs text-muted-foreground">SSH login attempts</p>
                    </div>
                    <span className="text-lg font-bold text-destructive">78%</span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div>
                      <span className="text-sm font-medium text-foreground">Web Vulnerability Scans</span>
                      <p className="text-xs text-muted-foreground">Path traversal, SQL injection</p>
                    </div>
                    <span className="text-lg font-bold text-warning">15%</span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                    <div>
                      <span className="text-sm font-medium text-foreground">Service Discovery</span>
                      <p className="text-xs text-muted-foreground">Port scanning, banner grabbing</p>
                    </div>
                    <span className="text-lg font-bold text-primary">7%</span>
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
