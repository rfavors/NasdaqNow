import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Edit } from "lucide-react";
import type { Order } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

type OrdersWidgetProps = {
  orders: Order[];
  isLoading?: boolean;
  onCancelOrder?: (orderId: number) => void;
  onModifyOrder?: (orderId: number) => void;
};

export function OrdersWidget({ orders, isLoading, onCancelOrder, onModifyOrder }: OrdersWidgetProps) {
  const [activeTab, setActiveTab] = useState("open");

  const formatCurrency = (value: number | string | null) => {
    if (value === null) return "$0.00";
    const num = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(num);
  };

  const openOrders = orders.filter(o => ["pending", "accepted", "partial_fill"].includes(o.status));
  const filledOrders = orders.filter(o => o.status === "filled");
  const canceledOrders = orders.filter(o => ["canceled", "rejected"].includes(o.status));

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "outline" | "secondary" | "destructive"; label: string }> = {
      pending: { variant: "secondary", label: "Pending" },
      accepted: { variant: "default", label: "Accepted" },
      partial_fill: { variant: "default", label: "Partial" },
      filled: { variant: "outline", label: "Filled" },
      canceled: { variant: "outline", label: "Canceled" },
      rejected: { variant: "destructive", label: "Rejected" },
    };
    const config = variants[status] || { variant: "secondary" as const, label: status };
    return <Badge variant={config.variant} className="text-xs">{config.label}</Badge>;
  };

  const OrderRow = ({ order }: { order: Order }) => (
    <div className="flex items-center gap-4 py-4 border-b border-border last:border-0" data-testid={`row-order-${order.clientOrderId}`}>
      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <span className="font-bold font-mono text-lg">{order.symbol}</span>
          <Badge variant="outline" className="text-xs capitalize">{order.side}</Badge>
          <Badge variant="outline" className="text-xs capitalize">{order.type}</Badge>
        </div>
        <div className="text-sm text-muted-foreground">
          {order.qty && `${parseFloat(order.qty)} shares`}
          {order.limitPrice && ` @ ${formatCurrency(order.limitPrice)}`}
          {order.stopPrice && ` stop ${formatCurrency(order.stopPrice)}`}
        </div>
        <div className="text-xs text-muted-foreground">
          {formatDistanceToNow(new Date(order.submittedAt), { addSuffix: true })}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {getStatusBadge(order.status)}
        {order.status === "accepted" && order.type === "limit" && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onModifyOrder?.(order.id)}
            data-testid={`button-modify-${order.clientOrderId}`}
          >
            <Edit className="h-4 w-4" />
          </Button>
        )}
        {["pending", "accepted", "partial_fill"].includes(order.status) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onCancelOrder?.(order.id)}
            data-testid={`button-cancel-${order.clientOrderId}`}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Orders</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Orders</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="open" data-testid="tab-open-orders">
              Open ({openOrders.length})
            </TabsTrigger>
            <TabsTrigger value="filled" data-testid="tab-filled-orders">
              Filled ({filledOrders.length})
            </TabsTrigger>
            <TabsTrigger value="canceled" data-testid="tab-canceled-orders">
              Canceled ({canceledOrders.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="open" className="mt-6">
            {openOrders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No open orders
              </div>
            ) : (
              <div>
                {openOrders.map(order => <OrderRow key={order.id} order={order} />)}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="filled" className="mt-6">
            {filledOrders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No filled orders
              </div>
            ) : (
              <div>
                {filledOrders.map(order => <OrderRow key={order.id} order={order} />)}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="canceled" className="mt-6">
            {canceledOrders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No canceled orders
              </div>
            ) : (
              <div>
                {canceledOrders.map(order => <OrderRow key={order.id} order={order} />)}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
