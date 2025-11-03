import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown, ExternalLink } from "lucide-react";
import type { Position } from "@shared/schema";

type PositionsTableProps = {
  positions: Position[];
  isLoading?: boolean;
};

export function PositionsTable({ positions, isLoading }: PositionsTableProps) {
  const formatCurrency = (value: number | string | null) => {
    if (value === null) return "$0.00";
    const num = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(num);
  };

  const formatPercent = (value: number | string | null) => {
    if (value === null) return "0.00%";
    const num = typeof value === "string" ? parseFloat(value) : value;
    const formatted = Math.abs(num).toFixed(2);
    return num >= 0 ? `+${formatted}%` : `-${formatted}%`;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Positions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 py-4">
                <div className="h-6 w-16 bg-muted animate-pulse rounded" />
                <div className="h-6 w-24 bg-muted animate-pulse rounded flex-1" />
                <div className="h-6 w-20 bg-muted animate-pulse rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (positions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Positions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <p className="text-muted-foreground">No open positions</p>
            <p className="text-sm text-muted-foreground mt-2">
              Search for a symbol to start trading
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle>Positions</CardTitle>
        <span className="text-sm text-muted-foreground">
          {positions.length} {positions.length === 1 ? "position" : "positions"}
        </span>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-border">
              <tr className="text-sm font-medium text-muted-foreground">
                <th className="text-left py-3 px-2">Symbol</th>
                <th className="text-right py-3 px-2">Qty</th>
                <th className="text-right py-3 px-2">Avg Price</th>
                <th className="text-right py-3 px-2">Last</th>
                <th className="text-right py-3 px-2">Change %</th>
                <th className="text-right py-3 px-2">P/L</th>
                <th className="text-right py-3 px-2">Market Value</th>
                <th className="py-3 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {positions.map((position) => {
                const plValue = position.unrealizedPl ? parseFloat(position.unrealizedPl) : 0;
                const plPercent = position.unrealizedPlPc ? parseFloat(position.unrealizedPlPc) : 0;
                const isPositive = plValue >= 0;

                return (
                  <tr 
                    key={position.id} 
                    className="border-b border-border hover-elevate"
                    data-testid={`row-position-${position.symbol}`}
                  >
                    <td className="py-4 px-2">
                      <Button
                        variant="link"
                        className="p-0 h-auto text-lg font-bold font-mono"
                        onClick={() => window.location.href = `/symbol/${position.symbol}`}
                        data-testid={`link-symbol-${position.symbol}`}
                      >
                        {position.symbol}
                      </Button>
                    </td>
                    <td className="text-right py-4 px-2 font-mono tabular-nums">
                      {parseFloat(position.qty).toFixed(4)}
                    </td>
                    <td className="text-right py-4 px-2 font-mono tabular-nums text-muted-foreground">
                      {formatCurrency(position.avgPrice)}
                    </td>
                    <td className="text-right py-4 px-2 font-mono tabular-nums font-semibold">
                      {formatCurrency(position.lastPrice)}
                    </td>
                    <td className={`text-right py-4 px-2 font-mono tabular-nums font-medium ${
                      isPositive ? "text-chart-2" : "text-destructive"
                    }`}>
                      {formatPercent(plPercent)}
                    </td>
                    <td className={`text-right py-4 px-2 font-mono tabular-nums font-semibold ${
                      isPositive ? "text-chart-2" : "text-destructive"
                    }`} data-testid={`text-pnl-${position.symbol}`}>
                      <div className="flex items-center justify-end gap-1">
                        {isPositive ? (
                          <TrendingUp className="h-4 w-4" />
                        ) : (
                          <TrendingDown className="h-4 w-4" />
                        )}
                        {formatCurrency(Math.abs(plValue))}
                      </div>
                    </td>
                    <td className="text-right py-4 px-2 font-mono tabular-nums">
                      {formatCurrency(position.marketValue)}
                    </td>
                    <td className="py-4 px-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.location.href = `/symbol/${position.symbol}`}
                        data-testid={`button-trade-${position.symbol}`}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
