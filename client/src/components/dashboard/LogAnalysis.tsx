import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pause, Download, ArrowDown } from "lucide-react";
import { format } from "date-fns";

export default function LogAnalysis() {
  const [filter, setFilter] = useState("all");
  const [isPaused, setIsPaused] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);

  const { data: logEntries, isLoading } = useQuery({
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

  return (
    <Card className="border-border bg-card mb-8">
      <CardHeader className="border-b border-border">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">Live Log Analysis</CardTitle>
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-2">
              <label className="text-xs text-muted-foreground">Filter:</label>
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="w-32" data-testid="select-log-filter">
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
            <Button 
              variant="secondary" 
              size="sm"
              onClick={() => setIsPaused(!isPaused)}
              data-testid="button-pause-logs"
            >
              <Pause className="w-3 h-3 mr-1" />
              {isPaused ? "Resume" : "Pause"}
            </Button>
            <Button 
              variant="default" 
              size="sm" 
              className="bg-primary text-primary-foreground hover:bg-primary/80"
              data-testid="button-export-logs"
            >
              <Download className="w-3 h-3 mr-1" />
              Export
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-6">
        <div className="bg-secondary/20 rounded-lg p-4 max-h-80 overflow-y-auto font-mono text-xs">
          {isLoading ? (
            <div className="text-center text-muted-foreground py-8">
              <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
              <p>Loading log entries...</p>
            </div>
          ) : !logEntries || logEntries.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <p>No log entries found</p>
            </div>
          ) : (
            logEntries.map((entry, index) => (
              <div 
                key={`${entry.timestamp}-${index}`} 
                className="flex items-start space-x-3 py-1 hover:bg-muted/10 rounded transition-colors"
                data-testid={`log-entry-${index}`}
              >
                <span className="text-muted-foreground shrink-0" data-testid={`text-log-timestamp-${index}`}>
                  {entry.timestamp || format(new Date(), 'HH:mm:ss.SSS')}
                </span>
                <span className={`shrink-0 ${getLevelColor(entry.level || 'INFO')}`} data-testid={`text-log-level-${index}`}>
                  [{entry.level || 'INFO'}]
                </span>
                <span className="text-primary shrink-0" data-testid={`text-log-source-${index}`}>
                  {entry.sourceIp || 'unknown'}
                </span>
                <span className="text-muted-foreground shrink-0">→</span>
                <span className="text-warning shrink-0" data-testid={`text-log-destination-${index}`}>
                  {entry.destinationIp || 'unknown'}:{entry.destinationPort || 'unknown'}
                </span>
                <span className="text-foreground flex-1 min-w-0 truncate" data-testid={`text-log-message-${index}`}>
                  {entry.message || 'No message'}
                </span>
              </div>
            ))
          )}
        </div>
        
        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>Showing last {logEntries?.length || 0} events | Auto-refresh: {isPaused ? "OFF" : "ON"}</span>
          <div className="flex items-center space-x-2">
            <span>Rate: <span className="text-primary font-semibold" data-testid="text-log-rate">{logStats?.rate || 0} events/sec</span></span>
            <Button 
              variant="ghost" 
              size="sm" 
              className="p-1 h-auto"
              onClick={() => setAutoScroll(!autoScroll)}
              data-testid="button-toggle-autoscroll"
            >
              <ArrowDown className={`w-3 h-3 ${autoScroll ? 'text-primary' : 'text-muted-foreground'}`} />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
