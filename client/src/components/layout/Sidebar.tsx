import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  AlertTriangle, 
  FileText, 
  Network, 
  Bug, 
  Settings, 
  BarChart3, 
  Sliders 
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

const navigationItems = [
  { 
    href: "/", 
    label: "Dashboard", 
    icon: LayoutDashboard,
    section: "monitoring"
  },
  { 
    href: "/alerts", 
    label: "Alerts", 
    icon: AlertTriangle,
    section: "monitoring"
  },
  { 
    href: "/logs", 
    label: "Logs", 
    icon: FileText,
    section: "monitoring"
  },
  { 
    href: "/network-traffic", 
    label: "Network Traffic", 
    icon: Network,
    section: "monitoring"
  },
  { 
    href: "/honeypot", 
    label: "Honeypot Activity", 
    icon: Bug,
    section: "monitoring"
  },
  { 
    href: "/rules", 
    label: "Rules", 
    icon: Settings,
    section: "management"
  },
  { 
    href: "/reports", 
    label: "Reports", 
    icon: BarChart3,
    section: "management"
  },
  { 
    href: "/configuration", 
    label: "Configuration", 
    icon: Sliders,
    section: "management"
  },
];

export default function Sidebar() {
  const [location] = useLocation();
  
  const { data: alertStats } = useQuery({
    queryKey: ["/api/alerts/stats"],
    refetchInterval: 5000,
  });

  const { data: systemMetrics } = useQuery({
    queryKey: ["/api/system/metrics"],
    refetchInterval: 10000,
  });

  const monitoringItems = navigationItems.filter(item => item.section === "monitoring");
  const managementItems = navigationItems.filter(item => item.section === "management");

  return (
    <aside className="w-64 bg-card border-r border-border p-4 overflow-y-auto">
      <nav className="space-y-2">
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
          Monitoring
        </div>
        
        {monitoringItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          
          return (
            <Link key={item.href} href={item.href}>
              <a 
                className={cn(
                  "flex items-center space-x-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                  isActive 
                    ? "bg-primary/10 text-primary border border-primary/20" 
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
                data-testid={`link-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.href === "/alerts" && alertStats && (
                  <span className="ml-auto bg-destructive text-destructive-foreground text-xs px-2 py-0.5 rounded-full">
                    {alertStats.high}
                  </span>
                )}
              </a>
            </Link>
          );
        })}
        
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 mt-6">
          Management
        </div>
        
        {managementItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          
          return (
            <Link key={item.href} href={item.href}>
              <a 
                className={cn(
                  "flex items-center space-x-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                  isActive 
                    ? "bg-primary/10 text-primary border border-primary/20" 
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
                data-testid={`link-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </a>
            </Link>
          );
        })}
      </nav>
      
      {/* System Status */}
      <div className="mt-8 p-4 bg-muted/30 rounded-lg">
        <h3 className="text-sm font-semibold text-foreground mb-3">System Status</h3>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">CPU Usage</span>
            <span className="text-xs font-mono text-warning" data-testid="text-cpu-usage">
              {systemMetrics?.cpuUsage || 0}%
            </span>
          </div>
          <div className="w-full bg-secondary rounded-full h-1.5">
            <div 
              className="bg-warning h-1.5 rounded-full transition-all duration-500" 
              style={{ width: `${systemMetrics?.cpuUsage || 0}%` }}
            ></div>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Memory</span>
            <span className="text-xs font-mono text-primary" data-testid="text-memory-usage">
              {systemMetrics?.memoryUsage || 0}%
            </span>
          </div>
          <div className="w-full bg-secondary rounded-full h-1.5">
            <div 
              className="bg-primary h-1.5 rounded-full transition-all duration-500" 
              style={{ width: `${systemMetrics?.memoryUsage || 0}%` }}
            ></div>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Network I/O</span>
            <span className="text-xs font-mono text-success" data-testid="text-network-io">
              {systemMetrics?.networkIo || 0}%
            </span>
          </div>
          <div className="w-full bg-secondary rounded-full h-1.5">
            <div 
              className="bg-success h-1.5 rounded-full transition-all duration-500" 
              style={{ width: `${systemMetrics?.networkIo || 0}%` }}
            ></div>
          </div>
        </div>
      </div>
    </aside>
  );
}
