import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, TrendingUp, TrendingDown, Plus, Minus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

type OrderTicketProps = {
  symbol: string;
  currentPrice: number;
  buyingPower: number;
  onSubmit?: (order: OrderData) => void;
};

type OrderData = {
  side: "buy" | "sell";
  type: "market" | "limit" | "stop";
  qty: string;
  limitPrice?: string;
  stopPrice?: string;
  timeInForce: "day" | "gtc";
};

export function OrderTicket({ symbol, currentPrice, buyingPower, onSubmit }: OrderTicketProps) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [orderType, setOrderType] = useState<"market" | "limit" | "stop">("market");
  const [qty, setQty] = useState("1");
  const [limitPrice, setLimitPrice] = useState(currentPrice.toFixed(2));
  const [stopPrice, setStopPrice] = useState(currentPrice.toFixed(2));
  const [timeInForce, setTimeInForce] = useState<"day" | "gtc">("day");

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);
  };

  const estimatedCost = () => {
    const shares = parseFloat(qty) || 0;
    if (orderType === "market") {
      return shares * currentPrice;
    } else if (orderType === "limit") {
      return shares * (parseFloat(limitPrice) || currentPrice);
    }
    return shares * currentPrice;
  };

  const canAfford = side === "buy" ? estimatedCost() <= buyingPower : true;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const orderData: OrderData = {
      side,
      type: orderType,
      qty,
      timeInForce,
    };
    if (orderType === "limit") {
      orderData.limitPrice = limitPrice;
    }
    if (orderType === "stop") {
      orderData.stopPrice = stopPrice;
    }
    onSubmit?.(orderData);
  };

  const adjustQty = (delta: number) => {
    const current = parseFloat(qty) || 0;
    const newQty = Math.max(1, current + delta);
    setQty(newQty.toString());
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Order Ticket</span>
          <span className="text-base font-mono font-semibold text-muted-foreground">
            {symbol}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Side Selector */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={side === "buy" ? "default" : "outline"}
              onClick={() => setSide("buy")}
              className="h-12"
              data-testid="button-side-buy"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Buy
            </Button>
            <Button
              type="button"
              variant={side === "sell" ? "destructive" : "outline"}
              onClick={() => setSide("sell")}
              className="h-12"
              data-testid="button-side-sell"
            >
              <TrendingDown className="h-4 w-4 mr-2" />
              Sell
            </Button>
          </div>

          {/* Order Type */}
          <div className="space-y-2">
            <Label htmlFor="order-type">Order Type</Label>
            <Select value={orderType} onValueChange={(v) => setOrderType(v as any)}>
              <SelectTrigger id="order-type" className="h-12" data-testid="select-order-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="market">Market</SelectItem>
                <SelectItem value="limit">Limit</SelectItem>
                <SelectItem value="stop">Stop</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <Label htmlFor="qty">Quantity (Shares)</Label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => adjustQty(-1)}
                data-testid="button-qty-decrease"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                id="qty"
                type="number"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                min="1"
                step="1"
                className="h-12 text-center text-lg font-mono tabular-nums"
                data-testid="input-qty"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => adjustQty(1)}
                data-testid="button-qty-increase"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Limit Price */}
          {orderType === "limit" && (
            <div className="space-y-2">
              <Label htmlFor="limit-price">Limit Price</Label>
              <Input
                id="limit-price"
                type="number"
                value={limitPrice}
                onChange={(e) => setLimitPrice(e.target.value)}
                step="0.01"
                className="h-12 text-lg font-mono tabular-nums"
                data-testid="input-limit-price"
              />
            </div>
          )}

          {/* Stop Price */}
          {orderType === "stop" && (
            <div className="space-y-2">
              <Label htmlFor="stop-price">Stop Price</Label>
              <Input
                id="stop-price"
                type="number"
                value={stopPrice}
                onChange={(e) => setStopPrice(e.target.value)}
                step="0.01"
                className="h-12 text-lg font-mono tabular-nums"
                data-testid="input-stop-price"
              />
            </div>
          )}

          {/* Time in Force */}
          <div className="space-y-2">
            <Label htmlFor="time-in-force">Time in Force</Label>
            <Select value={timeInForce} onValueChange={(v) => setTimeInForce(v as any)}>
              <SelectTrigger id="time-in-force" className="h-12" data-testid="select-time-in-force">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="day">Day</SelectItem>
                <SelectItem value="gtc">Good til Canceled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Order Summary */}
          <div className="bg-muted/50 rounded-md p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Estimated Cost</span>
              <span className="font-mono tabular-nums font-semibold">
                {formatCurrency(estimatedCost())}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Buying Power</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(buyingPower)}
              </span>
            </div>
          </div>

          {/* Warnings */}
          {!canAfford && side === "buy" && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Insufficient buying power for this order
              </AlertDescription>
            </Alert>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full h-12 text-base font-semibold"
            variant={side === "buy" ? "default" : "destructive"}
            disabled={!canAfford && side === "buy"}
            data-testid="button-submit-order"
          >
            {side === "buy" ? "Place Buy Order" : "Place Sell Order"}
          </Button>

          {/* Disclaimer */}
          <p className="text-xs text-muted-foreground text-center">
            Not investment advice. Trading involves risk. You may lose money.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
