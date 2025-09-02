import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Search, Plus, RefreshCw, Edit, Trash2, Code, ToggleLeft, ToggleRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";

export default function Rules() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newRule, setNewRule] = useState({
    name: "",
    signature: "",
    category: "",
    isEnabled: true,
    isCustom: true,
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

  const { data: rules, isLoading: rulesLoading, refetch } = useQuery({
    queryKey: ["/api/rules"],
    refetchInterval: 30000,
  });

  const { data: ruleStats } = useQuery({
    queryKey: ["/api/rules/stats"],
    refetchInterval: 60000,
  });

  const createRuleMutation = useMutation({
    mutationFn: async (ruleData: any) => {
      await apiRequest("POST", "/api/rules", ruleData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rules/stats"] });
      setIsCreateDialogOpen(false);
      setNewRule({
        name: "",
        signature: "",
        category: "",
        isEnabled: true,
        isCustom: true,
      });
      toast({
        title: "Success",
        description: "Rule created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create rule",
        variant: "destructive",
      });
    },
  });

  const toggleRuleMutation = useMutation({
    mutationFn: async ({ id, isEnabled }: { id: string; isEnabled: boolean }) => {
      await apiRequest("PATCH", `/api/rules/${id}`, { isEnabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rules/stats"] });
      toast({
        title: "Success",
        description: "Rule status updated",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update rule",
        variant: "destructive",
      });
    },
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/rules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rules/stats"] });
      toast({
        title: "Success",
        description: "Rule deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete rule",
        variant: "destructive",
      });
    },
  });

  const updateRulesMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/rules/update");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
      toast({
        title: "Success",
        description: "Rules updated from threat feeds",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update rules",
        variant: "destructive",
      });
    },
  });

  const filteredRules = rules?.filter((rule) => {
    const matchesSearch = !searchTerm || 
      rule.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rule.signature.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rule.category?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "enabled" && rule.isEnabled) ||
      (statusFilter === "disabled" && !rule.isEnabled);
    
    const matchesType = typeFilter === "all" ||
      (typeFilter === "custom" && rule.isCustom) ||
      (typeFilter === "default" && !rule.isCustom);
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const handleCreateRule = () => {
    if (!newRule.name || !newRule.signature) {
      toast({
        title: "Validation Error",
        description: "Name and signature are required",
        variant: "destructive",
      });
      return;
    }

    createRuleMutation.mutate({
      ...newRule,
      sid: Date.now(), // Generate a simple SID for demo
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
                <h2 className="text-2xl font-bold text-foreground mb-2">Rule Management</h2>
                <p className="text-muted-foreground">Configure and manage Suricata detection rules</p>
              </div>
              <div className="flex items-center space-x-2">
                <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-primary text-primary-foreground hover:bg-primary/80" data-testid="button-add-rule">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Rule
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Create New Rule</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-foreground">Rule Name</label>
                        <Input
                          placeholder="Enter rule name"
                          value={newRule.name}
                          onChange={(e) => setNewRule(prev => ({ ...prev, name: e.target.value }))}
                          data-testid="input-rule-name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground">Category</label>
                        <Input
                          placeholder="e.g., trojan, scan, custom"
                          value={newRule.category}
                          onChange={(e) => setNewRule(prev => ({ ...prev, category: e.target.value }))}
                          data-testid="input-rule-category"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-foreground">Rule Signature</label>
                        <Textarea
                          placeholder="alert tcp any any -> any any (msg:&quot;Your rule description&quot;; sid:123456;)"
                          value={newRule.signature}
                          onChange={(e) => setNewRule(prev => ({ ...prev, signature: e.target.value }))}
                          className="font-mono text-sm"
                          rows={4}
                          data-testid="textarea-rule-signature"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="enableRule"
                          checked={newRule.isEnabled}
                          onChange={(e) => setNewRule(prev => ({ ...prev, isEnabled: e.target.checked }))}
                          data-testid="checkbox-enable-rule"
                        />
                        <label htmlFor="enableRule" className="text-sm text-foreground">Enable rule immediately</label>
                      </div>
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleCreateRule}
                          disabled={createRuleMutation.isPending}
                          data-testid="button-create-rule"
                        >
                          Create Rule
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
                <Button 
                  variant="secondary"
                  onClick={() => updateRulesMutation.mutate()}
                  disabled={updateRulesMutation.isPending}
                  data-testid="button-update-rules"
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${updateRulesMutation.isPending ? 'animate-spin' : ''}`} />
                  Update Rules
                </Button>
              </div>
            </div>

            {/* Rule Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <Card className="border-border bg-card">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground">Total Rules</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="stat-total-rules">
                    {rules?.length || 0}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-success/20 bg-success/5">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground">Active Rules</p>
                  <p className="text-2xl font-bold text-success" data-testid="stat-active-rules">
                    {ruleStats?.active || 0}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground">Custom Rules</p>
                  <p className="text-2xl font-bold text-primary" data-testid="stat-custom-rules">
                    {ruleStats?.custom || 0}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-muted/20 bg-muted/5">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground">Disabled Rules</p>
                  <p className="text-2xl font-bold text-muted-foreground" data-testid="stat-disabled-rules">
                    {rules?.filter(r => !r.isEnabled).length || 0}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <div className="flex items-center space-x-4 mb-6">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search rules..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-rules"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32" data-testid="select-status-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="enabled">Enabled</SelectItem>
                  <SelectItem value="disabled">Disabled</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-32" data-testid="select-type-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                  <SelectItem value="default">Default</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh-rules">
                Refresh
              </Button>
            </div>
          </div>

          {/* Rules List */}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-foreground">
                Detection Rules ({filteredRules?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {rulesLoading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading rules...</p>
                </div>
              ) : !filteredRules || filteredRules.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Code className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No rules found</p>
                  <p className="text-sm">Try adjusting your filters or create a new rule</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="p-6 hover:bg-muted/20 transition-colors"
                      data-testid={`rule-row-${rule.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="text-lg font-semibold text-foreground" data-testid={`text-rule-name-${rule.id}`}>
                              {rule.name}
                            </h3>
                            <Badge variant={rule.isEnabled ? "default" : "secondary"} className={rule.isEnabled ? "bg-success/10 text-success" : ""}>
                              {rule.isEnabled ? "ENABLED" : "DISABLED"}
                            </Badge>
                            {rule.isCustom && (
                              <Badge variant="outline" className="border-primary/20 text-primary">
                                CUSTOM
                              </Badge>
                            )}
                          </div>
                          <div className="bg-secondary/20 rounded p-3 mb-3 font-mono text-sm">
                            <p className="text-foreground" data-testid={`text-rule-signature-${rule.id}`}>
                              {rule.signature}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">SID:</span>
                              <p className="font-mono text-foreground" data-testid={`text-rule-sid-${rule.id}`}>{rule.sid}</p>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Category:</span>
                              <p className="text-foreground">{rule.category || 'N/A'}</p>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Matches:</span>
                              <p className="text-foreground" data-testid={`text-rule-matches-${rule.id}`}>{rule.matches || 0}</p>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Modified:</span>
                              <p className="text-foreground" data-testid={`text-rule-modified-${rule.id}`}>
                                {rule.lastModified ? formatDistanceToNow(new Date(rule.lastModified), { addSuffix: true }) : 'Never'}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleRuleMutation.mutate({ id: rule.id, isEnabled: !rule.isEnabled })}
                            disabled={toggleRuleMutation.isPending}
                            data-testid={`button-toggle-rule-${rule.id}`}
                          >
                            {rule.isEnabled ? <ToggleRight className="w-4 h-4 text-success" /> : <ToggleLeft className="w-4 h-4 text-muted-foreground" />}
                          </Button>
                          <Button variant="ghost" size="sm" data-testid={`button-edit-rule-${rule.id}`}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          {rule.isCustom && (
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => deleteRuleMutation.mutate(rule.id)}
                              disabled={deleteRuleMutation.isPending}
                              data-testid={`button-delete-rule-${rule.id}`}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
