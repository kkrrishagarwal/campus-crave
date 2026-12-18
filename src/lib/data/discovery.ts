import type { MenuItem, PriceRangeTier, Restaurant } from "@/types";

export type SortOption =
  | "recommended"
  | "rating_desc"
  | "delivery_asc"
  | "price_asc"
  | "price_desc";

export interface RestaurantFilterOptions {
  query?: string;
  cuisine?: string;
  minRating?: number;
  vegOnly?: boolean;
  priceRange?: PriceRangeTier | "all";
  maxDeliveryTime?: number | null;
}

export function searchCatalog(
  query: string,
  restaurants: Restaurant[],
  menuItems: MenuItem[]
): {
  restaurants: Restaurant[];
  items: MenuItem[];
} {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { restaurants, items: [] };
  }

  const matchingItems = menuItems.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
  );

  const restaurantIdsFromItems = new Set(
    matchingItems.map((item) => item.restaurantId)
  );

  const matchingRestaurants = restaurants.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.campusZone.toLowerCase().includes(q) ||
      r.cuisine.some((c) => c.toLowerCase().includes(q)) ||
      restaurantIdsFromItems.has(r.id)
  );

  return {
    restaurants: matchingRestaurants,
    items: matchingItems,
  };
}

export function filterAndSortRestaurants(
  restaurants: Restaurant[],
  menuItems: MenuItem[],
  filters: RestaurantFilterOptions,
  sortBy: SortOption = "recommended"
): Restaurant[] {
  const q = (filters.query ?? "").trim().toLowerCase();
  const itemMatchedRestaurantIds = q
    ? new Set(
        menuItems
          .filter(
            (item) =>
              item.name.toLowerCase().includes(q) ||
              item.category.toLowerCase().includes(q)
          )
          .map((item) => item.restaurantId)
      )
    : null;

  const filtered = restaurants.filter((r) => {
    if (filters.vegOnly && !r.isVegOnly) return false;
    if (filters.minRating && r.rating < filters.minRating) return false;
    if (
      filters.priceRange &&
      filters.priceRange !== "all" &&
      r.priceRange !== filters.priceRange
    ) {
      return false;
    }
    if (
      filters.maxDeliveryTime &&
      r.deliveryTimeMinutes > filters.maxDeliveryTime
    ) {
      return false;
    }
    if (filters.cuisine && filters.cuisine !== "All") {
      const target = filters.cuisine.toLowerCase();
      const hasCuisine = r.cuisine.some((c) => c.toLowerCase() === target);
      if (!hasCuisine) return false;
    }
    if (q) {
      const matchesRest =
        r.name.toLowerCase().includes(q) ||
        r.campusZone.toLowerCase().includes(q) ||
        r.cuisine.some((c) => c.toLowerCase().includes(q));
      const matchesDish = itemMatchedRestaurantIds?.has(r.id) ?? false;
      if (!matchesRest && !matchesDish) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (sortBy) {
    case "rating_desc":
      sorted.sort((a, b) => b.rating - a.rating);
      break;
    case "delivery_asc":
      sorted.sort((a, b) => a.deliveryTimeMinutes - b.deliveryTimeMinutes);
      break;
    case "price_asc":
      sorted.sort((a, b) => a.priceForTwo - b.priceForTwo);
      break;
    case "price_desc":
      sorted.sort((a, b) => b.priceForTwo - a.priceForTwo);
      break;
    case "recommended":
    default:
      sorted.sort((a, b) => {
        const scoreA = (a.isRecommended ? 2 : 0) + (a.isPopular ? 1 : 0);
        const scoreB = (b.isRecommended ? 2 : 0) + (b.isPopular ? 1 : 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return b.rating - a.rating;
      });
      break;
  }

  return sorted;
}
