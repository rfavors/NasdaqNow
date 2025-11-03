import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, TrendingUp, TrendingDown, DollarSign, Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Activity() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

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

  const { data: activities = [], isLoading } = useQuery({
    queryKey: ["/api/activities"],
    enabled: isAuthenticated,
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

  const formatCurrency = (value: number | string | null) => {
    if (value === null) return "$0.00";
    const num = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(num);
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "trade":
      case "fill":
        return <DollarSign className="h-5 w-5" />;
      case "alert_triggered":
        return <Bell className="h-5 w-5" />;
      default:
        return <TrendingUp className="h-5 w-5" />;
    }
  };

  const getActivityColor = (activity: any) => {
    if (activity.type === "alert_triggered") return "text-primary";
    if (activity.side === "buy") return "text-chart-2";
    if (activity.side === "sell") return "text-destructive";
    return "text-foreground";
  };

  const getActivityDescription = (activity: any) => {
    if (activity.type === "fill" || activity.type === "trade") {
      const action = activity.side === "buy" ? "Bought" : "Sold";
      return `${action} ${parseFloat(activity.qty).toFixed(2)} shares of ${activity.symbol} @ ${formatCurrency(activity.price)}`;
    }
    if (activity.type === "alert_triggered") {
      return activity.description || "Alert triggered";
    }
    return activity.description || activity.type;
  };

  const handleExportCSV = () => {
    toast({
      title: "Export Started",
      description: "Your activity report will download shortly",
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Activity</h1>
          <p className="text-muted-foreground mt-2">
            View all your trades, transfers, and account activity
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleExportCSV}
          data-testid="button-export-csv"
        >
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4 py-4 border-b border-border">
                  <div className="h-10 w-10 bg-muted animate-pulse rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
                    <div className="h-3 w-1/2 bg-muted animate-pulse rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-lg text-muted-foreground">No activity yet</p>
              <p className="text-sm text-muted-foreground mt-2">
                Your trades and account activity will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-0">
              {activities.map((activity: any, index: number) => (
                <div
                  key={activity.id || index}
                  className="flex items-start gap-4 py-4 border-b border-border last:border-0 hover-elevate"
                  data-testid={`activity-${index}`}
                >
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                    activity.type === "alert_triggered"
                      ? "bg-primary/10"
                      : activity.side === "buy"
                      ? "bg-chart-2/10"
                      : "bg-destructive/10"
                  }`}>
                    <div className={getActivityColor(activity)}>
                      {getActivityIcon(activity.type)}
                    </div>
                  </div>

                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        {activity.symbol && (
                          <span className="font-bold font-mono">{activity.symbol}</span>
                        )}
                        <Badge variant="outline" className="text-xs capitalize">
                          {activity.type.replace("_", " ")}
                        </Badge>
                        {activity.side && (
                          <Badge
                            variant="outline"
                            className={`text-xs capitalize ${
                              activity.side === "buy" ? "border-chart-2 text-chart-2" : "border-destructive text-destructive"
                            }`}
                          >
                            {activity.side}
                          </Badge>
                        )}
                      </div>
                      {activity.createdAt && (
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-muted-foreground">
                      {getActivityDescription(activity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
