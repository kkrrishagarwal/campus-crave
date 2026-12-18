"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Search, ShoppingBag, Star, Users } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { SafeImage } from "@/components/common/safe-image";
import { CartConflictBanner } from "@/components/restaurants/cart-conflict-banner";
import { FoodItemCard } from "@/components/restaurants/food-item-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";
import type { MenuItem, Restaurant } from "@/types";

interface RestaurantDetailClientProps {
  restaurant: Restaurant;
  menuItems: MenuItem[];
}

export function RestaurantDetailClient({
  restaurant,
  menuItems,
}: RestaurantDetailClientProps) {
  const [conflict, setConflict] = useState<{
    item: MenuItem;
    restaurant: Restaurant;
  } | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [vegOnly, setVegOnly] = useState(false);
  const [dishSearch, setDishSearch] = useState("");

  const cart = useAppStore((s) => s.cart);
  const cartRestaurantName = useAppStore((s) => s.cartRestaurantName);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(menuItems.map((m) => m.category)));
    return ["All", ...unique];
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (vegOnly && item.dietary !== "veg") return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, vegOnly, dishSearch]);

  const groupedMenu = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.menuItem.price * item.quantity,
    0
  );

  return (
    <div className="space-y-6 pb-24">
      <Link
        href="/restaurants"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Restaurants
      </Link>

      {/* Restaurant Info Header */}
      <Card className="overflow-hidden">
        <div className="grid md:grid-cols-3">
          <div className="aspect-[16/10] md:aspect-auto bg-muted">
            <SafeImage src={restaurant.image} alt={restaurant.name} fallbackSubtitle={restaurant.cuisine.join(" • ")} className="h-full w-full object-cover" />
          </div>
          <CardContent className="p-6 md:col-span-2">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold">{restaurant.name}</h1>
                  {restaurant.isVegOnly ? (
                    <Badge variant="success">Pure Veg</Badge>
                  ) : null}
                </div>
                <p className="text-sm text-muted-foreground">
                  {restaurant.cuisine.join(" • ")}
                </p>
                <p className="text-sm">{restaurant.description}</p>
              </div>
              <Badge variant="success" className="shrink-0 gap-1 px-3 py-1 text-sm">
                <Star className="h-3.5 w-3.5 fill-current" />
                {restaurant.rating.toFixed(1)} ({restaurant.reviewCount})
              </Badge>
            </div>

            <Separator className="my-4" />

            <div className="flex flex-wrap gap-5 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                {restaurant.deliveryTimeMinutes} mins delivery
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {restaurant.campusZone}
              </span>
              <span>{formatINR(restaurant.priceForTwo)} for two</span>
              <span>Delivery Fee: {formatINR(restaurant.deliveryFee)}</span>
              <span>Min Order: {formatINR(restaurant.minOrder)}</span>
              <Link href={`/squad?restaurantId=${restaurant.id}`} className="ml-auto">
                <Button type="button" size="sm" variant="secondary" className="gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Start Squad Pay
                </Button>
              </Link>
            </div>
          </CardContent>
        </div>
      </Card>

      <CartConflictBanner
        conflict={conflict}
        onDismiss={() => setConflict(null)}
      />

      {/* Menu Category Tabs & Dish Filter */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search in menu..."
              value={dishSearch}
              onChange={(e) => setDishSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          {!restaurant.isVegOnly ? (
            <Button
              type="button"
              size="sm"
              variant={vegOnly ? "default" : "outline"}
              onClick={() => setVegOnly((prev) => !prev)}
            >
              {vegOnly ? "Veg Only: ON" : "Veg Only"}
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Button
              key={cat}
              type="button"
              size="sm"
              variant={selectedCategory === cat ? "default" : "outline"}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Menu Sections */}
      {groupedMenu.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No dishes match your menu filter"
          description="Try selecting All categories or clearing your menu search."
        />
      ) : (
        <div className="space-y-8">
          {groupedMenu.map(([category, items]) => (
            <section key={category} className="space-y-3">
              <h2 className="text-xl font-semibold">
                {category} ({items.length})
              </h2>
              <div className="space-y-3">
                {items.map((item) => (
                  <FoodItemCard
                    key={item.id}
                    item={item}
                    restaurant={restaurant}
                    onRestaurantConflict={(conflictItem, r) =>
                      setConflict({ item: conflictItem, restaurant: r })
                    }
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Sticky Bottom Cart Bar */}
      {cartItemCount > 0 ? (
        <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2">
          <Card className="border-primary bg-primary text-primary-foreground shadow-lg">
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-sm font-semibold">
                  {cartItemCount} {cartItemCount === 1 ? "item" : "items"} in cart
                </p>
                <p className="text-xs opacity-90">
                  Subtotal {formatINR(cartSubtotal)} • {cartRestaurantName}
                </p>
              </div>
              <Link href="/cart">
                <Button variant="secondary" size="sm" className="gap-1.5">
                  <ShoppingBag className="h-4 w-4" />
                  View Cart
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
