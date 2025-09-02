import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, LineChart, Line } from "recharts";
import { useState } from "react";

export default function TrafficChart() {
  const [timeRange, setTimeRange] = useState("24h");
  
  const { data: trafficData, isLoading } = useQuery({
    queryKey: ["/api/traffic/chart", timeRange],
    refetchInterval: 30000,
  });

  const { data: trafficStats } = useQuery({
    queryKey: ["/api/traffic/stats"],
    refetchInterval: 10000,
  });

  // Mock data for demonstration if no real data
  const mockData = [
    { time: "00:00", inbound: 2100, outbound: 1800, blocked: 300 },
    { time: "04:00", inbound: 1900, outbound: 1600, blocked: 250 },
    { time: "08:00", inbound: 2800, outbound: 2200, blocked: 450 },
    { time: "12:00", inbound: 3200, outbound: 2800, blocked: 600 },
    { time: "16:00", inbound: 2900, outbound: 2400, blocked: 380 },
    { time: "20:00", inbound: 2600, outbound: 2100, blocked: 420 },
  ];

  const chartData = trafficData || mockData;

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">Network Traffic Analysis</CardTitle>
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
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <div className="w-full h-64 bg-secondary/10 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
              <p className="text-sm text-muted-foreground">Loading traffic data...</p>
            </div>
          </div>
        ) : (
          <>
            <div className="w-full h-64 mb-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="time" 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="inbound" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="outbound" 
                    stroke="hsl(var(--secondary-foreground))" 
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="blocked" 
                    stroke="hsl(var(--destructive))" 
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Inbound</p>
                <p className="text-lg font-bold text-primary" data-testid="text-traffic-inbound">
                  {trafficStats?.inbound || "2.3 GB/s"}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Outbound</p>
                <p className="text-lg font-bold text-secondary-foreground" data-testid="text-traffic-outbound">
                  {trafficStats?.outbound || "1.8 GB/s"}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Blocked</p>
                <p className="text-lg font-bold text-destructive" data-testid="text-traffic-blocked">
                  {trafficStats?.blocked || "0.5 GB/s"}
                </p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
