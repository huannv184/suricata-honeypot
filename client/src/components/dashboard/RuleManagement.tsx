import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, RefreshCw, Edit, Trash2 } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

export default function RuleManagement() {
  const { toast } = useToast();
  
  const { data: rules, isLoading } = useQuery({
    queryKey: ["/api/rules"],
    refetchInterval: 30000,
  });

  const { data: ruleStats } = useQuery({
    queryKey: ["/api/rules/stats"],
    refetchInterval: 60000,
  });

  const updateRulesMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/rules/update");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
      toast({
        title: "Success",
        description: "Rules updated successfully",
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

  const toggleRuleMutation = useMutation({
    mutationFn: async ({ id, isEnabled }: { id: string; isEnabled: boolean }) => {
      await apiRequest("PATCH", `/api/rules/${id}`, { isEnabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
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

  return (
    <Card className="border-border bg-card">
      <CardHeader className="border-b border-border">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">Rule Management</CardTitle>
          <div className="flex items-center space-x-2">
            <Button 
              size="sm" 
              className="bg-primary text-primary-foreground hover:bg-primary/80"
              data-testid="button-add-rule"
            >
              <Plus className="w-3 h-3 mr-1" />
              Add Rule
            </Button>
            <Button 
              variant="secondary" 
              size="sm"
              onClick={() => updateRulesMutation.mutate()}
              disabled={updateRulesMutation.isPending}
              data-testid="button-update-rules"
            >
              <RefreshCw className={`w-3 h-3 mr-1 ${updateRulesMutation.isPending ? 'animate-spin' : ''}`} />
              Update
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-6">
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="text-center p-3 bg-muted/20 rounded-lg">
            <p className="text-xs text-muted-foreground">Active Rules</p>
            <p className="text-xl font-bold text-success" data-testid="text-rules-active">
              {ruleStats?.active || 0}
            </p>
          </div>
          <div className="text-center p-3 bg-muted/20 rounded-lg">
            <p className="text-xs text-muted-foreground">Custom Rules</p>
            <p className="text-xl font-bold text-primary" data-testid="text-rules-custom">
              {ruleStats?.custom || 0}
            </p>
          </div>
        </div>
        
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-foreground">Recently Modified Rules</h4>
          
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-3 bg-muted/10 rounded-lg animate-pulse">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-full mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : !rules || rules.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <p className="text-sm">No rules configured</p>
            </div>
          ) : (
            rules.slice(0, 3).map((rule) => (
              <div 
                key={rule.id} 
                className="p-3 bg-muted/10 rounded-lg"
                data-testid={`rule-item-${rule.id}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground truncate" data-testid={`text-rule-name-${rule.id}`}>
                    {rule.name}
                  </span>
                  <div className="flex items-center space-x-2">
                    <Badge 
                      variant={rule.isEnabled ? "default" : "secondary"}
                      className={rule.isEnabled ? "bg-success/10 text-success" : ""}
                    >
                      {rule.isEnabled ? "ENABLED" : "DISABLED"}
                    </Badge>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="p-1 h-auto"
                      onClick={() => toggleRuleMutation.mutate({ id: rule.id, isEnabled: !rule.isEnabled })}
                      data-testid={`button-toggle-rule-${rule.id}`}
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground font-mono mb-2 truncate" data-testid={`text-rule-signature-${rule.id}`}>
                  {rule.signature}
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span data-testid={`text-rule-modified-${rule.id}`}>
                    Modified: {rule.lastModified ? formatDistanceToNow(new Date(rule.lastModified), { addSuffix: true }) : 'Never'}
                  </span>
                  <span data-testid={`text-rule-matches-${rule.id}`}>
                    Matches: {rule.matches || 0}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
