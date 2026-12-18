import { Suspense } from "react";
import { RestaurantListClient } from "@/components/restaurants/restaurant-list-client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchAllMenuItems,
  fetchCategories,
  fetchRestaurants,
} from "@/lib/data/repository";

export default async function RestaurantsPage() {
  const [restaurants, menuItems] = await Promise.all([
    fetchRestaurants(),
    fetchAllMenuItems(),
  ]);
  const categories = fetchCategories();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Campus Restaurants</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {restaurants.length} eateries & {menuItems.length} dishes across campus zones
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RestaurantListClient
          restaurants={restaurants}
          menuItems={menuItems}
          categories={categories}
        />
      </Suspense>
    </div>
  );
}
