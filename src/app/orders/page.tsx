"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardList, RotateCcw } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SEED_MENU_ITEMS, SEED_RESTAURANTS } from "@/lib/data/seed";
import { formatDateTime, formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";
import type { CartItem, Order, Restaurant } from "@/types";

export default function OrdersHistoryPage() {
  const router = useRouter();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const orders = useAppStore((s) => s.orders);
  const cartRestaurantName = useAppStore((s) => s.cartRestaurantName);
  const reorderFromOrder = useAppStore((s) => s.reorderFromOrder);
  const replaceCartWithItems = useAppStore((s) => s.replaceCartWithItems);

  const [pendingConflict, setPendingConflict] = useState<{
    restaurant: Restaurant;
    items: CartItem[];
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!hasHydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  const handleReorder = (order: Order) => {
    setNotice(null);
    const result = reorderFromOrder(order, SEED_MENU_ITEMS, SEED_RESTAURANTS);

    if (result.restoredCount === 0) {
      setNotice(
        `Items from ${order.restaurantName} are currently unavailable.`
      );
      return;
    }

    if (result.conflict && result.restaurant && result.itemsToRestore) {
      setPendingConflict({
        restaurant: result.restaurant,
        items: result.itemsToRestore,
      });
      return;
    }

    if (result.unavailableItems.length > 0) {
      setNotice(
        `Restored ${result.restoredCount} item(s). Unavailable: ${result.unavailableItems.join(", ")}`
      );
    }
    router.push("/cart");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Order History</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track active campus deliveries, review receipts, or reorder past meals
        </p>
      </div>

      {notice ? (
        <Card className="border-amber-400 bg-amber-50">
          <CardContent className="p-4 text-sm text-amber-950">
            {notice}
          </CardContent>
        </Card>
      ) : null}

      {pendingConflict ? (
        <Card className="border-amber-400 bg-amber-50">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm">
              <p className="font-semibold text-amber-950">
                Replace items in cart?
              </p>
              <p className="text-amber-900">
                Your cart currently has items from{" "}
                <strong>{cartRestaurantName}</strong>. Clear it and restore this
                order from <strong>{pendingConflict.restaurant.name}</strong>?
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPendingConflict(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  replaceCartWithItems(
                    pendingConflict.items,
                    pendingConflict.restaurant
                  );
                  setPendingConflict(null);
                  router.push("/cart");
                }}
              >
                Replace & Go to Cart
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders yet"
          description="Place your first campus food order to see it listed here."
          actionLabel="Explore Restaurants"
          actionHref="/restaurants"
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="flex flex-col items-start justify-between gap-3 pb-3 sm:flex-row">
                <div>
                  <CardTitle>{order.restaurantName}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {order.id} • {formatDateTime(order.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={order.status} />
                  <Badge variant="outline">
                    {order.paymentStatus === "PAID_DEMO"
                      ? `${order.paymentMethod} Paid (Demo)`
                      : "COD"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="text-muted-foreground">
                  {order.items
                    .map((item) => `${item.name} × ${item.quantity}`)
                    .join(", ")}
                </p>
                <p className="font-semibold">
                  Total: {formatINR(order.total)}
                  {order.discount > 0 && order.couponCode
                    ? ` (Saved ${formatINR(order.discount)} with ${order.couponCode})`
                    : ""}
                </p>
              </CardContent>
              <CardFooter className="flex flex-wrap gap-2 border-t pt-3">
                <Link href={`/orders/${order.id}/track`}>
                  <Button size="sm">Track Order</Button>
                </Link>
                <Link href={`/orders/${order.id}/confirmation`}>
                  <Button size="sm" variant="outline">
                    Order Details
                  </Button>
                </Link>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="gap-1.5"
                  onClick={() => handleReorder(order)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reorder
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
