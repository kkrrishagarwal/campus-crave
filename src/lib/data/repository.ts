import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  CAMPUS_LOCATIONS,
  SEED_CATEGORIES,
  SEED_MENU_ITEMS,
  SEED_OFFERS,
  SEED_RESTAURANTS,
} from "@/lib/data/seed";
import type {
  FoodCategory,
  MenuItem,
  Order,
  OrderStatus,
  PromoOffer,
  Restaurant,
} from "@/types";

export interface DataModeInfo {
  mode: "supabase" | "demo";
  label: string;
}

export function getDataModeInfo(): DataModeInfo {
  if (isSupabaseConfigured()) {
    return { mode: "supabase", label: "Supabase Connected" };
  }
  return { mode: "demo", label: "Demo Mode (Local Persistence)" };
}

export async function fetchRestaurants(): Promise<Restaurant[]> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select("*")
        .order("rating", { ascending: false });
      if (!error && data && data.length > 0) {
        return data as Restaurant[];
      }
    } catch (err) {
      console.warn("Supabase fetchRestaurants failed, falling back to seed:", err);
    }
  }
  return SEED_RESTAURANTS;
}

export async function fetchRestaurantById(
  id: string
): Promise<Restaurant | null> {
  const restaurants = await fetchRestaurants();
  return restaurants.find((r) => r.id === id) ?? null;
}

export async function fetchAllMenuItems(): Promise<MenuItem[]> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    try {
      const { data, error } = await supabase.from("menu_items").select("*");
      if (!error && data && data.length > 0) {
        return data as MenuItem[];
      }
    } catch (err) {
      console.warn("Supabase fetchAllMenuItems failed, falling back to seed:", err);
    }
  }
  return SEED_MENU_ITEMS;
}

export async function fetchMenuByRestaurantId(
  restaurantId: string
): Promise<MenuItem[]> {
  const all = await fetchAllMenuItems();
  return all.filter((item) => item.restaurantId === restaurantId);
}

export function fetchCategories(): FoodCategory[] {
  return SEED_CATEGORIES;
}

export function fetchPromoOffers(): PromoOffer[] {
  return SEED_OFFERS;
}

export function fetchCampusLocations(): string[] {
  return CAMPUS_LOCATIONS;
}

export async function persistOrder(order: Order): Promise<Order> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    try {
      const { error } = await supabase.from("orders").insert({
        id: order.id,
        restaurant_id: order.restaurantId,
        restaurant_name: order.restaurantName,
        items: order.items,
        subtotal: order.subtotal,
        delivery_fee: order.deliveryFee,
        platform_fee: order.platformFee,
        tax: order.tax,
        discount: order.discount,
        coupon_code: order.couponCode,
        total: order.total,
        status: order.status,
        payment_method: order.paymentMethod,
        payment_status: order.paymentStatus,
        delivery_address: order.deliveryAddress,
        created_at: order.createdAt,
        estimated_delivery_minutes: order.estimatedDeliveryMinutes,
      });
      if (error) {
        console.warn(
          "Supabase order insert failed, falling back to local state:",
          error.message
        );
      }
    } catch (err) {
      console.warn("Supabase order insert threw, continuing in local mode:", err);
    }
  }
  return order;
}

export async function persistOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    try {
      const { error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", orderId);
      if (error) {
        console.warn("Supabase order status update failed:", error.message);
      }
    } catch (err) {
      console.warn("Supabase order status update threw:", err);
    }
  }
}
