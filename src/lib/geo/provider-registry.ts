import { getServerGeoEnv } from "@/lib/env";
import { getCachedGeo, setCachedGeo } from "@/lib/geo/cache";
import {
  findNearestPresetLocation,
  searchPresetLocations,
} from "@/lib/geo/indian-cities";
import { googleProvider } from "@/lib/geo/providers/google";
import { mapplsProvider } from "@/lib/geo/providers/mappls";
import { osmProvider } from "@/lib/geo/providers/osm";
import type { MappingProvider } from "@/lib/geo/providers/types";
import type {
  GeoApiResponse,
  LocationRecord,
  MappingProviderName,
  RealRestaurantRecord,
} from "@/types/geo";

const PROVIDERS: Record<MappingProviderName, MappingProvider> = {
  mappls: mapplsProvider,
  google: googleProvider,
  osm: osmProvider,
};

export function resolveActiveProvider(
  preferred?: MappingProviderName
): { provider: MappingProvider; reason?: string } {
  const env = getServerGeoEnv();
  const target = preferred ?? env.MAPPING_PROVIDER;
  const candidate = PROVIDERS[target];

  if (candidate && candidate.isConfigured()) {
    return { provider: candidate };
  }

  if (mapplsProvider.isConfigured()) {
    return {
      provider: mapplsProvider,
      reason: `${target} credentials not configured; using Mappls.`,
    };
  }
  if (googleProvider.isConfigured()) {
    return {
      provider: googleProvider,
      reason: `${target} credentials not configured; using Google Maps.`,
    };
  }

  return {
    provider: osmProvider,
    reason: `${target} credentials not configured; falling back to OpenStreetMap.`,
  };
}

export async function searchIndianLocations(
  query: string,
  opts?: { pincode?: string; city?: string; provider?: MappingProviderName }
): Promise<GeoApiResponse<LocationRecord[]>> {
  const cacheKey = `search:${opts?.provider ?? "auto"}:${query}:${opts?.pincode ?? ""}`;
  const cached = getCachedGeo<GeoApiResponse<LocationRecord[]>>(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const { provider, reason } = resolveActiveProvider(opts?.provider);

  try {
    const results = await provider.searchAddress(query, opts);
    if (results.length > 0) {
      const response: GeoApiResponse<LocationRecord[]> = {
        data: results,
        provider: provider.name,
        isLive: true,
        fallbackUsed: false,
        fallbackReason: reason,
        cached: false,
        attribution: provider.attribution,
      };
      setCachedGeo(cacheKey, response);
      return response;
    }
  } catch (err) {
    const fallback = searchPresetLocations(query, opts?.pincode);
    return {
      data: fallback,
      provider: "preset-fallback",
      isLive: false,
      fallbackUsed: true,
      fallbackReason: `${provider.name} unavailable (${err instanceof Error ? err.message : "network error"}); using Indian city presets.`,
      cached: false,
      attribution: "CampusCrave Indian City Presets (Fallback)",
    };
  }

  const presetMatches = searchPresetLocations(query, opts?.pincode);
  return {
    data: presetMatches,
    provider: "preset-fallback",
    isLive: false,
    fallbackUsed: true,
    fallbackReason:
      reason ?? "No live results returned; using Indian city presets.",
    cached: false,
    attribution: "CampusCrave Indian City Presets (Fallback)",
  };
}

export async function reverseGeocodeIndianLocation(
  lat: number,
  lng: number,
  preferredProvider?: MappingProviderName
): Promise<GeoApiResponse<LocationRecord>> {
  const cacheKey = `rev:${preferredProvider ?? "auto"}:${lat.toFixed(4)}:${lng.toFixed(4)}`;
  const cached = getCachedGeo<GeoApiResponse<LocationRecord>>(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const { provider, reason } = resolveActiveProvider(preferredProvider);

  try {
    const result = await provider.reverseGeocode(lat, lng);
    if (result) {
      const response: GeoApiResponse<LocationRecord> = {
        data: result,
        provider: provider.name,
        isLive: true,
        fallbackUsed: false,
        fallbackReason: reason,
        cached: false,
        attribution: provider.attribution,
      };
      setCachedGeo(cacheKey, response);
      return response;
    }
  } catch (err) {
    const nearest = findNearestPresetLocation(lat, lng);
    return {
      data: { ...nearest, lat, lng },
      provider: "preset-fallback",
      isLive: false,
      fallbackUsed: true,
      fallbackReason: `${provider.name} reverse geocode failed (${err instanceof Error ? err.message : "network error"}); using nearest Indian city preset.`,
      cached: false,
      attribution: "CampusCrave Indian City Presets (Fallback)",
    };
  }

  const nearest = findNearestPresetLocation(lat, lng);
  return {
    data: { ...nearest, lat, lng },
    provider: "preset-fallback",
    isLive: false,
    fallbackUsed: true,
    fallbackReason:
      reason ?? "Reverse geocode returned empty; using nearest preset.",
    cached: false,
    attribution: "CampusCrave Indian City Presets (Fallback)",
  };
}

export async function discoverNearbyRealRestaurants(
  lat: number,
  lng: number,
  opts?: { query?: string; radiusMeters?: number; provider?: MappingProviderName }
): Promise<GeoApiResponse<RealRestaurantRecord[]>> {
  const cacheKey = `nearby:${opts?.provider ?? "auto"}:${lat.toFixed(3)}:${lng.toFixed(3)}:${opts?.query ?? ""}`;
  const cached = getCachedGeo<GeoApiResponse<RealRestaurantRecord[]>>(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const { provider, reason } = resolveActiveProvider(opts?.provider);

  try {
    const results = await provider.nearbyRestaurants(lat, lng, opts);
    const response: GeoApiResponse<RealRestaurantRecord[]> = {
      data: results,
      provider: provider.name,
      isLive: true,
      fallbackUsed: false,
      fallbackReason: reason,
      cached: false,
      attribution: provider.attribution,
    };
    setCachedGeo(cacheKey, response);
    return response;
  } catch (err) {
    return {
      data: [],
      provider: "preset-fallback",
      isLive: false,
      fallbackUsed: true,
      fallbackReason: `Live restaurant discovery failed (${err instanceof Error ? err.message : "network error"}). Showing demonstration restaurants below.`,
      cached: false,
      attribution: "Live provider unavailable — Demo fallback active",
    };
  }
}

export async function getRealRestaurantDetails(
  providerName: MappingProviderName,
  externalId: string
): Promise<GeoApiResponse<RealRestaurantRecord | null>> {
  const cacheKey = `place:${providerName}:${externalId}`;
  const cached = getCachedGeo<GeoApiResponse<RealRestaurantRecord | null>>(cacheKey);
  if (cached) return { ...cached, cached: true };

  const provider = PROVIDERS[providerName];
  if (!provider || !provider.isConfigured()) {
    return {
      data: null,
      provider: "preset-fallback",
      isLive: false,
      fallbackUsed: true,
      fallbackReason: `Provider ${providerName} is not configured.`,
      cached: false,
      attribution: "Unavailable",
    };
  }

  try {
    const details = await provider.getPlaceDetails(externalId);
    const response: GeoApiResponse<RealRestaurantRecord | null> = {
      data: details,
      provider: provider.name,
      isLive: Boolean(details),
      fallbackUsed: !details,
      cached: false,
      attribution: provider.attribution,
    };
    if (details) setCachedGeo(cacheKey, response);
    return response;
  } catch (err) {
    return {
      data: null,
      provider: "preset-fallback",
      isLive: false,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : "Place lookup failed",
      cached: false,
      attribution: provider.attribution,
    };
  }
}
