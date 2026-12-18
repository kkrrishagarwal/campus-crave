"use client";

import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { SafeImage } from "@/components/common/safe-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";
import type { MenuItem, Restaurant } from "@/types";

interface FoodItemCardProps {
  item: MenuItem;
  restaurant: Restaurant;
  showRestaurantLink?: boolean;
  onRestaurantConflict?: (item: MenuItem, restaurant: Restaurant) => void;
}

export function FoodItemCard({
  item,
  restaurant,
  showRestaurantLink = false,
  onRestaurantConflict,
}: FoodItemCardProps) {
  const cartItem = useAppStore((s) =>
    s.cart.find((c) => c.menuItem.id === item.id)
  );
  const addToCart = useAppStore((s) => s.addToCart);
  const updateQuantity = useAppStore((s) => s.updateQuantity);

  const handleAdd = () => {
    const result = addToCart(item, restaurant);
    if (result.conflict && onRestaurantConflict) {
      onRestaurantConflict(item, restaurant);
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <SafeImage src={item.image} alt={item.name} fallbackSubtitle={item.category} className="h-20 w-24 shrink-0 rounded-md object-cover bg-muted" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-block h-3 w-3 shrink-0 rounded-sm border ${
                  item.dietary === "veg"
                    ? "border-emerald-600 bg-emerald-500"
                    : "border-red-600 bg-red-500"
                }`}
                title={item.dietary === "veg" ? "Vegetarian" : "Non-Vegetarian"}
              />
              <h3 className="font-semibold leading-snug">{item.name}</h3>
              {item.isBestseller ? (
                <Badge variant="warning">Bestseller</Badge>
              ) : null}
            </div>
            {showRestaurantLink ? (
              <Link
                href={`/restaurants/${restaurant.id}`}
                className="inline-block text-xs font-medium text-primary hover:underline"
              >
                {restaurant.name} • {restaurant.deliveryTimeMinutes} mins
              </Link>
            ) : null}
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {item.description}
            </p>
            <p className="text-sm font-semibold">{formatINR(item.price)}</p>
          </div>
        </div>

        <div className="shrink-0 self-end sm:self-center">
          {!item.isAvailable ? (
            <Badge variant="outline">Unavailable</Badge>
          ) : cartItem ? (
            <div className="flex items-center gap-2 rounded-md border px-1.5 py-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => updateQuantity(item.id, cartItem.quantity - 1)}
                aria-label={`Decrease quantity of ${item.name}`}
              >
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <span className="min-w-[1.25rem] text-center text-sm font-semibold">
                {cartItem.quantity}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => updateQuantity(item.id, cartItem.quantity + 1)}
                aria-label={`Increase quantity of ${item.name}`}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <Button type="button" size="sm" onClick={handleAdd}>
              Add to Cart
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
