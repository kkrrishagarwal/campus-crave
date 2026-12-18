import { getServerGeoEnv } from "@/lib/env";
import { calculateDistanceKm } from "@/lib/geo/distance";
import type { MappingProvider } from "@/lib/geo/providers/types";
import type { LocationRecord, RealRestaurantRecord } from "@/types/geo";

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getMapplsAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const env = getServerGeoEnv();
  if (!env.MAPPLS_CLIENT_ID || !env.MAPPLS_CLIENT_SECRET) {
    throw new Error("Mappls OAuth credentials are not configured.");
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: env.MAPPLS_CLIENT_ID,
    client_secret: env.MAPPLS_CLIENT_SECRET,
  });

  const res = await fetch(
    "https://outpost.mappls.com/api/security/oauth/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(6000),
    }
  );

  if (!res.ok) {
    throw new Error(`Mappls OAuth error: ${res.status}`);
  }

  const json = (await res.json()) as {
    access_token: string;
    expires_in?: number;
  };
  cachedToken = {
    token: json.access_token,
    expiresAt: Date.now() + ((json.expires_in ?? 3600) - 60) * 1000,
  };
  return cachedToken.token;
}

export const mapplsProvider: MappingProvider = {
  name: "mappls",
  attribution: "Map data © Mappls (MapmyIndia)",

  isConfigured: () => {
    const env = getServerGeoEnv();
    return Boolean(
      (env.MAPPLS_CLIENT_ID && env.MAPPLS_CLIENT_SECRET) ||
        env.MAPPLS_REST_API_KEY
    );
  },

  async searchAddress(query, opts) {
    const token = await getMapplsAccessToken();
    const searchQuery = opts?.pincode
      ? `${query} ${opts.pincode}`.trim()
      : query;

    const url = new URL("https://atlas.mappls.com/api/places/search/json");
    url.searchParams.set("query", searchQuery);
    url.searchParams.set("region", "IND");
    url.searchParams.set("tokenizeAddress", "true");

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      throw new Error(`Mappls search failed: ${res.status}`);
    }

    const json = (await res.json()) as {
      suggestedLocations?: Array<{
        eLoc?: string;
        placeName?: string;
        placeAddress?: string;
        latitude?: number;
        longitude?: number;
        addressTokens?: {
          city?: string;
          state?: string;
          pincode?: string;
        };
      }>;
    };

    return (json.suggestedLocations ?? [])
      .filter((loc) => loc.latitude !== undefined && loc.longitude !== undefined)
      .slice(0, 8)
      .map((loc, idx) => ({
        id: `mappls-${loc.eLoc ?? idx}`,
        label: loc.placeName || loc.placeAddress || searchQuery,
        formattedAddress: loc.placeAddress || loc.placeName || searchQuery,
        city: loc.addressTokens?.city || opts?.city || "India",
        state: loc.addressTokens?.state || "",
        pincode: loc.addressTokens?.pincode || opts?.pincode || "",
        country: "India" as const,
        lat: Number(loc.latitude),
        lng: Number(loc.longitude),
        source: "mappls" as const,
        attribution: "Map data © Mappls (MapmyIndia)",
      }));
  },

  async reverseGeocode(lat, lng) {
    const env = getServerGeoEnv();
    if (!env.MAPPLS_REST_API_KEY) {
      throw new Error("MAPPLS_REST_API_KEY is not configured.");
    }

    const url = `https://apis.mappls.com/advancedmaps/v1/${env.MAPPLS_REST_API_KEY}/rev_geocode?lat=${lat}&lng=${lng}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) {
      throw new Error(`Mappls reverse geocode failed: ${res.status}`);
    }

    const json = (await res.json()) as {
      results?: Array<{
        formatted_address?: string;
        city?: string;
        state?: string;
        pincode?: string;
        locality?: string;
      }>;
    };
    const first = json.results?.[0];
    if (!first) return null;

    return {
      id: `mappls-rev-${lat.toFixed(4)}-${lng.toFixed(4)}`,
      label: first.locality || first.city || "Selected Location",
      formattedAddress:
        first.formatted_address ||
        `${first.city ?? ""}, ${first.state ?? ""} ${first.pincode ?? ""}`,
      city: first.city || "India",
      state: first.state || "",
      pincode: first.pincode || "",
      country: "India",
      lat,
      lng,
      source: "mappls",
      attribution: "Map data © Mappls (MapmyIndia)",
    };
  },

  async nearbyRestaurants(lat, lng, opts) {
    const token = await getMapplsAccessToken();
    const url = new URL("https://atlas.mappls.com/api/places/nearby/json");
    url.searchParams.set("keywords", opts?.query || "restaurant");
    url.searchParams.set("refLocation", `${lat},${lng}`);
    url.searchParams.set("radius", String(opts?.radiusMeters ?? 3000));

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) {
      throw new Error(`Mappls nearby failed: ${res.status}`);
    }

    const json = (await res.json()) as {
      suggestedLocations?: Array<{
        eLoc?: string;
        placeName?: string;
        placeAddress?: string;
        latitude?: number;
        longitude?: number;
        keywords?: string[];
      }>;
    };

    return (json.suggestedLocations ?? [])
      .filter((p) => p.latitude !== undefined && p.longitude !== undefined)
      .slice(0, 12)
      .map((p, idx) => {
        const pLat = Number(p.latitude);
        const pLng = Number(p.longitude);
        return {
          id: `live-mappls-${p.eLoc ?? idx}`,
          externalId: p.eLoc ?? String(idx),
          provider: "mappls" as const,
          name: p.placeName || "Local Restaurant",
          address: p.placeAddress || "India",
          city: "",
          state: "",
          lat: pLat,
          lng: pLng,
          distanceKm: calculateDistanceKm(lat, lng, pLat, pLng),
          cuisines: p.keywords?.slice(0, 3) ?? ["Indian"],
          attribution: "Map data © Mappls (MapmyIndia)",
          hasVerifiedMenu: false as const,
        };
      });
  },

  async getPlaceDetails(externalId) {
    const token = await getMapplsAccessToken();
    const url = `https://explore.mappls.com/apis/O2O/entity/${encodeURIComponent(externalId)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const p = (await res.json()) as {
      eLoc?: string;
      name?: string;
      address?: string;
      city?: string;
      state?: string;
      pincode?: string;
      latitude?: number;
      longitude?: number;
    };
    if (!p.name || p.latitude === undefined || p.longitude === undefined) {
      return null;
    }
    return {
      id: `live-mappls-${p.eLoc ?? externalId}`,
      externalId: p.eLoc ?? externalId,
      provider: "mappls",
      name: p.name,
      address: p.address || "India",
      city: p.city || "",
      state: p.state || "",
      pincode: p.pincode,
      lat: Number(p.latitude),
      lng: Number(p.longitude),
      cuisines: [],
      attribution: "Map data © Mappls (MapmyIndia)",
      hasVerifiedMenu: false,
    };
  },
};
