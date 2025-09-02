import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PerformanceMetrics() {
  const { data: systemMetrics } = useQuery({
    queryKey: ["/api/system/metrics"],
    refetchInterval: 10000,
  });

  const { data: topTargets } = useQuery({
    queryKey: ["/api/analytics/top-targets"],
    refetchInterval: 30000,
  });

  const { data: topAttackers } = useQuery({
    queryKey: ["/api/analytics/top-attackers"],
    refetchInterval: 30000,
  });

  const getAttackCountColor = (attacks: number) => {
    if (attacks > 50) return "text-destructive";
    if (attacks > 20) return "text-warning";
    return "text-success";
  };

  const getCountryFlag = (ip: string) => {
    if (ip.startsWith("192.168.1") || ip.includes("192.168.1")) return "🇷🇺";
    if (ip.startsWith("203.0.113") || ip.includes("203.0.113")) return "🇨🇳";
    if (ip.startsWith("198.51.100") || ip.includes("198.51.100")) return "🇰🇵";
    if (ip.startsWith("192.0.2") || ip.includes("192.0.2")) return "🇮🇷";
    return "🌍";
  };

  const getCountryName = (ip: string) => {
    if (ip.startsWith("192.168.1") || ip.includes("192.168.1")) return "Russia";
    if (ip.startsWith("203.0.113") || ip.includes("203.0.113")) return "China";
    if (ip.startsWith("198.51.100") || ip.includes("198.51.100")) return "North Korea";
    if (ip.startsWith("192.0.2") || ip.includes("192.0.2")) return "Iran";
    return "Unknown";
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Processing Metrics */}
      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border">
          <CardTitle className="text-lg font-semibold text-foreground">Processing Metrics</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Packet Processing Rate</span>
            <span className="text-sm font-mono text-primary" data-testid="text-packet-rate">
              {systemMetrics?.packetProcessingRate ? `${(systemMetrics.packetProcessingRate / 1000000).toFixed(1)}M pps` : "0 pps"}
            </span>
          </div>
          <div className="w-full bg-secondary rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-500" 
              style={{ width: `${Math.min((systemMetrics?.packetProcessingRate || 0) / 20000, 100)}%` }}
            ></div>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Rule Processing Load</span>
            <span className="text-sm font-mono text-warning" data-testid="text-rule-load">
              {systemMetrics?.ruleProcessingLoad || 0}%
            </span>
          </div>
          <div className="w-full bg-secondary rounded-full h-2">
            <div 
              className="bg-warning h-2 rounded-full transition-all duration-500" 
              style={{ width: `${systemMetrics?.ruleProcessingLoad || 0}%` }}
            ></div>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Detection Accuracy</span>
            <span className="text-sm font-mono text-success" data-testid="text-detection-accuracy">
              {systemMetrics?.detectionAccuracy || 0}%
            </span>
          </div>
          <div className="w-full bg-secondary rounded-full h-2">
            <div 
              className="bg-success h-2 rounded-full transition-all duration-500" 
              style={{ width: `${systemMetrics?.detectionAccuracy || 0}%` }}
            ></div>
          </div>
        </CardContent>
      </Card>

      {/* Top Targets */}
      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border">
          <CardTitle className="text-lg font-semibold text-foreground">Top Targets</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-3">
            {!topTargets || topTargets.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p className="text-sm">No target data available</p>
              </div>
            ) : (
              topTargets.slice(0, 4).map((target, index) => (
                <div 
                  key={target.ip} 
                  className="flex items-center justify-between p-2 bg-muted/10 rounded"
                  data-testid={`top-target-${index}`}
                >
                  <div>
                    <span className="text-sm font-medium text-foreground" data-testid={`text-target-name-${index}`}>
                      {target.ip.includes("10.0.1.50") ? "web-server-01" : 
                       target.ip.includes("10.0.1.60") ? "db-server-02" :
                       target.ip.includes("10.0.2.10") ? "honeypot-ssh-01" :
                       target.ip.includes("10.0.1.70") ? "mail-server-01" : "unknown-server"}
                    </span>
                    <p className="text-xs text-muted-foreground font-mono" data-testid={`text-target-ip-${index}`}>
                      {target.ip}
                    </p>
                  </div>
                  <span className={`text-sm font-mono ${getAttackCountColor(target.attacks)}`} data-testid={`text-target-attacks-${index}`}>
                    {target.attacks}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Top Attackers */}
      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border">
          <CardTitle className="text-lg font-semibold text-foreground">Top Attackers</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-3">
            {!topAttackers || topAttackers.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p className="text-sm">No attacker data available</p>
              </div>
            ) : (
              topAttackers.slice(0, 4).map((attacker, index) => (
                <div 
                  key={attacker.ip} 
                  className="flex items-center justify-between p-2 bg-muted/10 rounded"
                  data-testid={`top-attacker-${index}`}
                >
                  <div>
                    <span className="text-sm font-mono text-foreground" data-testid={`text-attacker-ip-${index}`}>
                      {attacker.ip}
                    </span>
                    <p className="text-xs text-muted-foreground" data-testid={`text-attacker-country-${index}`}>
                      {getCountryFlag(attacker.ip)} {getCountryName(attacker.ip)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`text-sm font-mono ${getAttackCountColor(attacker.attacks)}`} data-testid={`text-attacker-count-${index}`}>
                      {attacker.attacks}
                    </span>
                    <p className="text-xs text-muted-foreground">attacks</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
