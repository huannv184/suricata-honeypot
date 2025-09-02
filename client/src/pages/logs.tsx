import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Download, Pause, Play, ArrowDown } from "lucide-react";

export default function Logs() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const [isPaused, setIsPaused] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);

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

  const { data: logEntries, isLoading: logsLoading } = useQuery({
    queryKey: ["/api/logs", filter],
    refetchInterval: isPaused ? false : 5000,
  });

  const { data: logStats } = useQuery({
    queryKey: ["/api/logs/stats"],
    refetchInterval: 5000,
  });

  const getLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case "alert":
        return "text-destructive";
      case "drop":
        return "text-warning";
      case "info":
        return "text-primary";
      case "pass":
        return "text-success";
      default:
        return "text-muted-foreground";
    }
  };

  const filteredLogs = logEntries?.filter((entry) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      entry.message?.toLowerCase().includes(searchLower) ||
      entry.sourceIp?.toLowerCase().includes(searchLower) ||
      entry.destinationIp?.toLowerCase().includes(searchLower)
    );
  });

  const handleExport = () => {
    if (!filteredLogs || filteredLogs.length === 0) {
      toast({
        title: "No Data",
        description: "No log entries to export",
        variant: "destructive",
      });
      return;
    }

    const csvContent = [
      "Timestamp,Level,Source IP,Destination IP,Port,Message",
      ...filteredLogs.map(entry => 
        `${entry.timestamp},${entry.level},${entry.sourceIp},${entry.destinationIp},${entry.destinationPort},"${entry.message}"`
      )
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `security-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Complete",
      description: "Log entries exported successfully",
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
                <h2 className="text-2xl font-bold text-foreground mb-2">Log Analysis</h2>
                <p className="text-muted-foreground">Real-time security event monitoring</p>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="Search logs..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-80"
                    data-testid="input-search-logs"
                  />
                </div>
                <Select value={filter} onValueChange={setFilter}>
                  <SelectTrigger className="w-40" data-testid="select-log-filter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Events</SelectItem>
                    <SelectItem value="alert">Alerts Only</SelectItem>
                    <SelectItem value="drop">Dropped</SelectItem>
                    <SelectItem value="pass">Allowed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setIsPaused(!isPaused)}
                  data-testid="button-pause-logs"
                >
                  {isPaused ? <Play className="w-4 h-4 mr-1" /> : <Pause className="w-4 h-4 mr-1" />}
                  {isPaused ? "Resume" : "Pause"}
                </Button>
                <Button onClick={handleExport} data-testid="button-export-logs">
                  <Download className="w-4 h-4 mr-1" />
                  Export
                </Button>
              </div>
            </div>
          </div>

          {/* Log Viewer */}
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-foreground">
                  Live Log Stream ({filteredLogs?.length || 0} entries)
                </CardTitle>
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <span>Rate: <span className="text-primary font-semibold" data-testid="text-log-rate">
                    {logStats?.rate || 0} events/sec
                  </span></span>
                  <div className="flex items-center space-x-2">
                    <span>Auto-refresh: {isPaused ? "OFF" : "ON"}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setAutoScroll(!autoScroll)}
                      data-testid="button-toggle-autoscroll"
                    >
                      <ArrowDown className={`w-4 h-4 ${autoScroll ? 'text-primary' : 'text-muted-foreground'}`} />
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="bg-secondary/10 max-h-[600px] overflow-y-auto font-mono text-sm">
                {logsLoading ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading log entries...</p>
                  </div>
                ) : !filteredLogs || filteredLogs.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <p className="text-lg font-medium">No log entries found</p>
                    <p className="text-sm">Try adjusting your filters or search terms</p>
                  </div>
                ) : (
                  <div className="p-4">
                    {filteredLogs.map((entry, index) => (
                      <div
                        key={`${entry.timestamp}-${index}`}
                        className="flex items-start space-x-3 py-1 hover:bg-muted/10 rounded transition-colors"
                        data-testid={`log-entry-${index}`}
                      >
                        <span className="text-muted-foreground shrink-0 w-20" data-testid={`text-log-timestamp-${index}`}>
                          {entry.timestamp || new Date().toLocaleTimeString()}
                        </span>
                        <span className={`shrink-0 w-16 ${getLevelColor(entry.level || 'INFO')}`} data-testid={`text-log-level-${index}`}>
                          [{entry.level || 'INFO'}]
                        </span>
                        <span className="text-primary shrink-0 w-32" data-testid={`text-log-source-${index}`}>
                          {entry.sourceIp || 'unknown'}
                        </span>
                        <span className="text-muted-foreground shrink-0">→</span>
                        <span className="text-warning shrink-0 w-40" data-testid={`text-log-destination-${index}`}>
                          {entry.destinationIp || 'unknown'}:{entry.destinationPort || '?'}
                        </span>
                        <span className="text-foreground flex-1 min-w-0" data-testid={`text-log-message-${index}`}>
                          {entry.message || 'No message available'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
