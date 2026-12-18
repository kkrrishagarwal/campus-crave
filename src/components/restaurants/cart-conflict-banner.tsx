"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAppStore } from "@/store/use-app-store";
import type { MenuItem, Restaurant } from "@/types";

interface CartConflictBannerProps {
  conflict: { item: MenuItem; restaurant: Restaurant } | null;
  onDismiss: () => void;
}

export function CartConflictBanner({
  conflict,
  onDismiss,
}: CartConflictBannerProps) {
  const cartRestaurantName = useAppStore((s) => s.cartRestaurantName);
  const replaceCartWithItem = useAppStore((s) => s.replaceCartWithItem);

  if (!conflict) return null;

  return (
    <Card className="border-amber-400 bg-amber-50">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm">
          <p className="font-semibold text-amber-950">Replace items in cart?</p>
          <p className="text-amber-900">
            Your cart currently has items from{" "}
            <strong>{cartRestaurantName}</strong>. Start a fresh cart with{" "}
            <strong>{conflict.item.name}</strong> from{" "}
            <strong>{conflict.restaurant.name}</strong>?
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onDismiss}
          >
            Keep Current Cart
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              replaceCartWithItem(conflict.item, conflict.restaurant);
              onDismiss();
            }}
          >
            Replace Cart
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
