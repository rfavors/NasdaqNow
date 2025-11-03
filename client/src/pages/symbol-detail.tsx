import { useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StockChart } from "@/components/StockChart";
import { OrderTicket } from "@/components/OrderTicket";
import { TrendingUp, TrendingDown, ArrowLeft } from "lucide-react";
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
import { useState } from "react";

export default function SymbolDetail() {
  const { symbol } = useParams();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<any>(null);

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

  const { data: quote, isLoading: quoteLoading } = useQuery({
    queryKey: ["/api/market/quote", symbol],
    enabled: !!symbol && isAuthenticated,
    refetchInterval: 5000,
  });

  const { data: news = [], isLoading: newsLoading } = useQuery({
    queryKey: ["/api/market/news", symbol],
    enabled: !!symbol && isAuthenticated,
  });

  const { data: account } = useQuery({
    queryKey: ["/api/broker/account"],
    enabled: isAuthenticated,
  });

  const orderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      return await apiRequest("POST", "/api/broker/orders", orderData);
    },
    onSuccess: () => {
      toast({
        title: "Order Placed",
        description: "Your order has been submitted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/broker/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/broker/positions"] });
      setShowConfirmation(false);
      setPendingOrder(null);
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
        title: "Order Failed",
        description: error.message || "Failed to place order",
        variant: "destructive",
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

  if (!isAuthenticated || !symbol) {
    return null;
  }

  const handleOrderSubmit = (orderData: any) => {
    setPendingOrder({
      ...orderData,
      symbol: symbol.toUpperCase(),
      clientOrderId: `order-${Date.now()}`,
      timeInForce: orderData.timeInForce || "day",
    });
    setShowConfirmation(true);
  };

  const confirmOrder = () => {
    if (pendingOrder) {
      orderMutation.mutate(pendingOrder);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatPercent = (value: number) => {
    const formatted = Math.abs(value).toFixed(2);
    return value >= 0 ? `+${formatted}%` : `-${formatted}%`;
  };

  const currentPrice = quote?.price || quote?.last || 0;
  const change = quote?.change || 0;
  const changePercent = quote?.change_percent || 0;
  const isPositive = change >= 0;

  return (
    <div className="space-y-8">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => window.history.back()}
        data-testid="button-back"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back
      </Button>

      {/* Quote Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-4">
              <h1 className="text-3xl font-bold font-mono" data-testid="text-symbol">
                {symbol?.toUpperCase()}
              </h1>
              <Badge variant="outline" className="text-xs">NASDAQ</Badge>
            </div>
            {quote?.name && (
              <p className="text-lg text-muted-foreground mt-1" data-testid="text-company-name">
                {quote.name}
              </p>
            )}
          </div>

          {!quoteLoading && (
            <div className="text-right">
              <div className="text-4xl font-bold font-mono tabular-nums" data-testid="text-price">
                {formatCurrency(currentPrice)}
              </div>
              <div className={`flex items-center justify-end gap-1 text-xl font-medium mt-1 ${
                isPositive ? "text-chart-2" : "text-destructive"
              }`} data-testid="text-change">
                {isPositive ? (
                  <TrendingUp className="h-5 w-5" />
                ) : (
                  <TrendingDown className="h-5 w-5" />
                )}
                <span className="font-mono tabular-nums">
                  {formatCurrency(Math.abs(change))} ({formatPercent(changePercent)})
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Key Stats */}
        {!quoteLoading && quote && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground uppercase tracking-wide">Open</div>
              <div className="text-base font-mono tabular-nums">{formatCurrency(quote.open || currentPrice)}</div>
            </div>
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground uppercase tracking-wide">High</div>
              <div className="text-base font-mono tabular-nums">{formatCurrency(quote.high || currentPrice)}</div>
            </div>
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground uppercase tracking-wide">Low</div>
              <div className="text-base font-mono tabular-nums">{formatCurrency(quote.low || currentPrice)}</div>
            </div>
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground uppercase tracking-wide">Volume</div>
              <div className="text-base font-mono tabular-nums">
                {quote.volume ? new Intl.NumberFormat("en-US").format(quote.volume) : "N/A"}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Chart and Order Ticket */}
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <StockChart symbol={symbol.toUpperCase()} />
        </div>
        <div>
          <OrderTicket
            symbol={symbol.toUpperCase()}
            currentPrice={currentPrice}
            buyingPower={account?.buying_power || 0}
            onSubmit={handleOrderSubmit}
          />
        </div>
      </div>

      {/* News */}
      <Card>
        <CardHeader>
          <CardTitle>Latest News</CardTitle>
        </CardHeader>
        <CardContent>
          {newsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 w-3/4 bg-muted animate-pulse rounded" />
                  <div className="h-3 w-full bg-muted animate-pulse rounded" />
                </div>
              ))}
            </div>
          ) : news.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No news available</p>
          ) : (
            <div className="space-y-4">
              {news.slice(0, 10).map((article: any, index: number) => (
                <div
                  key={index}
                  className="border-b border-border last:border-0 pb-4 last:pb-0"
                  data-testid={`news-article-${index}`}
                >
                  <h3 className="font-semibold hover:text-primary cursor-pointer">
                    {article.title || article.headline}
                  </h3>
                  {article.summary && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {article.summary}
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                    {article.source && <span>{article.source}</span>}
                    {article.published_at && (
                      <span>{new Date(article.published_at).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Confirmation Dialog */}
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent data-testid="dialog-confirm-order">
          <DialogHeader>
            <DialogTitle>Confirm Order</DialogTitle>
            <DialogDescription>
              Please review your order carefully before submitting.
            </DialogDescription>
          </DialogHeader>

          {pendingOrder && (
            <div className="space-y-4 py-4">
              <div className="bg-muted/50 rounded-md p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Symbol</span>
                  <span className="font-mono font-bold">{pendingOrder.symbol}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Side</span>
                  <span className="font-semibold capitalize">{pendingOrder.side}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="capitalize">{pendingOrder.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantity</span>
                  <span className="font-mono">{pendingOrder.qty} shares</span>
                </div>
                {pendingOrder.limitPrice && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Limit Price</span>
                    <span className="font-mono">{formatCurrency(parseFloat(pendingOrder.limitPrice))}</span>
                  </div>
                )}
              </div>

              <div className="bg-destructive/10 border border-destructive/20 rounded-md p-4">
                <p className="text-sm font-medium flex items-start gap-2">
                  <span className="text-destructive">⚠️</span>
                  <span>
                    <strong>Risk Disclaimer:</strong> Trading involves risk. You may lose money. 
                    This is not investment advice. All trading decisions are your responsibility.
                  </span>
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowConfirmation(false);
                setPendingOrder(null);
              }}
              data-testid="button-cancel-order"
            >
              Cancel
            </Button>
            <Button
              variant={pendingOrder?.side === "buy" ? "default" : "destructive"}
              onClick={confirmOrder}
              disabled={orderMutation.isPending}
              data-testid="button-confirm-order"
            >
              {orderMutation.isPending ? "Placing..." : "Confirm Order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
