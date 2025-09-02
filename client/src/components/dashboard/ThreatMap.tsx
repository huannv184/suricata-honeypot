import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ThreatMap() {
  const { data: topAttackers } = useQuery({
    queryKey: ["/api/analytics/top-attackers"],
    refetchInterval: 30000,
  });

  const getThreatColor = (attacks: number) => {
    if (attacks > 50) return "bg-destructive";
    if (attacks > 20) return "bg-warning";
    return "bg-primary";
  };

  const getCountryFlag = (ip: string) => {
    // Simple IP to country mapping for demo
    if (ip.startsWith("192.168.1")) return "🇷🇺";
    if (ip.startsWith("203.0.113")) return "🇨🇳";
    if (ip.startsWith("198.51.100")) return "🇰🇵";
    if (ip.startsWith("192.0.2")) return "🇮🇷";
    return "🌍";
  };

  const getCountryName = (ip: string) => {
    if (ip.startsWith("192.168.1")) return "Russia";
    if (ip.startsWith("203.0.113")) return "China";
    if (ip.startsWith("198.51.100")) return "North Korea";
    if (ip.startsWith("192.0.2")) return "Iran";
    return "Unknown";
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border">
        <CardTitle className="text-lg font-semibold text-foreground">Threat Geography</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {/* World map visualization placeholder */}
        <div className="relative w-full h-64 bg-secondary/20 rounded-lg overflow-hidden mb-4">
          <img 
            src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=400" 
            alt="World map for threat visualization" 
            className="w-full h-full object-cover opacity-30"
          />
          
          {/* Threat indicators overlay */}
          <div className="absolute inset-0">
            <div className="absolute top-1/4 left-1/3 w-3 h-3 bg-destructive rounded-full animate-pulse" title="Russia - High threat"></div>
            <div className="absolute top-1/3 left-1/4 w-2 h-2 bg-warning rounded-full" title="China - Medium threat"></div>
            <div className="absolute top-1/2 left-1/6 w-2 h-2 bg-destructive rounded-full animate-pulse" title="North Korea - High threat"></div>
            <div className="absolute top-2/3 left-1/5 w-1 h-1 bg-warning rounded-full" title="Other regions - Low threat"></div>
          </div>
        </div>
        
        {/* Top Threat Origins */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-foreground mb-3">Top Threat Origins</h4>
          
          {!topAttackers || topAttackers.length === 0 ? (
            <div className="text-center text-muted-foreground py-4">
              <p className="text-sm">No threat data available</p>
            </div>
          ) : (
            topAttackers.slice(0, 4).map((attacker, index) => (
              <div 
                key={attacker.ip} 
                className="flex items-center justify-between py-2"
                data-testid={`threat-origin-${index}`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${getThreatColor(attacker.attacks)}`}></div>
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{getCountryFlag(attacker.ip)}</span>
                    <span className="text-sm text-foreground">{getCountryName(attacker.ip)}</span>
                  </div>
                </div>
                <span 
                  className="text-sm font-mono text-muted-foreground"
                  data-testid={`text-threat-attacks-${index}`}
                >
                  {attacker.attacks} attacks
                </span>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
