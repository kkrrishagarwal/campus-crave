"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Store, X } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { CartConflictBanner } from "@/components/restaurants/cart-conflict-banner";
import { FoodItemCard } from "@/components/restaurants/food-item-card";
import { RestaurantCard } from "@/components/restaurants/restaurant-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  filterAndSortRestaurants,
  searchCatalog,
  type SortOption,
} from "@/lib/data/discovery";
import type {
  FoodCategory,
  MenuItem,
  PriceRangeTier,
  Restaurant,
} from "@/types";

interface RestaurantListClientProps {
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  categories: FoodCategory[];
}

export function RestaurantListClient({
  restaurants,
  menuItems,
  categories,
}: RestaurantListClientProps) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialCuisine = searchParams.get("cuisine") ?? "All";
  const initialSort = (searchParams.get("sort") as SortOption) ?? "recommended";

  const [query, setQuery] = useState(initialQuery);
  const [cuisine, setCuisine] = useState(initialCuisine);
  const [minRating, setMinRating] = useState<number>(0);
  const [vegOnly, setVegOnly] = useState(false);
  const [priceRange, setPriceRange] = useState<PriceRangeTier | "all">("all");
  const [maxDeliveryTime, setMaxDeliveryTime] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [conflict, setConflict] = useState<{
    item: MenuItem;
    restaurant: Restaurant;
  } | null>(null);

  const restaurantMap = useMemo(
    () => new Map(restaurants.map((r) => [r.id, r])),
    [restaurants]
  );

  const filteredRestaurants = useMemo(
    () =>
      filterAndSortRestaurants(
        restaurants,
        menuItems,
        {
          query,
          cuisine,
          minRating,
          vegOnly,
          priceRange,
          maxDeliveryTime,
        },
        sortBy
      ),
    [
      restaurants,
      menuItems,
      query,
      cuisine,
      minRating,
      vegOnly,
      priceRange,
      maxDeliveryTime,
      sortBy,
    ]
  );

  const matchingDishes = useMemo(() => {
    if (!query.trim()) return [];
    return searchCatalog(query, restaurants, menuItems).items.filter((d) =>
      vegOnly ? d.dietary === "veg" : true
    );
  }, [query, restaurants, menuItems, vegOnly]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    cuisine !== "All" ||
    minRating > 0 ||
    vegOnly ||
    priceRange !== "all" ||
    maxDeliveryTime !== null ||
    sortBy !== "recommended";

  const resetAll = () => {
    setQuery("");
    setCuisine("All");
    setMinRating(0);
    setVegOnly(false);
    setPriceRange("all");
    setMaxDeliveryTime(null);
    setSortBy("recommended");
  };

  return (
    <div className="space-y-6">
      {/* Search + Sort Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search restaurant names, dishes, or cuisines..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 pr-9"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-medium text-muted-foreground">
            Sort by:
          </label>
          <select
            aria-label="Sort restaurants"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="recommended">Recommended</option>
            <option value="rating_desc">Rating: High to Low</option>
            <option value="delivery_asc">Delivery Time: Fastest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            Filters
          </span>
          {hasActiveFilters ? (
            <Button type="button" variant="ghost" size="sm" onClick={resetAll}>
              Reset All
            </Button>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            aria-label="Filter by cuisine"
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="All">All Cuisines</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by rating"
            value={String(minRating)}
            onChange={(e) => setMinRating(Number(e.target.value))}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="0">Any Rating</option>
            <option value="4.2">Rating 4.2+</option>
            <option value="4.5">Rating 4.5+</option>
            <option value="4.7">Rating 4.7+</option>
          </select>

          <select
            aria-label="Filter by price range"
            value={priceRange}
            onChange={(e) =>
              setPriceRange(e.target.value as PriceRangeTier | "all")
            }
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All Price Ranges</option>
            <option value="budget">Budget (₹)</option>
            <option value="mid">Mid-Range (₹₹)</option>
            <option value="premium">Premium (₹₹₹)</option>
          </select>

          <select
            aria-label="Filter by delivery time"
            value={maxDeliveryTime === null ? "any" : String(maxDeliveryTime)}
            onChange={(e) =>
              setMaxDeliveryTime(
                e.target.value === "any" ? null : Number(e.target.value)
              )
            }
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="any">Any Delivery Time</option>
            <option value="20">Under 20 mins</option>
            <option value="25">Under 25 mins</option>
            <option value="30">Under 30 mins</option>
          </select>

          <Button
            type="button"
            variant={vegOnly ? "default" : "outline"}
            size="sm"
            className="h-9"
            onClick={() => setVegOnly((prev) => !prev)}
          >
            {vegOnly ? "Pure Veg: ON" : "Pure Veg Only"}
          </Button>
        </div>
      </div>

      <CartConflictBanner
        conflict={conflict}
        onDismiss={() => setConflict(null)}
      />

      {/* Result Count */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Showing <strong className="text-foreground">{filteredRestaurants.length}</strong>{" "}
          of {restaurants.length} campus restaurants
        </span>
        {cuisine !== "All" ? <Badge variant="secondary">{cuisine}</Badge> : null}
      </div>

      {/* Restaurant Grid */}
      {filteredRestaurants.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No matching restaurants"
          description="Try adjusting your cuisine, rating, price range, or delivery time filters."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRestaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      )}

      {/* Matching Dishes when Searching */}
      {matchingDishes.length > 0 ? (
        <section className="space-y-3 pt-4 border-t">
          <h2 className="text-xl font-bold">
            Matching Dishes ({matchingDishes.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {matchingDishes.slice(0, 8).map((dish) => {
              const rest = restaurantMap.get(dish.restaurantId);
              if (!rest) return null;
              return (
                <FoodItemCard
                  key={dish.id}
                  item={dish}
                  restaurant={rest}
                  showRestaurantLink
                  onRestaurantConflict={(item, r) =>
                    setConflict({ item, restaurant: r })
                  }
                />
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
