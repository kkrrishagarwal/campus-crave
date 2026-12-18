import { notFound } from "next/navigation";
import { RestaurantDetailClient } from "@/components/restaurants/restaurant-detail-client";
import {
  fetchMenuByRestaurantId,
  fetchRestaurantById,
} from "@/lib/data/repository";

export default async function RestaurantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [restaurant, menuItems] = await Promise.all([
    fetchRestaurantById(id),
    fetchMenuByRestaurantId(id),
  ]);

  if (!restaurant) {
    notFound();
  }

  return (
    <RestaurantDetailClient restaurant={restaurant} menuItems={menuItems} />
  );
}
