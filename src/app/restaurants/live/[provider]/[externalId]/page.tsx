"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Star } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { CampusMap } from "@/components/geo/campus-map";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { getMenuForRealRestaurant } from "@/lib/data/menu-layer";
import { formatINR } from "@/lib/utils";
import type { GeoApiResponse, RealRestaurantRecord } from "@/types/geo";

export default function RealRestaurantDetailPage({
  params,
}: {
  params: Promise<{ provider: string; externalId: string }>;
}) {
  const { provider, externalId } = use(params);
  const [restaurant, setRestaurant] = useState<RealRestaurantRecord | null>(
    null
  );
  const [attribution, setAttribution] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(
      `/api/geo/place/${encodeURIComponent(provider)}/${encodeURIComponent(externalId)}`
    )
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error ?? "Failed to load real restaurant.");
        }
        return json as GeoApiResponse<RealRestaurantRecord>;
      })
      .then((payload) => {
        if (!active) return;
        setRestaurant(payload.data);
        setAttribution(payload.attribution);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load restaurant."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [provider, externalId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discovery
        </Link>
        <ErrorState
          title="Real restaurant details unavailable"
          message={error ?? "Provider did not return details for this place ID."}
        />
      </div>
    );
  }

  const demoMenu = getMenuForRealRestaurant(restaurant);

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Discovery
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success">Live Place Record ({restaurant.provider})</Badge>
                <Badge variant="outline">ID: {restaurant.externalId}</Badge>
              </div>
              <CardTitle className="text-2xl pt-1">{restaurant.name}</CardTitle>
            </div>
            {restaurant.rating !== undefined ? (
              <Badge variant="success" className="gap-1">
                <Star className="h-3.5 w-3.5 fill-current" />
                {restaurant.rating}
              </Badge>
            ) : (
              <Badge variant="outline">Rating unavailable</Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4 text-sm">
          <p className="flex items-start gap-2 text-muted-foreground">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>{restaurant.address}</span>
          </p>

          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span>
              Coordinates:{" "}
              <strong className="text-foreground">
                {restaurant.lat.toFixed(5)}, {restaurant.lng.toFixed(5)}
              </strong>
            </span>
            <span>
              Cuisines:{" "}
              <strong className="text-foreground">
                {restaurant.cuisines.length > 0
                  ? restaurant.cuisines.join(", ")
                  : "Unavailable"}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Opening hours: {restaurant.openingHours ?? "Unavailable"}
            </span>
            <span>
              Photo: {restaurant.imageUrl ? "Available" : "Unavailable from provider"}
            </span>
          </div>

          <CampusMap
            lat={restaurant.lat}
            lng={restaurant.lng}
            label={restaurant.name}
          />

          <p className="text-xs text-muted-foreground">{attribution}</p>
        </CardContent>
      </Card>

      <Separator />

      {/* Clearly Labelled Sample / Demonstration Menu */}
      <Card className="border-amber-400 bg-amber-50/40">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-lg">
              Sample Demonstration Menu
            </CardTitle>
            <Badge variant="warning">Demo / Sample Data Only</Badge>
          </div>
          <p className="text-xs text-amber-900">{demoMenu.disclaimer}</p>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {demoMenu.items.map((dish) => (
            <div
              key={dish.id}
              className="flex items-center justify-between rounded-md border bg-background p-3 text-sm"
            >
              <div>
                <p className="font-medium">{dish.name}</p>
                <p className="text-xs text-muted-foreground">{dish.category}</p>
              </div>
              <span className="font-semibold">
                {formatINR(dish.price)} (Demo)
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
