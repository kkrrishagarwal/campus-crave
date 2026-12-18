import { getServerGeoEnv } from "@/lib/env";
import { calculateDistanceKm } from "@/lib/geo/distance";
import type { MappingProvider } from "@/lib/geo/providers/types";
import type { LocationRecord, RealRestaurantRecord } from "@/types/geo";

export const googleProvider: MappingProvider = {
  name: "google",
  attribution: "Powered by Google Maps Platform",

  isConfigured: () => {
    const env = getServerGeoEnv();
    return Boolean(env.GOOGLE_MAPS_API_KEY);
  },

  async searchAddress(query, opts) {
    const env = getServerGeoEnv();
    if (!env.GOOGLE_MAPS_API_KEY) {
      throw new Error("GOOGLE_MAPS_API_KEY is not configured.");
    }

    const searchText = opts?.pincode ? `${query} ${opts.pincode}` : query;
    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("address", searchText);
    url.searchParams.set("components", "country:IN");
    url.searchParams.set("key", env.GOOGLE_MAPS_API_KEY);

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`Google Geocode error: ${res.status}`);

    const json = (await res.json()) as {
      status: string;
      results?: Array<{
        place_id: string;
        formatted_address: string;
        geometry: { location: { lat: number; lng: number } };
        address_components: Array<{ long_name: string; types: string[] }>;
      }>;
    };

    return (json.results ?? []).slice(0, 8).map((r): LocationRecord => {
      const findComp = (type: string) =>
        r.address_components.find((c) => c.types.includes(type))?.long_name ??
        "";
      const city = findComp("locality") || findComp("administrative_area_level_2");
      const state = findComp("administrative_area_level_1");
      const pincode = findComp("postal_code");

      return {
        id: `google-${r.place_id}`,
        label: city ? `${city}, ${state}` : r.formatted_address,
        formattedAddress: r.formatted_address,
        city: city || "India",
        state,
        pincode,
        country: "India",
        lat: r.geometry.location.lat,
        lng: r.geometry.location.lng,
        source: "google",
        attribution: "Powered by Google Maps Platform",
      };
    });
  },

  async reverseGeocode(lat, lng) {
    const env = getServerGeoEnv();
    if (!env.GOOGLE_MAPS_API_KEY) {
      throw new Error("GOOGLE_MAPS_API_KEY is not configured.");
    }

    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("latlng", `${lat},${lng}`);
    url.searchParams.set("key", env.GOOGLE_MAPS_API_KEY);

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`Google Reverse Geocode error: ${res.status}`);

    const json = (await res.json()) as {
      results?: Array<{
        place_id: string;
        formatted_address: string;
        address_components: Array<{ long_name: string; types: string[] }>;
      }>;
    };
    const first = json.results?.[0];
    if (!first) return null;

    const findComp = (type: string) =>
      first.address_components.find((c) => c.types.includes(type))?.long_name ??
      "";
    const city = findComp("locality") || findComp("administrative_area_level_2");
    const state = findComp("administrative_area_level_1");
    const pincode = findComp("postal_code");

    return {
      id: `google-rev-${first.place_id}`,
      label: city || "Selected Location",
      formattedAddress: first.formatted_address,
      city: city || "India",
      state,
      pincode,
      country: "India",
      lat,
      lng,
      source: "google",
      attribution: "Powered by Google Maps Platform",
    };
  },

  async nearbyRestaurants(lat, lng, opts) {
    const env = getServerGeoEnv();
    if (!env.GOOGLE_MAPS_API_KEY) {
      throw new Error("GOOGLE_MAPS_API_KEY is not configured.");
    }

    const url = new URL(
      "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
    );
    url.searchParams.set("location", `${lat},${lng}`);
    url.searchParams.set("radius", String(opts?.radiusMeters ?? 3000));
    url.searchParams.set("type", "restaurant");
    if (opts?.query) url.searchParams.set("keyword", opts.query);
    url.searchParams.set("key", env.GOOGLE_MAPS_API_KEY);

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) throw new Error(`Google Nearby error: ${res.status}`);

    const json = (await res.json()) as {
      results?: Array<{
        place_id: string;
        name: string;
        vicinity?: string;
        rating?: number;
        opening_hours?: { open_now?: boolean };
        geometry: { location: { lat: number; lng: number } };
      }>;
    };

    return (json.results ?? []).slice(0, 12).map((p): RealRestaurantRecord => ({
      id: `live-google-${p.place_id}`,
      externalId: p.place_id,
      provider: "google",
      name: p.name,
      address: p.vicinity ?? "India",
      city: "",
      state: "",
      lat: p.geometry.location.lat,
      lng: p.geometry.location.lng,
      distanceKm: calculateDistanceKm(
        lat,
        lng,
        p.geometry.location.lat,
        p.geometry.location.lng
      ),
      cuisines: ["Restaurant"],
      rating: p.rating,
      openingHours:
        p.opening_hours?.open_now === undefined
          ? undefined
          : p.opening_hours.open_now
          ? "Open now"
          : "Closed",
      attribution: "Powered by Google Maps Platform",
      hasVerifiedMenu: false,
    }));
  },

  async getPlaceDetails(externalId) {
    const env = getServerGeoEnv();
    if (!env.GOOGLE_MAPS_API_KEY) {
      throw new Error("GOOGLE_MAPS_API_KEY is not configured.");
    }
    const url = new URL("https://maps.googleapis.com/maps/api/place/details/json");
    url.searchParams.set("place_id", externalId);
    url.searchParams.set("fields", "place_id,name,formatted_address,geometry,rating,opening_hours");
    url.searchParams.set("key", env.GOOGLE_MAPS_API_KEY);
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      result?: {
        place_id: string;
        name: string;
        formatted_address?: string;
        rating?: number;
        opening_hours?: { open_now?: boolean };
        geometry?: { location: { lat: number; lng: number } };
      };
    };
    const r = json.result;
    if (!r || !r.geometry) return null;
    return {
      id: `live-google-${r.place_id}`,
      externalId: r.place_id,
      provider: "google",
      name: r.name,
      address: r.formatted_address ?? "India",
      city: "",
      state: "",
      lat: r.geometry.location.lat,
      lng: r.geometry.location.lng,
      cuisines: [],
      rating: r.rating,
      openingHours:
        r.opening_hours?.open_now === undefined
          ? undefined
          : r.opening_hours.open_now
          ? "Open now"
          : "Closed",
      attribution: "Powered by Google Maps Platform",
      hasVerifiedMenu: false,
    };
  },
};
