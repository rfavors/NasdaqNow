import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { PortfolioCard } from "@/components/PortfolioCard";
import { PositionsTable } from "@/components/PositionsTable";
import { OrdersWidget } from "@/components/OrdersWidget";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  // Redirect if not authenticated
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

  // Fetch portfolio data
  const { data: portfolio, isLoading: portfolioLoading } = useQuery({
    queryKey: ["/api/broker/account"],
    enabled: isAuthenticated,
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // Fetch positions
  const { data: positions = [], isLoading: positionsLoading } = useQuery({
    queryKey: ["/api/broker/positions"],
    enabled: isAuthenticated,
    refetchInterval: 10000,
  });

  // Fetch orders
  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ["/api/broker/orders"],
    enabled: isAuthenticated,
    refetchInterval: 5000,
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

  const portfolioData = {
    equity: portfolio?.equity || 100000,
    cash: portfolio?.cash || 100000,
    buyingPower: portfolio?.buying_power || 100000,
    pnlDay: portfolio?.equity_change || 0,
    pnlDayPercent: portfolio?.equity_change_percent || 0,
    pnlTotal: portfolio?.equity - 100000 || 0,
    pnlTotalPercent: ((portfolio?.equity - 100000) / 100000) * 100 || 0,
  };

  const handleCancelOrder = async (orderId: number) => {
    try {
      await apiRequest("DELETE", `/api/broker/orders/${orderId}`, undefined);
      toast({
        title: "Order Canceled",
        description: "Your order has been canceled successfully.",
      });
    } catch (error: any) {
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
        description: error.message || "Failed to cancel order",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Welcome back! Here's your portfolio overview.
        </p>
      </div>

      <PortfolioCard data={portfolioData} isLoading={portfolioLoading} />

      <div className="grid lg:grid-cols-2 gap-8">
        <PositionsTable positions={positions} isLoading={positionsLoading} />
        <OrdersWidget 
          orders={orders} 
          isLoading={ordersLoading}
          onCancelOrder={handleCancelOrder}
        />
      </div>
    </div>
  );
}
