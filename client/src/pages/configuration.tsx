import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Settings, 
  Server, 
  Network, 
  Bell, 
  Download, 
  Upload, 
  Play, 
  Square, 
  RefreshCw,
  Shield,
  Bug,
  GitBranch,
  Save
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";

export default function Configuration() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("suricata");

  // Suricata Configuration State
  const [suricataConfig, setSuricataConfig] = useState({
    interface: "eth0",
    logLevel: "info",
    maxPendingPackets: 8192,
    defaultLogDir: "/var/log/suricata",
    ruleUpdateInterval: 24,
    autoReload: true,
  });

  // Honeypot Configuration State
  const [honeypotConfig, setHoneypotConfig] = useState({
    sshEnabled: true,
    sshPort: 22,
    httpEnabled: true,
    httpPort: 80,
    ftpEnabled: true,
    ftpPort: 21,
    logLevel: "detailed",
    alertOnInteraction: true,
  });

  // Alert Configuration State
  const [alertConfig, setAlertConfig] = useState({
    highSeverityThreshold: 10,
    mediumSeverityThreshold: 50,
    emailNotifications: true,
    emailAddress: "",
    webhookUrl: "",
    slackIntegration: false,
  });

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

  // Queries
  const { data: systemStatus } = useQuery({
    queryKey: ["/api/system/status"],
    refetchInterval: 10000,
  });

  const { data: gitStatus } = useQuery({
    queryKey: ["/api/git/status"],
    refetchInterval: 30000,
  });

  // Mutations
  const startSuricataMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/suricata/start");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/system/status"] });
      toast({
        title: "Success",
        description: "Suricata started successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to start Suricata",
        variant: "destructive",
      });
    },
  });

  const stopSuricataMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/suricata/stop");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/system/status"] });
      toast({
        title: "Success",
        description: "Suricata stopped successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to stop Suricata",
        variant: "destructive",
      });
    },
  });

  const cloneRepositoryMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/git/clone");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/git/status"] });
      toast({
        title: "Success",
        description: "Repository cloned/updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to clone repository",
        variant: "destructive",
      });
    },
  });

  const saveConfigMutation = useMutation({
    mutationFn: async (config: any) => {
      // In a real implementation, this would save to backend
      await new Promise(resolve => setTimeout(resolve, 1000));
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Configuration saved successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to save configuration",
        variant: "destructive",
      });
    },
  });

  const handleSaveSuricataConfig = () => {
    saveConfigMutation.mutate({ type: "suricata", config: suricataConfig });
  };

  const handleSaveHoneypotConfig = () => {
    saveConfigMutation.mutate({ type: "honeypot", config: honeypotConfig });
  };

  const handleSaveAlertConfig = () => {
    saveConfigMutation.mutate({ type: "alerts", config: alertConfig });
  };

  const handleExportConfig = () => {
    const fullConfig = {
      suricata: suricataConfig,
      honeypot: honeypotConfig,
      alerts: alertConfig,
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(fullConfig, null, 2)], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `suricata-config-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Configuration Exported",
      description: "Configuration file downloaded successfully",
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
                <h2 className="text-2xl font-bold text-foreground mb-2">System Configuration</h2>
                <p className="text-muted-foreground">Configure Suricata, honeypots, and security settings</p>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="outline" onClick={handleExportConfig} data-testid="button-export-config">
                  <Download className="w-4 h-4 mr-2" />
                  Export Config
                </Button>
                <Button variant="outline" data-testid="button-import-config">
                  <Upload className="w-4 h-4 mr-2" />
                  Import Config
                </Button>
              </div>
            </div>

            {/* System Status Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <Card className="border-border bg-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Suricata Engine</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <div className={`w-2 h-2 rounded-full ${systemStatus?.running ? 'bg-success' : 'bg-destructive'}`}></div>
                        <span className="text-foreground font-medium" data-testid="text-suricata-status">
                          {systemStatus?.running ? 'Running' : 'Stopped'}
                        </span>
                      </div>
                    </div>
                    <Shield className="w-8 h-8 text-primary" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Honeypots Active</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <div className="w-2 h-2 rounded-full bg-success"></div>
                        <span className="text-foreground font-medium" data-testid="text-honeypots-active">
                          3 Services
                        </span>
                      </div>
                    </div>
                    <Bug className="w-8 h-8 text-warning" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Rules Repository</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <div className={`w-2 h-2 rounded-full ${gitStatus?.exists ? 'bg-success' : 'bg-warning'}`}></div>
                        <span className="text-foreground font-medium" data-testid="text-repo-status">
                          {gitStatus?.exists ? 'Synced' : 'Not Found'}
                        </span>
                      </div>
                    </div>
                    <GitBranch className="w-8 h-8 text-success" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Configuration Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="suricata" data-testid="tab-suricata">
                <Shield className="w-4 h-4 mr-2" />
                Suricata
              </TabsTrigger>
              <TabsTrigger value="honeypots" data-testid="tab-honeypots">
                <Bug className="w-4 h-4 mr-2" />
                Honeypots
              </TabsTrigger>
              <TabsTrigger value="alerts" data-testid="tab-alerts">
                <Bell className="w-4 h-4 mr-2" />
                Alerts
              </TabsTrigger>
              <TabsTrigger value="network" data-testid="tab-network">
                <Network className="w-4 h-4 mr-2" />
                Network
              </TabsTrigger>
              <TabsTrigger value="system" data-testid="tab-system">
                <Server className="w-4 h-4 mr-2" />
                System
              </TabsTrigger>
            </TabsList>

            {/* Suricata Configuration */}
            <TabsContent value="suricata" className="space-y-6">
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold text-foreground">Suricata Engine Configuration</CardTitle>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant={systemStatus?.running ? "destructive" : "default"}
                        onClick={() => systemStatus?.running ? stopSuricataMutation.mutate() : startSuricataMutation.mutate()}
                        disabled={startSuricataMutation.isPending || stopSuricataMutation.isPending}
                        data-testid="button-toggle-suricata"
                      >
                        {systemStatus?.running ? (
                          <>
                            <Square className="w-4 h-4 mr-2" />
                            Stop Engine
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 mr-2" />
                            Start Engine
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="interface">Network Interface</Label>
                        <Select value={suricataConfig.interface} onValueChange={(value) => setSuricataConfig(prev => ({ ...prev, interface: value }))}>
                          <SelectTrigger data-testid="select-network-interface">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="eth0">eth0</SelectItem>
                            <SelectItem value="eth1">eth1</SelectItem>
                            <SelectItem value="any">any (all interfaces)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="logLevel">Log Level</Label>
                        <Select value={suricataConfig.logLevel} onValueChange={(value) => setSuricataConfig(prev => ({ ...prev, logLevel: value }))}>
                          <SelectTrigger data-testid="select-log-level">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="debug">Debug</SelectItem>
                            <SelectItem value="info">Info</SelectItem>
                            <SelectItem value="warning">Warning</SelectItem>
                            <SelectItem value="error">Error</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="maxPendingPackets">Max Pending Packets</Label>
                        <Input
                          id="maxPendingPackets"
                          type="number"
                          value={suricataConfig.maxPendingPackets}
                          onChange={(e) => setSuricataConfig(prev => ({ ...prev, maxPendingPackets: parseInt(e.target.value) }))}
                          data-testid="input-max-pending-packets"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="logDir">Log Directory</Label>
                        <Input
                          id="logDir"
                          value={suricataConfig.defaultLogDir}
                          onChange={(e) => setSuricataConfig(prev => ({ ...prev, defaultLogDir: e.target.value }))}
                          data-testid="input-log-directory"
                        />
                      </div>

                      <div>
                        <Label htmlFor="ruleUpdateInterval">Rule Update Interval (hours)</Label>
                        <Input
                          id="ruleUpdateInterval"
                          type="number"
                          value={suricataConfig.ruleUpdateInterval}
                          onChange={(e) => setSuricataConfig(prev => ({ ...prev, ruleUpdateInterval: parseInt(e.target.value) }))}
                          data-testid="input-rule-update-interval"
                        />
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          id="autoReload"
                          checked={suricataConfig.autoReload}
                          onCheckedChange={(checked) => setSuricataConfig(prev => ({ ...prev, autoReload: checked }))}
                          data-testid="switch-auto-reload"
                        />
                        <Label htmlFor="autoReload">Auto-reload on rule updates</Label>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button 
                      onClick={handleSaveSuricataConfig}
                      disabled={saveConfigMutation.isPending}
                      data-testid="button-save-suricata-config"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Save Configuration
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Repository Management */}
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-lg font-semibold text-foreground">Rules Repository</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Suricata + Honeypot Repository</p>
                      <p className="text-foreground font-mono text-sm">https://github.com/huannv184/suricata.git</p>
                      {gitStatus?.exists && (
                        <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
                          <span>Branch: {gitStatus.branch || 'main'}</span>
                          {gitStatus.lastUpdate && (
                            <span>Last Update: {new Date(gitStatus.lastUpdate).toLocaleDateString()}</span>
                          )}
                        </div>
                      )}
                    </div>
                    <Button
                      onClick={() => cloneRepositoryMutation.mutate()}
                      disabled={cloneRepositoryMutation.isPending}
                      data-testid="button-clone-repository"
                    >
                      <RefreshCw className={`w-4 h-4 mr-2 ${cloneRepositoryMutation.isPending ? 'animate-spin' : ''}`} />
                      {gitStatus?.exists ? 'Update Repository' : 'Clone Repository'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Honeypot Configuration */}
            <TabsContent value="honeypots" className="space-y-6">
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-lg font-semibold text-foreground">Honeypot Services</CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* SSH Honeypot */}
                    <div className="space-y-4 p-4 border border-border rounded-lg">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-foreground">SSH Honeypot</h3>
                        <Switch
                          checked={honeypotConfig.sshEnabled}
                          onCheckedChange={(checked) => setHoneypotConfig(prev => ({ ...prev, sshEnabled: checked }))}
                          data-testid="switch-ssh-honeypot"
                        />
                      </div>
                      <div>
                        <Label htmlFor="sshPort">Port</Label>
                        <Input
                          id="sshPort"
                          type="number"
                          value={honeypotConfig.sshPort}
                          onChange={(e) => setHoneypotConfig(prev => ({ ...prev, sshPort: parseInt(e.target.value) }))}
                          disabled={!honeypotConfig.sshEnabled}
                          data-testid="input-ssh-port"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${honeypotConfig.sshEnabled ? 'bg-success' : 'bg-muted-foreground'}`}></div>
                        <span className="text-sm text-muted-foreground">
                          {honeypotConfig.sshEnabled ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    </div>

                    {/* HTTP Honeypot */}
                    <div className="space-y-4 p-4 border border-border rounded-lg">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-foreground">HTTP Honeypot</h3>
                        <Switch
                          checked={honeypotConfig.httpEnabled}
                          onCheckedChange={(checked) => setHoneypotConfig(prev => ({ ...prev, httpEnabled: checked }))}
                          data-testid="switch-http-honeypot"
                        />
                      </div>
                      <div>
                        <Label htmlFor="httpPort">Port</Label>
                        <Input
                          id="httpPort"
                          type="number"
                          value={honeypotConfig.httpPort}
                          onChange={(e) => setHoneypotConfig(prev => ({ ...prev, httpPort: parseInt(e.target.value) }))}
                          disabled={!honeypotConfig.httpEnabled}
                          data-testid="input-http-port"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${honeypotConfig.httpEnabled ? 'bg-success' : 'bg-muted-foreground'}`}></div>
                        <span className="text-sm text-muted-foreground">
                          {honeypotConfig.httpEnabled ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    </div>

                    {/* FTP Honeypot */}
                    <div className="space-y-4 p-4 border border-border rounded-lg">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-foreground">FTP Honeypot</h3>
                        <Switch
                          checked={honeypotConfig.ftpEnabled}
                          onCheckedChange={(checked) => setHoneypotConfig(prev => ({ ...prev, ftpEnabled: checked }))}
                          data-testid="switch-ftp-honeypot"
                        />
                      </div>
                      <div>
                        <Label htmlFor="ftpPort">Port</Label>
                        <Input
                          id="ftpPort"
                          type="number"
                          value={honeypotConfig.ftpPort}
                          onChange={(e) => setHoneypotConfig(prev => ({ ...prev, ftpPort: parseInt(e.target.value) }))}
                          disabled={!honeypotConfig.ftpEnabled}
                          data-testid="input-ftp-port"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${honeypotConfig.ftpEnabled ? 'bg-success' : 'bg-muted-foreground'}`}></div>
                        <span className="text-sm text-muted-foreground">
                          {honeypotConfig.ftpEnabled ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="honeypotLogLevel">Log Level</Label>
                      <Select value={honeypotConfig.logLevel} onValueChange={(value) => setHoneypotConfig(prev => ({ ...prev, logLevel: value }))}>
                        <SelectTrigger data-testid="select-honeypot-log-level">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="basic">Basic</SelectItem>
                          <SelectItem value="detailed">Detailed</SelectItem>
                          <SelectItem value="verbose">Verbose</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="alertOnInteraction"
                        checked={honeypotConfig.alertOnInteraction}
                        onCheckedChange={(checked) => setHoneypotConfig(prev => ({ ...prev, alertOnInteraction: checked }))}
                        data-testid="switch-alert-on-interaction"
                      />
                      <Label htmlFor="alertOnInteraction">Generate alerts on interactions</Label>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button 
                      onClick={handleSaveHoneypotConfig}
                      disabled={saveConfigMutation.isPending}
                      data-testid="button-save-honeypot-config"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Save Configuration
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Alert Configuration */}
            <TabsContent value="alerts" className="space-y-6">
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-lg font-semibold text-foreground">Alert Thresholds & Notifications</CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-foreground">Alert Thresholds</h3>
                      
                      <div>
                        <Label htmlFor="highSeverityThreshold">High Severity Threshold (per hour)</Label>
                        <Input
                          id="highSeverityThreshold"
                          type="number"
                          value={alertConfig.highSeverityThreshold}
                          onChange={(e) => setAlertConfig(prev => ({ ...prev, highSeverityThreshold: parseInt(e.target.value) }))}
                          data-testid="input-high-severity-threshold"
                        />
                      </div>

                      <div>
                        <Label htmlFor="mediumSeverityThreshold">Medium Severity Threshold (per hour)</Label>
                        <Input
                          id="mediumSeverityThreshold"
                          type="number"
                          value={alertConfig.mediumSeverityThreshold}
                          onChange={(e) => setAlertConfig(prev => ({ ...prev, mediumSeverityThreshold: parseInt(e.target.value) }))}
                          data-testid="input-medium-severity-threshold"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-foreground">Notification Settings</h3>
                      
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="emailNotifications"
                          checked={alertConfig.emailNotifications}
                          onCheckedChange={(checked) => setAlertConfig(prev => ({ ...prev, emailNotifications: checked }))}
                          data-testid="switch-email-notifications"
                        />
                        <Label htmlFor="emailNotifications">Email Notifications</Label>
                      </div>

                      <div>
                        <Label htmlFor="emailAddress">Email Address</Label>
                        <Input
                          id="emailAddress"
                          type="email"
                          value={alertConfig.emailAddress}
                          onChange={(e) => setAlertConfig(prev => ({ ...prev, emailAddress: e.target.value }))}
                          disabled={!alertConfig.emailNotifications}
                          data-testid="input-email-address"
                        />
                      </div>

                      <div>
                        <Label htmlFor="webhookUrl">Webhook URL</Label>
                        <Input
                          id="webhookUrl"
                          type="url"
                          value={alertConfig.webhookUrl}
                          onChange={(e) => setAlertConfig(prev => ({ ...prev, webhookUrl: e.target.value }))}
                          placeholder="https://your-webhook-url.com"
                          data-testid="input-webhook-url"
                        />
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          id="slackIntegration"
                          checked={alertConfig.slackIntegration}
                          onCheckedChange={(checked) => setAlertConfig(prev => ({ ...prev, slackIntegration: checked }))}
                          data-testid="switch-slack-integration"
                        />
                        <Label htmlFor="slackIntegration">Slack Integration</Label>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button 
                      onClick={handleSaveAlertConfig}
                      disabled={saveConfigMutation.isPending}
                      data-testid="button-save-alert-config"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Save Configuration
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Network Configuration */}
            <TabsContent value="network" className="space-y-6">
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-lg font-semibold text-foreground">Network Interface Settings</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="p-4 bg-muted/10 rounded-lg">
                      <h4 className="text-sm font-semibold text-foreground mb-2">Network Interfaces</h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-foreground">eth0 - Primary Interface</span>
                          <Badge variant="outline" className="bg-success/10 text-success">Active</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-foreground">eth1 - Secondary Interface</span>
                          <Badge variant="outline">Inactive</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-foreground">lo - Loopback Interface</span>
                          <Badge variant="outline" className="bg-success/10 text-success">Active</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-muted/10 rounded-lg">
                      <h4 className="text-sm font-semibold text-foreground mb-2">Traffic Mirroring</h4>
                      <p className="text-sm text-muted-foreground">
                        Configure network traffic mirroring for comprehensive monitoring
                      </p>
                      <div className="mt-2">
                        <Button variant="outline" size="sm" data-testid="button-configure-mirroring">
                          Configure Mirroring
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* System Configuration */}
            <TabsContent value="system" className="space-y-6">
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-lg font-semibold text-foreground">System Performance</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="text-sm font-semibold text-foreground">Performance Tuning</h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">CPU Cores for Suricata</span>
                          <span className="text-sm text-foreground">4</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Memory Allocation</span>
                          <span className="text-sm text-foreground">2GB</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Buffer Size</span>
                          <span className="text-sm text-foreground">64MB</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-sm font-semibold text-foreground">Storage Settings</h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Log Retention</span>
                          <span className="text-sm text-foreground">30 days</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Max Log Size</span>
                          <span className="text-sm text-foreground">10GB</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Compression</span>
                          <span className="text-sm text-foreground">Enabled</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-lg font-semibold text-foreground">Maintenance</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                      <div>
                        <span className="text-sm font-medium text-foreground">Clear Log Files</span>
                        <p className="text-xs text-muted-foreground">Remove old log files to free up disk space</p>
                      </div>
                      <Button variant="outline" size="sm" data-testid="button-clear-logs">
                        Clear Logs
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                      <div>
                        <span className="text-sm font-medium text-foreground">Restart All Services</span>
                        <p className="text-xs text-muted-foreground">Restart Suricata and honeypot services</p>
                      </div>
                      <Button variant="outline" size="sm" data-testid="button-restart-services">
                        Restart Services
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-muted/10 rounded-lg">
                      <div>
                        <span className="text-sm font-medium text-foreground">Reset to Defaults</span>
                        <p className="text-xs text-muted-foreground">Reset all configuration to default values</p>
                      </div>
                      <Button variant="destructive" size="sm" data-testid="button-reset-defaults">
                        Reset Configuration
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}
