import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Shield, Bell, User } from "lucide-react";

export default function Header() {
  const { user } = useAuth();
  
  const { data: alertStats } = useQuery({
    queryKey: ["/api/alerts/stats"],
    refetchInterval: 5000,
  });

  const { data: systemStatus } = useQuery({
    queryKey: ["/api/system/status"],
    refetchInterval: 10000,
  });

  return (
    <header className="bg-card border-b border-border px-6 py-4 sticky top-0 z-50">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Suricata Security Hub</h1>
              <p className="text-xs text-muted-foreground">Real-time Network Security Monitoring</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* System Status */}
          <div className="flex items-center space-x-2 bg-muted px-3 py-2 rounded-lg">
            <div className={`w-2 h-2 rounded-full ${systemStatus?.running ? 'bg-success animate-pulse' : 'bg-destructive'}`}></div>
            <span className="text-sm font-medium" data-testid="text-system-status">
              {systemStatus?.running ? 'System Online' : 'System Offline'}
            </span>
          </div>
          
          {/* Alert Summary */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1 bg-destructive/10 px-2 py-1 rounded">
              <span className="text-destructive text-sm font-semibold" data-testid="text-alerts-high">
                {alertStats?.high || 0}
              </span>
            </div>
            <div className="flex items-center space-x-1 bg-warning/10 px-2 py-1 rounded">
              <span className="text-warning text-sm font-semibold" data-testid="text-alerts-medium">
                {alertStats?.medium || 0}
              </span>
            </div>
            <div className="flex items-center space-x-1 bg-success/10 px-2 py-1 rounded">
              <span className="text-success text-sm font-semibold" data-testid="text-alerts-low">
                {alertStats?.low || 0}
              </span>
            </div>
          </div>
          
          {/* User Menu */}
          <div className="flex items-center space-x-3">
            <Button 
              variant="ghost" 
              size="sm"
              className="w-8 h-8 p-0 bg-primary/10 hover:bg-primary/20"
              data-testid="button-notifications"
            >
              <Bell className="w-4 h-4 text-primary" />
            </Button>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
                {user?.profileImageUrl ? (
                  <img 
                    src={user.profileImageUrl} 
                    alt="Profile"
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-secondary-foreground" />
                )}
              </div>
              <span className="text-sm font-medium" data-testid="text-username">
                {user?.firstName || user?.email || "Admin User"}
              </span>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => window.location.href = "/api/logout"}
                data-testid="button-logout"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
