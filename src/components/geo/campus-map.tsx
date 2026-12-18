"use client";

import { MapPin } from "lucide-react";

interface CampusMapProps {
  lat: number;
  lng: number;
  label: string;
  onSelectCoordinates?: (lat: number, lng: number) => void;
}

export function CampusMap({
  lat,
  lng,
  label,
  onSelectCoordinates,
}: CampusMapProps) {
  const delta = 0.015;
  const bbox = `${(lng - delta).toFixed(4)},${(lat - delta).toFixed(4)},${(lng + delta).toFixed(4)},${(lat + delta).toFixed(4)}`;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`;

  const handlePadClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSelectCoordinates) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width - 0.5;
    const yRatio = 0.5 - (e.clientY - rect.top) / rect.height;
    const nextLat = Number((lat + yRatio * 0.02).toFixed(5));
    const nextLng = Number((lng + xRatio * 0.02).toFixed(5));
    onSelectCoordinates(nextLat, nextLng);
  };

  return (
    <div className="space-y-2">
      <div className="relative h-56 w-full overflow-hidden rounded-lg border bg-muted">
        <iframe
          title={`Map of ${label}`}
          src={osmEmbedUrl}
          className="h-full w-full border-0"
          loading="lazy"
        />
        {onSelectCoordinates ? (
          <div
            onClick={handlePadClick}
            role="button"
            tabIndex={0}
            aria-label="Click on map to adjust delivery pin coordinates"
            className="absolute inset-x-0 bottom-0 flex cursor-crosshair items-center justify-between bg-background/90 px-3 py-1.5 text-xs backdrop-blur"
          >
            <span className="inline-flex items-center gap-1 font-medium">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              Click here to shift pin & reverse-geocode ({lat.toFixed(4)},{" "}
              {lng.toFixed(4)})
            </span>
            <span className="text-muted-foreground">© OpenStreetMap</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
