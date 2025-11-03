import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Bell, BellOff, Trash2 } from "lucide-react";
import { SymbolSearch } from "@/components/SymbolSearch";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Alerts() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [formData, setFormData] = useState({
    symbol: "",
    ruleType: "price_above" as "price_above" | "price_below" | "percent_change",
    threshold: "",
    direction: "up" as "up" | "down",
    channel: "email" as "email" | "webhook",
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ["/api/alerts"],
    enabled: isAuthenticated,
  });

  const createMutation = useMutation({
    mutationFn: async (alertData: any) => {
      return await apiRequest("POST", "/api/alerts", alertData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
      setShowCreateDialog(false);
      setFormData({
        symbol: "",
        ruleType: "price_above",
        threshold: "",
        direction: "up",
        channel: "email",
      });
      toast({
        title: "Success",
        description: "Alert created successfully",
      });
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: error.message || "Failed to create alert",
        variant: "destructive",
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }: { id: number; active: boolean }) => {
      return await apiRequest("PATCH", `/api/alerts/${id}`, { active });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/alerts/${id}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
      toast({
        title: "Success",
        description: "Alert deleted successfully",
      });
    },
  });

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const handleCreateAlert = () => {
    if (!formData.symbol || !formData.threshold) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    createMutation.mutate({
      symbol: formData.symbol.toUpperCase(),
      ruleType: formData.ruleType,
      threshold: formData.threshold,
      direction: formData.ruleType === "percent_change" ? formData.direction : undefined,
      channel: formData.channel,
    });
  };

  const getRuleDescription = (alert: any) => {
    const threshold = parseFloat(alert.threshold);
    if (alert.ruleType === "price_above") {
      return `Price crosses above $${threshold.toFixed(2)}`;
    } else if (alert.ruleType === "price_below") {
      return `Price crosses below $${threshold.toFixed(2)}`;
    } else {
      return `${alert.direction === "up" ? "+" : "-"}${threshold}% change`;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Price Alerts</h1>
          <p className="text-muted-foreground mt-2">
            Get notified when your stocks hit target prices
          </p>
        </div>
        <Button
          onClick={() => setShowCreateDialog(true)}
          data-testid="button-create-alert"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Alert
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-muted animate-pulse rounded" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-48 bg-muted animate-pulse rounded" />
                    <div className="h-3 w-32 bg-muted animate-pulse rounded" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center space-y-4">
              <p className="text-lg text-muted-foreground">No alerts set up yet</p>
              <Button
                onClick={() => setShowCreateDialog(true)}
                data-testid="button-create-first-alert"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Alert
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert: any) => (
            <Card key={alert.id} data-testid={`card-alert-${alert.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1">
                    <div className={`h-12 w-12 rounded-md flex items-center justify-center ${
                      alert.active ? "bg-primary/10" : "bg-muted"
                    }`}>
                      {alert.active ? (
                        <Bell className="h-6 w-6 text-primary" />
                      ) : (
                        <BellOff className="h-6 w-6 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold font-mono text-lg">{alert.symbol}</span>
                        {alert.triggered && (
                          <Badge variant="outline" className="text-xs">Triggered</Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground">
                        {getRuleDescription(alert)}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="capitalize">{alert.channel}</span>
                        {alert.createdAt && (
                          <span>Created {new Date(alert.createdAt).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`alert-${alert.id}`} className="text-sm cursor-pointer">
                        {alert.active ? "Active" : "Inactive"}
                      </Label>
                      <Switch
                        id={`alert-${alert.id}`}
                        checked={alert.active}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({ id: alert.id, active: checked })
                        }
                        data-testid={`switch-alert-${alert.id}`}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteMutation.mutate(alert.id)}
                      data-testid={`button-delete-${alert.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Alert Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Price Alert</DialogTitle>
            <DialogDescription>
              Set up a notification when a stock reaches your target
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Symbol</Label>
              <SymbolSearch
                placeholder="Search for a symbol..."
                onSelectSymbol={(symbol) => setFormData({ ...formData, symbol })}
              />
              {formData.symbol && (
                <div className="text-sm">
                  Selected: <span className="font-bold font-mono">{formData.symbol}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="rule-type">Alert Type</Label>
              <Select
                value={formData.ruleType}
                onValueChange={(value) =>
                  setFormData({ ...formData, ruleType: value as any })
                }
              >
                <SelectTrigger id="rule-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="price_above">Price Above</SelectItem>
                  <SelectItem value="price_below">Price Below</SelectItem>
                  <SelectItem value="percent_change">Percent Change</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="threshold">
                {formData.ruleType === "percent_change" ? "Percentage" : "Price"}
              </Label>
              <Input
                id="threshold"
                type="number"
                step="0.01"
                placeholder={formData.ruleType === "percent_change" ? "e.g., 5.0" : "e.g., 150.00"}
                value={formData.threshold}
                onChange={(e) => setFormData({ ...formData, threshold: e.target.value })}
                data-testid="input-threshold"
              />
            </div>

            {formData.ruleType === "percent_change" && (
              <div className="space-y-2">
                <Label htmlFor="direction">Direction</Label>
                <Select
                  value={formData.direction}
                  onValueChange={(value) =>
                    setFormData({ ...formData, direction: value as any })
                  }
                >
                  <SelectTrigger id="direction">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="up">Up</SelectItem>
                    <SelectItem value="down">Down</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="channel">Notification Method</Label>
              <Select
                value={formData.channel}
                onValueChange={(value) =>
                  setFormData({ ...formData, channel: value as any })
                }
              >
                <SelectTrigger id="channel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="webhook">Webhook</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateAlert}
              disabled={createMutation.isPending}
              data-testid="button-create-confirm"
            >
              Create Alert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
