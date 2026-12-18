import { HomeDiscoveryClient } from "@/components/home/home-discovery-client";
import {
  fetchAllMenuItems,
  fetchCampusLocations,
  fetchCategories,
  fetchPromoOffers,
  fetchRestaurants,
} from "@/lib/data/repository";

export default async function HomePage() {
  const [restaurants, menuItems] = await Promise.all([
    fetchRestaurants(),
    fetchAllMenuItems(),
  ]);
  const categories = fetchCategories();
  const offers = fetchPromoOffers();
  const locations = fetchCampusLocations();

  return (
    <HomeDiscoveryClient
      restaurants={restaurants}
      menuItems={menuItems}
      categories={categories}
      offers={offers}
      locations={locations}
    />
  );
}
