import { SafeImage } from "@/components/common/safe-image";
import Link from "next/link";
import { Clock, MapPin, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatINR } from "@/lib/utils";
import type { PriceRangeTier, Restaurant } from "@/types";

const PRICE_TIER_LABELS: Record<PriceRangeTier, string> = {
  budget: "₹",
  mid: "₹₹",
  premium: "₹₹₹",
};

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  return (
    <Link href={`/restaurants/${restaurant.id}`} className="block group">
      <Card className="h-full overflow-hidden transition-colors group-hover:border-primary/60">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
          <SafeImage src={restaurant.image} alt={restaurant.name} fallbackSubtitle={restaurant.cuisine.join(" • ")} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
          {restaurant.isVegOnly ? (
            <Badge
              variant="success"
              className="absolute left-3 top-3 shadow-sm"
            >
              Pure Veg
            </Badge>
          ) : null}
          <Badge
            variant="secondary"
            className="absolute right-3 top-3 gap-1 shadow-sm"
          >
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
            {restaurant.rating.toFixed(1)}
          </Badge>
        </div>

        <CardHeader className="pb-2">
          <CardTitle className="line-clamp-1 transition-colors group-hover:text-primary">
            {restaurant.name}
          </CardTitle>
          <CardDescription className="line-clamp-1">
            {restaurant.cuisine.join(" • ")}
          </CardDescription>
        </CardHeader>

        <CardContent className="pb-3">
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {restaurant.description}
          </p>
        </CardContent>

        <CardFooter className="justify-between border-t pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 font-medium text-foreground">
            <Clock className="h-3.5 w-3.5 text-primary" />
            {restaurant.deliveryTimeMinutes} mins
          </span>
          <span className="flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {restaurant.campusZone}
          </span>
          <span className="font-medium text-foreground">
            {PRICE_TIER_LABELS[restaurant.priceRange]} • {formatINR(restaurant.priceForTwo)} for 2
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
