import { SEED_MENU_ITEMS } from "@/lib/data/seed";
import type { MenuItem } from "@/types";
import type { RealRestaurantRecord } from "@/types/geo";

export interface MenuLayerResult {
  items: MenuItem[];
  menuSource: "demo" | "verified";
  isDemoPricing: boolean;
  disclaimer: string;
}

/**
 * Separate Menu Data Layer:
 * Mapping/discovery providers (Mappls, Google Places, OSM) do not supply
 * verified live restaurant menus or food prices. Until a verified POS/partner
 * menu source is integrated, menus are explicitly marked as demonstration data.
 */
export function getMenuForDemoRestaurant(restaurantId: string): MenuLayerResult {
  const items = SEED_MENU_ITEMS.filter((m) => m.restaurantId === restaurantId);
  return {
    items,
    menuSource: "demo",
    isDemoPricing: true,
    disclaimer:
      "Demonstration campus menu & pricing (not a verified live restaurant menu).",
  };
}

export function getMenuForRealRestaurant(
  restaurant: RealRestaurantRecord
): MenuLayerResult {
  // Map a sample of demonstration dishes to this restaurant's context
  // without ever claiming these prices are verified live restaurant prices.
  const sample = SEED_MENU_ITEMS.slice(0, 6).map((item, idx) => ({
    ...item,
    id: `${restaurant.id}-demo-item-${idx + 1}`,
    restaurantId: restaurant.id,
  }));

  return {
    items: sample,
    menuSource: "demo",
    isDemoPricing: true,
    disclaimer:
      "Verified live menu unavailable from mapping provider. Showing clearly labelled demonstration items and prices.",
  };
}
