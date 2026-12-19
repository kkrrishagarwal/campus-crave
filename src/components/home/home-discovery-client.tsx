"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, GraduationCap, MapPin, Search, Sparkles, Tag, X } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { IndianLocationPicker } from "@/components/geo/indian-location-picker";
import { NearbyRealRestaurants } from "@/components/geo/nearby-real-restaurants";
import { CartConflictBanner } from "@/components/restaurants/cart-conflict-banner";
import { CategoryStrip } from "@/components/restaurants/category-strip";
import { FoodItemCard } from "@/components/restaurants/food-item-card";
import { RestaurantCard } from "@/components/restaurants/restaurant-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { searchCatalog } from "@/lib/data/discovery";
import { formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";
import type {
  FoodCategory,
  MenuItem,
  PromoOffer,
  Restaurant,
} from "@/types";

interface HomeDiscoveryClientProps {
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  categories: FoodCategory[];
  offers: PromoOffer[];
  locations: string[];
}

export function HomeDiscoveryClient({
  restaurants,
  menuItems,
  categories,
  offers,
  locations,
}: HomeDiscoveryClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [conflict, setConflict] = useState<{
    item: MenuItem;
    restaurant: Restaurant;
  } | null>(null);

  const router = useRouter();
  const authUser = useAppStore((s) => s.authUser);
  const selectedCollege = useAppStore((s) => s.selectedCollege);
  const selectedCampus = useAppStore((s) => s.selectedCampus);
  const discoveryRadiusKm = useAppStore((s) => s.discoveryRadiusKm);
  const setDiscoveryRadiusKm = useAppStore((s) => s.setDiscoveryRadiusKm);
  const selectedLocation = useAppStore((s) => s.selectedLocation);

  useEffect(() => {
    if (authUser && !authUser.onboardingCompleted) {
      router.replace("/onboarding");
    }
  }, [authUser, router]);
  const setSelectedLocation = useAppStore((s) => s.setSelectedLocation);
  const appliedPromoCode = useAppStore((s) => s.appliedPromoCode);
  const setAppliedPromoCode = useAppStore((s) => s.setAppliedPromoCode);

  const restaurantMap = useMemo(
    () => new Map(restaurants.map((r) => [r.id, r])),
    [restaurants]
  );

  const searchResults = useMemo(
    () => searchCatalog(searchQuery, restaurants, menuItems),
    [searchQuery, restaurants, menuItems]
  );

  const isSearching = searchQuery.trim().length > 0;

  const popularRestaurants = useMemo(
    () => restaurants.filter((r) => r.isPopular).slice(0, 6),
    [restaurants]
  );

  const recommendedRestaurants = useMemo(
    () => restaurants.filter((r) => r.isRecommended).slice(0, 6),
    [restaurants]
  );

  const topRatedRestaurants = useMemo(
    () => [...restaurants].sort((a, b) => b.rating - a.rating).slice(0, 3),
    [restaurants]
  );

  const popularItems = useMemo(
    () => menuItems.filter((m) => m.isPopular).slice(0, 6),
    [menuItems]
  );

  const handleConflict = (item: MenuItem, restaurant: Restaurant) => {
    setConflict({ item, restaurant });
  };

  return (
    <div className="space-y-10">
      <section className="rounded-xl border bg-muted/30 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="gap-1.5">
                <GraduationCap className="h-3.5 w-3.5 text-primary" />
                Delivering near: {selectedCollege?.shortName ?? "Campus"}{selectedCampus ? ` — ${selectedCampus.campusName}` : ""}
              </Badge>
              <Link href="/onboarding">
                <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs">
                  Change College
                </Button>
              </Link>
              <select
                aria-label="Discovery radius"
                value={String(discoveryRadiusKm)}
                onChange={(e) => setDiscoveryRadiusKm(Number(e.target.value) as 1 | 3 | 5 | 10)}
                className="h-7 rounded border bg-background px-2 text-xs font-medium"
              >
                <option value="1">1 km radius</option>
                <option value="3">3 km radius</option>
                <option value="5">5 km radius</option>
                <option value="10">10 km radius</option>
              </select>
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              OROVA — What's the plan? OROVA tonight.
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              Discover real nearby Indian restaurants around your college campus, or explore Squad Pay and Batch Delivery with friends.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 shadow-sm">
            <MapPin className="h-4 w-4 shrink-0 text-primary" />
            <div className="flex flex-col">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Delivering to
              </span>
              <select
                aria-label="Delivery location"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="bg-transparent text-sm font-semibold focus:outline-none"
              >
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for Biryani, Maggi, Dosa, Chai, or restaurant names..."
              className="bg-background pl-9 pr-9"
            />
            {isSearching ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <Link
            href={
              isSearching
                ? `/restaurants?q=${encodeURIComponent(searchQuery)}`
                : "/restaurants"
            }
          >
            <Button className="w-full sm:w-auto gap-1.5">
              {isSearching ? "Filter Results" : "All Restaurants"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <IndianLocationPicker />

      <NearbyRealRestaurants />

      <CartConflictBanner
        conflict={conflict}
        onDismiss={() => setConflict(null)}
      />

      {isSearching ? (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">
              Search results for &ldquo;{searchQuery}&rdquo;
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSearchQuery("")}
            >
              Clear Search
            </Button>
          </div>

          {searchResults.restaurants.length === 0 &&
          searchResults.items.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching restaurants or dishes"
              description="Try searching for Biryani, Dosa, Maggi, Rolls, or a cuisine name."
            />
          ) : (
            <div className="space-y-8">
              {searchResults.restaurants.length > 0 ? (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">
                    Matching Restaurants ({searchResults.restaurants.length})
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {searchResults.restaurants.map((r) => (
                      <RestaurantCard key={r.id} restaurant={r} />
                    ))}
                  </div>
                </div>
              ) : null}

              {searchResults.items.length > 0 ? (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">
                    Matching Dishes ({searchResults.items.length})
                  </h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    {searchResults.items.slice(0, 8).map((dish) => {
                      const rest = restaurantMap.get(dish.restaurantId);
                      if (!rest) return null;
                      return (
                        <FoodItemCard
                          key={dish.id}
                          item={dish}
                          restaurant={rest}
                          showRestaurantLink
                          onRestaurantConflict={handleConflict}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </section>
      ) : null}

      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            What are you craving?
          </h2>
          <p className="text-sm text-muted-foreground">
            Browse across {categories.length} campus food categories
          </p>
        </div>
        <CategoryStrip categories={categories} />
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Campus Offers & Deals
            </h2>
            <p className="text-sm text-muted-foreground">
              Click an offer to select its promo code for checkout
            </p>
          </div>
          {appliedPromoCode ? (
            <Badge variant="success">Selected: {appliedPromoCode}</Badge>
          ) : null}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {offers.map((offer) => {
            const isSelected = appliedPromoCode === offer.code;
            return (
              <Card
                key={offer.id}
                className={
                  isSelected
                    ? "border-primary bg-primary/5"
                    : "hover:border-primary/50 transition-colors"
                }
              >
                <CardContent className="flex h-full flex-col justify-between gap-3 p-4">
                  <div className="space-y-1.5">
                    <Badge variant="secondary">{offer.badge}</Badge>
                    <h3 className="font-semibold text-sm">{offer.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      {offer.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t pt-2.5">
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-primary">
                      <Tag className="h-3 w-3" />
                      {offer.code}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant={isSelected ? "default" : "outline"}
                      onClick={() =>
                        setAppliedPromoCode(isSelected ? null : offer.code)
                      }
                    >
                      {isSelected ? "Applied" : "Apply"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Popular Dishes on Campus
            </h2>
            <p className="text-sm text-muted-foreground">
              Quick-add student favorites directly to your cart
            </p>
          </div>
          <Link href="/restaurants">
            <Button variant="ghost" className="gap-1">
              Explore menus <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {popularItems.map((dish) => {
            const rest = restaurantMap.get(dish.restaurantId);
            if (!rest) return null;
            return (
              <FoodItemCard
                key={dish.id}
                item={dish}
                restaurant={rest}
                showRestaurantLink
                onRestaurantConflict={handleConflict}
              />
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Popular Sample Kitchens (Demo)
            </h2>
            <p className="text-sm text-muted-foreground">
              Most ordered kitchens near {selectedLocation}
            </p>
          </div>
          <Link href="/restaurants">
            <Button variant="ghost" className="gap-1">
              See all <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {popularRestaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h2 className="text-2xl font-bold tracking-tight">
            Recommended Sample Kitchens (Demo)
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedRestaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Top-Rated Sample Kitchens (Demo)
            </h2>
            <p className="text-sm text-muted-foreground">
              Highest student ratings ({formatINR(110)}–{formatINR(420)} for two)
            </p>
          </div>
          <Link href="/restaurants?sort=rating_desc">
            <Button variant="ghost" className="gap-1">
              View top rated <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topRatedRestaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      </section>
    </div>
  );
}
