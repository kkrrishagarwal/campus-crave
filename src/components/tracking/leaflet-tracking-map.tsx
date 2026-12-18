"use client";

import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { AlertCircle, Navigation } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { env } from "@/lib/env";
import type { RouteCoordinate, RoutePlan } from "@/types";

interface LiveTrackingMapProps {
  restaurantName: string;
  restaurantCoords: RouteCoordinate;
  customerLabel: string;
  customerCoords: RouteCoordinate;
  riderCoords: RouteCoordinate;
  bearingDeg: number;
  route: RoutePlan;
  showRider: boolean;
}

function FitBoundsController({
  points,
}: {
  points: RouteCoordinate[];
}) {
  const map = useMap();

  useEffect(() => {
    if (points.length < 2) return;
    const bounds = L.latLngBounds(
      points.map((p) => [p.lat, p.lng] as [number, number])
    );
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
  }, [map, points]);

  return null;
}

function createPinIcon(color: string, label: string) {
  return L.divIcon({
    className: "campus-crave-map-pin",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);color:#fff;font-size:11px;font-weight:700;">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function createRiderIcon(bearingDeg: number) {
  return L.divIcon({
    className: "campus-crave-rider-pin",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:rgba(14,165,233,0.22);border:2px solid #0284c7;box-shadow:0 2px 8px rgba(0,0,0,0.35);">
      <svg width="18" height="18" viewBox="0 0 24 24" style="transform:rotate(${Math.round(bearingDeg)}deg);transition:transform 300ms linear;">
        <polygon points="12,2 19,20 12,16 5,20" fill="#0284c7" stroke="#ffffff" stroke-width="1.5"/>
      </svg>
    </div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

export function LeafletTrackingMap({
  restaurantName,
  restaurantCoords,
  customerLabel,
  customerCoords,
  riderCoords,
  bearingDeg,
  route,
  showRider,
}: LiveTrackingMapProps) {
  const [tileError, setTileError] = useState(false);

  const boundsPoints = useMemo(
    () => [restaurantCoords, customerCoords, ...route.points],
    [restaurantCoords, customerCoords, route.points]
  );

  const polylinePositions = useMemo(
    () => route.points.map((p) => [p.lat, p.lng] as [number, number]),
    [route.points]
  );

  const restaurantIcon = useMemo(() => createPinIcon("#ea580c", "R"), []);
  const customerIcon = useMemo(() => createPinIcon("#10b981", "C"), []);
  const riderIcon = useMemo(() => createRiderIcon(bearingDeg), [bearingDeg]);

  const center: [number, number] = [
    (restaurantCoords.lat + customerCoords.lat) / 2,
    (restaurantCoords.lng + customerCoords.lng) / 2,
  ];

  return (
    <div className="overflow-hidden rounded-xl border bg-background">
      {/* Top Route Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={route.isLiveRoute ? "success" : "warning"}>
            {route.isLiveRoute
              ? `Live Road Route (${route.provider.toUpperCase()})`
              : "Fallback Simulated Route"}
          </Badge>
          <span className="font-medium">
            {route.distanceKm} km • ~{route.durationMinutes} min road trip
          </span>
        </div>
        <span className="text-[11px] text-muted-foreground">
          {route.attribution}
        </span>
      </div>

      {tileError ? (
        <div className="flex items-center gap-2 border-b bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Map tiles failed to load (network/tile server unavailable). Markers
            and route geometry remain active.
          </span>
        </div>
      ) : null}

      {/* Real Interactive Leaflet OpenStreetMap */}
      <div className="relative h-72 w-full sm:h-80 z-0">
        <MapContainer
          center={center}
          zoom={14}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            url={env.NEXT_PUBLIC_OSM_TILE_URL}
            attribution="&copy; OpenStreetMap contributors"
            eventHandlers={{
              tileerror: () => setTileError(true),
            }}
          />

          <FitBoundsController points={boundsPoints} />

          <Polyline
            positions={polylinePositions}
            pathOptions={{
              color: route.isLiveRoute ? "#ea580c" : "#d97706",
              weight: 5,
              opacity: 0.85,
              dashArray: route.isLiveRoute ? undefined : "8 8",
            }}
          />

          <Marker
            position={[restaurantCoords.lat, restaurantCoords.lng]}
            icon={restaurantIcon}
          >
            <Popup>
              <strong>{restaurantName}</strong>
              <br />
              Restaurant Kitchen ({restaurantCoords.lat.toFixed(4)},{" "}
              {restaurantCoords.lng.toFixed(4)})
            </Popup>
          </Marker>

          <Marker
            position={[customerCoords.lat, customerCoords.lng]}
            icon={customerIcon}
          >
            <Popup>
              <strong>{customerLabel}</strong>
              <br />
              Delivery Destination ({customerCoords.lat.toFixed(4)},{" "}
              {customerCoords.lng.toFixed(4)})
            </Popup>
          </Marker>

          {showRider ? (
            <Marker
              position={[riderCoords.lat, riderCoords.lng]}
              icon={riderIcon}
            >
              <Popup>
                <strong>Simulated Delivery Partner</strong>
                <br />
                {riderCoords.lat.toFixed(5)}, {riderCoords.lng.toFixed(5)}
              </Popup>
            </Marker>
          ) : null}
        </MapContainer>
      </div>

      {/* Legend & Attribution Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-600" />
            Restaurant
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Customer
          </span>
          {showRider ? (
            <span className="inline-flex items-center gap-1.5">
              <Navigation className="h-3 w-3 text-sky-600" />
              Simulated Rider ({riderCoords.lat.toFixed(4)},{" "}
              {riderCoords.lng.toFixed(4)})
            </span>
          ) : null}
        </div>
        <span>© OpenStreetMap contributors</span>
      </div>

      {route.fallbackReason ? (
        <div className="border-t bg-amber-50/60 px-3 py-1.5 text-[11px] text-amber-900">
          {route.fallbackReason}
        </div>
      ) : null}
    </div>
  );
}
