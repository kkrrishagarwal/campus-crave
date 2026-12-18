"use client";

import { use } from "react";
import Link from "next/link";
import { CheckCircle2, ClipboardList } from "lucide-react";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime, formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";

export default function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const order = useAppStore((s) => s.orders.find((o) => o.id === id));

  if (!hasHydrated) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="Order not found"
        description={`We could not find order ${id}. Check your order history for active orders.`}
        actionLabel="Go to Order History"
        actionHref="/orders"
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Order Confirmed!</CardTitle>
          <p className="text-sm text-muted-foreground">
            Order <strong>{order.id}</strong> placed on{" "}
            {formatDateTime(order.createdAt)}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <StatusBadge status={order.status} />
            <Badge
              variant={
                order.paymentStatus === "PAID_DEMO" ? "success" : "warning"
              }
            >
              {order.paymentStatus === "PAID_DEMO"
                ? `Paid via ${order.paymentMethod} (Demo)`
                : "Cash on Delivery (Pending)"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 text-sm">
          <div className="rounded-md bg-muted/40 p-4 space-y-1">
            <p className="font-medium">{order.restaurantName}</p>
            <p className="text-muted-foreground">
              Delivering to: {order.deliveryAddress.hostelOrBlock},{" "}
              {order.deliveryAddress.roomOrLandmark}
            </p>
            <p className="text-muted-foreground">
              Phone: {order.deliveryAddress.phone} • Estimated arrival: ~
              {order.estimatedDeliveryMinutes} mins
            </p>
          </div>

          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.menuItemId} className="flex justify-between">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>{formatINR(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-1 text-muted-foreground">
            <div className="flex justify-between">
              <span>Item Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>{formatINR(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between">
              <span>Platform Fee</span>
              <span>{formatINR(order.platformFee)}</span>
            </div>
            {order.discount > 0 && order.couponCode ? (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Coupon Discount ({order.couponCode})</span>
                <span>−{formatINR(order.discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span>Taxes (5% GST)</span>
              <span>{formatINR(order.tax ?? 0)}</span>
            </div>
          </div>

          <Separator />

          <div className="flex justify-between text-base font-semibold">
            <span>Total ({order.paymentMethod})</span>
            <span>{formatINR(order.total)}</span>
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap justify-center gap-3">
          <Link href={`/orders/${order.id}/track`}>
            <Button>Track Live Order</Button>
          </Link>
          <Link href="/orders">
            <Button variant="outline">Order History</Button>
          </Link>
          <Link href="/restaurants">
            <Button variant="ghost">Order More</Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
