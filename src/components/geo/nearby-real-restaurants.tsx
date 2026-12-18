"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, Clock, MapPin, Navigation, Search, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/store/use-app-store";
import type { GeoApiResponse, RealRestaurantRecord } from "@/types/geo";

export function NearbyRealRestaurants() {
  const selectedLocationRecord = useAppStore((s) => s.selectedLocationRecord);
  const selectedCollege = useAppStore((s) => s.selectedCollege);
  const discoveryRadiusKm = useAppStore((s) => s.discoveryRadiusKm);
  const preferredProvider = useAppStore((s) => s.preferredProvider);

  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"distance" | "rating">("distance");
  const [restaurants, setRestaurants] = useState<RealRestaurantRecord[]>([]);
  const [meta, setMeta] = useState<{
    isLive: boolean;
    provider: string;
    attribution: string;
    fallbackReason?: string;
    cached?: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const loadRestaurants = (q: string) => {
    setLoading(true);
    const params = new URLSearchParams({
      lat: String(selectedLocationRecord.lat),
      lng: String(selectedLocationRecord.lng),
      radius: String(discoveryRadiusKm * 1000),
      provider: preferredProvider,
    });
    if (q.trim()) params.set("q", q.trim());

    fetch(`/api/geo/restaurants?${params.toString()}`)
      .then((res) => res.json())
      .then((payload: GeoApiResponse<RealRestaurantRecord[]>) => {
        setRestaurants(payload.data ?? []);
        setMeta({
          isLive: payload.isLive,
          provider: payload.provider,
          attribution: payload.attribution,
          fallbackReason: payload.fallbackReason,
          cached: payload.cached,
        });
      })
      .catch(() => {
        setRestaurants([]);
        setMeta({
          isLive: false,
          provider: "preset-fallback",
          attribution: "Network unavailable — Demo fallback active",
          fallbackReason: "Could not load nearby real restaurants.",
        });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadRestaurants("");
  }, [
    selectedLocationRecord.lat,
    selectedLocationRecord.lng,
    discoveryRadiusKm,
    preferredProvider,
  ]);

  const sortedRestaurants = useMemo(() => {
    const copy = [...restaurants];
    if (sortBy === "rating") {
      copy.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    } else {
      copy.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    }
    return copy;
  }, [restaurants, sortBy]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Nearby Restaurants near{" "}
            {selectedCollege?.shortName ?? selectedLocationRecord.city}
          </h2>
          <p className="text-sm text-muted-foreground">
            Within {discoveryRadiusKm} km of {selectedLocationRecord.lat.toFixed(4)},{" "}
            {selectedLocationRecord.lng.toFixed(4)} • Only provider-verified
            fields shown
          </p>
        </div>
        {meta ? (
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={meta.isLive ? "success" : "warning"}>
              {meta.isLive
                ? `Live Data (${meta.provider})`
                : "Demo Fallback Mode"}
            </Badge>
            {meta.cached ? <Badge variant="outline">Cached</Badge> : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadRestaurants(query);
          }}
          className="flex gap-2 flex-1 max-w-md"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search real nearby restaurants (e.g. biryani, cafe)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button type="submit" size="sm" className="h-9">
            Search
          </Button>
        </form>

        <select
          aria-label="Sort nearby restaurants"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "distance" | "rating")}
          className="h-9 rounded-md border border-input bg-background px-3 text-xs font-medium"
        >
          <option value="distance">Sort: Nearest to Campus</option>
          <option value="rating">Sort: Highest Rating</option>
        </select>
      </div>

      {meta?.fallbackReason ? (
        <div className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p>{meta.fallbackReason}</p>
            <p className="mt-0.5">{meta.attribution}</p>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : sortedRestaurants.length === 0 ? (
        <Card>
          <CardContent className="p-5 text-sm text-muted-foreground">
            No live nearby restaurants returned within {discoveryRadiusKm} km.
            Try increasing the discovery radius or check CampusCrave
            demonstration restaurants below.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedRestaurants.map((rest) => (
            <Link
              key={rest.id}
              href={`/restaurants/live/${rest.provider}/${encodeURIComponent(rest.externalId)}`}
              className="block group"
            >
              <Card className="h-full transition-colors group-hover:border-primary/60">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base group-hover:text-primary transition-colors">
                      {rest.name}
                    </CardTitle>
                    {rest.rating !== undefined ? (
                      <Badge variant="success" className="gap-1 shrink-0">
                        <Star className="h-3 w-3 fill-current" />
                        {rest.rating}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        Rating N/A
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {rest.cuisines.length > 0
                      ? rest.cuisines.join(" • ")
                      : "Cuisine unavailable"}
                  </p>
                </CardHeader>
                <CardContent className="space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-start gap-1">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span className="line-clamp-2">{rest.address}</span>
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                      <Navigation className="h-3 w-3 text-primary" />
                      {rest.distanceKm ?? "—"} km from campus
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {rest.openingHours ?? "Hours N/A"}
                    </span>
                  </div>
                  <p className="pt-1 text-[10px]">
                    ID: {rest.externalId} • {rest.attribution}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
