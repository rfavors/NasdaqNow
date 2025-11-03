import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, DollarSign, Wallet } from "lucide-react";

type PortfolioData = {
  equity: number;
  cash: number;
  buyingPower: number;
  pnlDay: number;
  pnlDayPercent: number;
  pnlTotal: number;
  pnlTotalPercent: number;
};

type PortfolioCardProps = {
  data: PortfolioData;
  isLoading?: boolean;
};

export function PortfolioCard({ data, isLoading }: PortfolioCardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-20 bg-muted animate-pulse rounded" />
                <div className="h-8 w-32 bg-muted animate-pulse rounded" />
                <div className="h-4 w-16 bg-muted animate-pulse rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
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
    <Card>
      <CardContent className="p-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {/* Portfolio Value */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <DollarSign className="h-4 w-4" />
              <span>Portfolio Value</span>
            </div>
            <div className="text-4xl font-bold font-mono tabular-nums" data-testid="text-portfolio-value">
              {formatCurrency(data.equity)}
            </div>
            <div className={`flex items-center gap-1 text-base font-medium ${
              data.pnlTotal >= 0 ? "text-chart-2" : "text-destructive"
            }`} data-testid="text-total-pnl">
              {data.pnlTotal >= 0 ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              <span className="font-mono tabular-nums">
                {formatCurrency(Math.abs(data.pnlTotal))} ({formatPercent(data.pnlTotalPercent)})
              </span>
            </div>
          </div>

          {/* Day P/L */}
          <div className="space-y-2">
            <div className="text-sm font-medium text-muted-foreground">
              Day P/L
            </div>
            <div className={`text-2xl font-semibold font-mono tabular-nums ${
              data.pnlDay >= 0 ? "text-chart-2" : "text-destructive"
            }`} data-testid="text-day-pnl">
              {formatCurrency(data.pnlDay)}
            </div>
            <div className={`text-base font-medium font-mono tabular-nums ${
              data.pnlDay >= 0 ? "text-chart-2" : "text-destructive"
            }`}>
              {formatPercent(data.pnlDayPercent)}
            </div>
          </div>

          {/* Buying Power */}
          <div className="space-y-2">
            <div className="text-sm font-medium text-muted-foreground">
              Buying Power
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums" data-testid="text-buying-power">
              {formatCurrency(data.buyingPower)}
            </div>
          </div>

          {/* Cash */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Wallet className="h-4 w-4" />
              <span>Cash</span>
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums" data-testid="text-cash">
              {formatCurrency(data.cash)}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
