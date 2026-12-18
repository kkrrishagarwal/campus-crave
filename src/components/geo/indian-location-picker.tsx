"use client";

import { useEffect, useState } from "react";
import { Globe, MapPin, Navigation, Search } from "lucide-react";
import { CampusMap } from "@/components/geo/campus-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { INDIA_PRESET_LOCATIONS } from "@/lib/geo/indian-cities";
import { useAppStore } from "@/store/use-app-store";
import type {
  GeoApiResponse,
  LocationRecord,
  MappingProviderName,
} from "@/types/geo";

export function IndianLocationPicker() {
  const selectedLocationRecord = useAppStore((s) => s.selectedLocationRecord);
  const setSelectedLocationRecord = useAppStore(
    (s) => s.setSelectedLocationRecord
  );
  const preferredProvider = useAppStore((s) => s.preferredProvider);
  const setPreferredProvider = useAppStore((s) => s.setPreferredProvider);

  const [addressQuery, setAddressQuery] = useState("");
  const [pincodeQuery, setPincodeQuery] = useState("");
  const [results, setResults] = useState<LocationRecord[]>([]);
  const [statusMeta, setStatusMeta] = useState<{
    isLive: boolean;
    provider: string;
    attribution: string;
    fallbackReason?: string;
    cached?: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);

  // Debounced address autocomplete (India-restricted)
  useEffect(() => {
    const q = addressQuery.trim();
    if (q.length < 3) return;
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q, provider: preferredProvider });
        if (pincodeQuery.trim().length === 6) params.set("pincode", pincodeQuery.trim());
        const res = await fetch(`/api/geo/search?${params.toString()}`);
        if (!res.ok) return;
        const payload = (await res.json()) as GeoApiResponse<LocationRecord[]>;
        setResults(payload.data ?? []);
        setStatusMeta({
          isLive: payload.isLive,
          provider: payload.provider,
          attribution: payload.attribution,
          fallbackReason: payload.fallbackReason,
          cached: payload.cached,
        });
      } catch {
        // ignore background autocomplete errors
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [addressQuery, pincodeQuery, preferredProvider]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!addressQuery.trim() && !pincodeQuery.trim()) {
      setError("Enter an Indian city/address or a 6-digit PIN code.");
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (addressQuery.trim()) params.set("q", addressQuery.trim());
      if (pincodeQuery.trim()) params.set("pincode", pincodeQuery.trim());
      params.set("provider", preferredProvider);

      const res = await fetch(`/api/geo/search?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Location search failed.");
        return;
      }

      const payload = json as GeoApiResponse<LocationRecord[]>;
      setResults(payload.data);
      setStatusMeta({
        isLive: payload.isLive,
        provider: payload.provider,
        attribution: payload.attribution,
        fallbackReason: payload.fallbackReason,
        cached: payload.cached,
      });
    } catch {
      setError("Unable to reach location search endpoint.");
    } finally {
      setLoading(false);
    }
  };

  const handleReverseGeocode = async (lat: number, lng: number) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        lat: String(lat),
        lng: String(lng),
        provider: preferredProvider,
      });
      const res = await fetch(`/api/geo/reverse?${params.toString()}`);
      const payload = (await res.json()) as GeoApiResponse<LocationRecord>;
      if (res.ok && payload.data) {
        setSelectedLocationRecord(payload.data);
        setStatusMeta({
          isLive: payload.isLive,
          provider: payload.provider,
          attribution: payload.attribution,
          fallbackReason: payload.fallbackReason,
          cached: payload.cached,
        });
      }
    } catch {
      setError("Reverse geocoding request failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5 text-primary" />
            Indian Delivery Location & Map
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <select
              aria-label="Mapping provider"
              value={preferredProvider}
              onChange={(e) =>
                setPreferredProvider(e.target.value as MappingProviderName)
              }
              className="h-8 rounded-md border border-input bg-background px-2 text-xs font-medium"
            >
              <option value="mappls">Mappls (India Preferred)</option>
              <option value="google">Google Maps Platform</option>
              <option value="osm">OpenStreetMap (Nominatim)</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowMap((prev) => !prev)}
            >
              {showMap ? "Hide Map" : "Map Pin Picker"}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Selected Location Summary */}
        <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">
                {selectedLocationRecord.city}
                {selectedLocationRecord.state
                  ? `, ${selectedLocationRecord.state}`
                  : ""}
              </span>
              {selectedLocationRecord.pincode ? (
                <Badge variant="secondary">
                  PIN {selectedLocationRecord.pincode}
                </Badge>
              ) : null}
              <Badge variant="outline">
                {selectedLocationRecord.lat.toFixed(4)},{" "}
                {selectedLocationRecord.lng.toFixed(4)}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {selectedLocationRecord.formattedAddress}
            </p>
          </div>

          <select
            aria-label="Select Indian city preset"
            value={
              INDIA_PRESET_LOCATIONS.some(
                (l) => l.id === selectedLocationRecord.id
              )
                ? selectedLocationRecord.id
                : ""
            }
            onChange={(e) => {
              const found = INDIA_PRESET_LOCATIONS.find(
                (l) => l.id === e.target.value
              );
              if (found) setSelectedLocationRecord(found);
            }}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
          >
            <option value="" disabled>
              Quick Indian Cities...
            </option>
            {INDIA_PRESET_LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.city}, {loc.state} ({loc.pincode})
              </option>
            ))}
          </select>
        </div>

        {/* Address & PIN Code Search */}
        <form onSubmit={handleSearch} className="grid gap-2 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search Indian address, area, or campus..."
              value={addressQuery}
              onChange={(e) => setAddressQuery(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Input
            placeholder="6-digit PIN (e.g. 560034)"
            value={pincodeQuery}
            maxLength={6}
            onChange={(e) => setPincodeQuery(e.target.value)}
            className="h-9"
          />
          <Button type="submit" size="sm" disabled={loading} className="h-9">
            {loading ? "Searching..." : "Find Location"}
          </Button>
        </form>

        {error ? <p className="text-xs text-destructive">{error}</p> : null}

        {statusMeta ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant={statusMeta.isLive ? "success" : "warning"}>
              {statusMeta.isLive
                ? `Live (${statusMeta.provider})`
                : "Preset Fallback"}
            </Badge>
            {statusMeta.cached ? <Badge variant="outline">Cached</Badge> : null}
            <span>{statusMeta.attribution}</span>
            {statusMeta.fallbackReason ? (
              <span>• {statusMeta.fallbackReason}</span>
            ) : null}
          </div>
        ) : null}

        {results.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Select a matching Indian location:
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {results.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    setSelectedLocationRecord(loc);
                    setResults([]);
                  }}
                  className="flex items-start gap-2 rounded-md border p-2.5 text-left text-xs hover:border-primary transition-colors"
                >
                  <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <div>
                    <p className="font-semibold">{loc.label}</p>
                    <p className="line-clamp-1 text-muted-foreground">
                      {loc.formattedAddress}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {showMap ? (
          <CampusMap
            lat={selectedLocationRecord.lat}
            lng={selectedLocationRecord.lng}
            label={selectedLocationRecord.label}
            onSelectCoordinates={handleReverseGeocode}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
