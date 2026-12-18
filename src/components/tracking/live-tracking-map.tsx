"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { RouteCoordinate, RoutePlan } from "@/types";

export interface LiveTrackingMapProps {
  restaurantName: string;
  restaurantCoords: RouteCoordinate;
  customerLabel: string;
  customerCoords: RouteCoordinate;
  riderCoords: RouteCoordinate;
  bearingDeg: number;
  route: RoutePlan;
  showRider: boolean;
}

const LeafletTrackingMap = dynamic(
  () =>
    import("@/components/tracking/leaflet-tracking-map").then(
      (m) => m.LeafletTrackingMap
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-80 w-full rounded-xl" />,
  }
);

export function LiveTrackingMap(props: LiveTrackingMapProps) {
  return <LeafletTrackingMap {...props} />;
}
