import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, X, TrendingUp, TrendingDown } from "lucide-react";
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

export default function Watchlists() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [selectedWatchlist, setSelectedWatchlist] = useState<number | null>(null);
  const [showAddSymbol, setShowAddSymbol] = useState(false);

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

  const { data: watchlists = [], isLoading } = useQuery({
    queryKey: ["/api/watchlists"],
    enabled: isAuthenticated,
  });

  const { data: quotes = {} } = useQuery({
    queryKey: ["/api/market/quotes", watchlists],
    enabled: isAuthenticated && watchlists.length > 0,
    refetchInterval: 10000,
  });

  const createMutation = useMutation({
    mutationFn: async (name: string) => {
      return await apiRequest("POST", "/api/watchlists", { name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlists"] });
      setShowCreateDialog(false);
      setNewListName("");
      toast({
        title: "Success",
        description: "Watchlist created successfully",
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
        description: error.message || "Failed to create watchlist",
        variant: "destructive",
      });
    },
  });

  const addSymbolMutation = useMutation({
    mutationFn: async ({ watchlistId, symbol }: { watchlistId: number; symbol: string }) => {
      return await apiRequest("POST", `/api/watchlists/${watchlistId}/items`, { symbol });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlists"] });
      setShowAddSymbol(false);
      toast({
        title: "Success",
        description: "Symbol added to watchlist",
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
        description: error.message || "Failed to add symbol",
        variant: "destructive",
      });
    },
  });

  const removeSymbolMutation = useMutation({
    mutationFn: async (itemId: number) => {
      return await apiRequest("DELETE", `/api/watchlist-items/${itemId}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlists"] });
      toast({
        title: "Success",
        description: "Symbol removed from watchlist",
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

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Watchlists</h1>
          <p className="text-muted-foreground mt-2">
            Track your favorite stocks and monitor their performance
          </p>
        </div>
        <Button
          onClick={() => setShowCreateDialog(true)}
          data-testid="button-create-watchlist"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Watchlist
        </Button>
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-6 w-32 bg-muted animate-pulse rounded" />
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[1, 2, 3].map((j) => (
                    <div key={j} className="h-16 bg-muted animate-pulse rounded" />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : watchlists.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center space-y-4">
              <p className="text-lg text-muted-foreground">No watchlists yet</p>
              <Button
                onClick={() => setShowCreateDialog(true)}
                data-testid="button-create-first-watchlist"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Watchlist
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {watchlists.map((watchlist: any) => (
            <Card key={watchlist.id} data-testid={`card-watchlist-${watchlist.id}`}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <CardTitle className="text-lg">{watchlist.name}</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedWatchlist(watchlist.id);
                    setShowAddSymbol(true);
                  }}
                  data-testid={`button-add-symbol-${watchlist.id}`}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                {watchlist.items && watchlist.items.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground text-sm">
                    No symbols added yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {watchlist.items?.map((item: any) => {
                      const quote = quotes[item.symbol] || {};
                      const change = quote.change || 0;
                      const changePercent = quote.change_percent || 0;
                      const isPositive = change >= 0;

                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-3 rounded-md hover-elevate"
                          data-testid={`item-${item.symbol}`}
                        >
                          <div className="flex-1">
                            <Button
                              variant="link"
                              className="p-0 h-auto font-bold font-mono text-base"
                              onClick={() => window.location.href = `/symbol/${item.symbol}`}
                            >
                              {item.symbol}
                            </Button>
                            {quote.price && (
                              <div className={`text-sm font-medium ${
                                isPositive ? "text-chart-2" : "text-destructive"
                              }`}>
                                <div className="flex items-center gap-1">
                                  {isPositive ? (
                                    <TrendingUp className="h-3 w-3" />
                                  ) : (
                                    <TrendingDown className="h-3 w-3" />
                                  )}
                                  <span className="font-mono tabular-nums">
                                    {formatCurrency(quote.price)} ({formatPercent(changePercent)})
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeSymbolMutation.mutate(item.id)}
                            data-testid={`button-remove-${item.symbol}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Watchlist Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Watchlist</DialogTitle>
            <DialogDescription>
              Give your new watchlist a name
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="e.g., Tech Stocks"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            data-testid="input-watchlist-name"
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate(newListName)}
              disabled={!newListName.trim() || createMutation.isPending}
              data-testid="button-create-confirm"
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Symbol Dialog */}
      <Dialog open={showAddSymbol} onOpenChange={setShowAddSymbol}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Symbol</DialogTitle>
            <DialogDescription>
              Search for a symbol to add to your watchlist
            </DialogDescription>
          </DialogHeader>
          <SymbolSearch
            autoFocus
            onSelectSymbol={(symbol) => {
              if (selectedWatchlist) {
                addSymbolMutation.mutate({ watchlistId: selectedWatchlist, symbol });
              }
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
