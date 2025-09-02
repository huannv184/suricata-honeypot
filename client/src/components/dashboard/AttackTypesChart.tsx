import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from "recharts";

export default function AttackTypesChart() {
  const { data: attackTypes, isLoading } = useQuery({
    queryKey: ["/api/analytics/attack-types"],
    refetchInterval: 60000,
  });

  // Mock data for demonstration
  const mockData = [
    { name: "SQL Injection", value: 34, color: "hsl(var(--destructive))" },
    { name: "Port Scan", value: 28, color: "hsl(var(--warning))" },
    { name: "Brute Force", value: 19, color: "hsl(var(--primary))" },
    { name: "DDoS", value: 12, color: "hsl(var(--success))" },
    { name: "Other", value: 7, color: "hsl(var(--muted-foreground))" },
  ];

  const chartData = attackTypes || mockData;

  const getIndicatorColor = (name: string) => {
    switch (name) {
      case "SQL Injection":
        return "bg-destructive";
      case "Port Scan":
        return "bg-warning";
      case "Brute Force":
        return "bg-primary";
      case "DDoS":
        return "bg-success";
      default:
        return "bg-muted-foreground";
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border">
        <CardTitle className="text-lg font-semibold text-foreground">Attack Types Distribution</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <div className="w-full h-64 bg-secondary/10 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
              <p className="text-sm text-muted-foreground">Loading attack data...</p>
            </div>
          </div>
        ) : (
          <>
            <div className="w-full h-64 mb-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            <div className="space-y-3">
              {chartData.map((type, index) => (
                <div 
                  key={type.name} 
                  className="flex items-center justify-between"
                  data-testid={`attack-type-${index}`}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${getIndicatorColor(type.name)}`}></div>
                    <span className="text-sm text-foreground" data-testid={`text-attack-name-${index}`}>
                      {type.name}
                    </span>
                  </div>
                  <span className="text-sm font-mono text-muted-foreground" data-testid={`text-attack-percentage-${index}`}>
                    {type.value}%
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
