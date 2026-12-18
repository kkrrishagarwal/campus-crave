import { getServerGeoEnv } from "@/lib/env";
import { calculateDistanceKm } from "@/lib/geo/distance";
import type { MappingProvider } from "@/lib/geo/providers/types";
import type { LocationRecord, RealRestaurantRecord } from "@/types/geo";

export const osmProvider: MappingProvider = {
  name: "osm",
  attribution: "© OpenStreetMap contributors",

  isConfigured: () => true,

  async searchAddress(query, opts) {
    const env = getServerGeoEnv();
    const url = new URL("https://nominatim.openstreetmap.org/search");
    const q = opts?.pincode ? `${query} ${opts.pincode}`.trim() : query;
    url.searchParams.set("q", q);
    url.searchParams.set("countrycodes", "in");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "8");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": env.OSM_USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`Nominatim search failed: ${res.status}`);

    const json = (await res.json()) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state?: string;
        postcode?: string;
        suburb?: string;
      };
    }>;

    return json.map((item): LocationRecord => {
      const city =
        item.address?.city ||
        item.address?.town ||
        item.address?.village ||
        "India";
      const state = item.address?.state || "";
      const pincode = item.address?.postcode || opts?.pincode || "";
      const label = item.address?.suburb
        ? `${item.address.suburb}, ${city}`
        : city;

      return {
        id: `osm-${item.place_id}`,
        label,
        formattedAddress: item.display_name,
        city,
        state,
        pincode,
        country: "India",
        lat: Number(item.lat),
        lng: Number(item.lon),
        source: "osm",
        attribution: "© OpenStreetMap contributors",
      };
    });
  },

  async reverseGeocode(lat, lng) {
    const env = getServerGeoEnv();
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": env.OSM_USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`Nominatim reverse failed: ${res.status}`);

    const item = (await res.json()) as {
      place_id?: number;
      display_name?: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state?: string;
        postcode?: string;
        suburb?: string;
      };
    };
    if (!item.display_name) return null;

    const city =
      item.address?.city ||
      item.address?.town ||
      item.address?.village ||
      "India";
    return {
      id: `osm-rev-${item.place_id ?? Date.now()}`,
      label: item.address?.suburb ? `${item.address.suburb}, ${city}` : city,
      formattedAddress: item.display_name,
      city,
      state: item.address?.state || "",
      pincode: item.address?.postcode || "",
      country: "India",
      lat,
      lng,
      source: "osm",
      attribution: "© OpenStreetMap contributors",
    };
  },

  async nearbyRestaurants(lat, lng, opts) {
    const env = getServerGeoEnv();
    const radius = opts?.radiusMeters ?? 2500;
    const q = (opts?.query ?? "").trim().toLowerCase();

    // 1. Try Overpass API first
    try {
      const overpassQuery = `[out:json][timeout:8];(node["amenity"~"restaurant|cafe|fast_food"](around:${radius},${lat},${lng}););out body 20;`;
      const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: {
          "User-Agent": env.OSM_USER_AGENT,
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ data: overpassQuery }),
        signal: AbortSignal.timeout(7000),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          elements?: Array<{
            id: number;
            lat: number;
            lon: number;
            tags?: {
              name?: string;
              cuisine?: string;
              opening_hours?: string;
              "addr:street"?: string;
              "addr:city"?: string;
              "addr:postcode"?: string;
            };
          }>;
        };

        const mapped = (json.elements ?? [])
          .filter((el) => Boolean(el.tags?.name))
          .filter((el) => {
            if (!q) return true;
            const name = el.tags?.name?.toLowerCase() ?? "";
            const cuisine = el.tags?.cuisine?.toLowerCase() ?? "";
            return name.includes(q) || cuisine.includes(q);
          })
          .slice(0, 12)
          .map((el): RealRestaurantRecord => ({
            id: `live-osm-N${el.id}`,
            externalId: `N${el.id}`,
            provider: "osm",
            name: el.tags!.name!,
            address:
              [el.tags?.["addr:street"], el.tags?.["addr:city"]]
                .filter(Boolean)
                .join(", ") || "Address details unavailable",
            city: el.tags?.["addr:city"] ?? "",
            state: "",
            pincode: el.tags?.["addr:postcode"],
            lat: el.lat,
            lng: el.lon,
            distanceKm: calculateDistanceKm(lat, lng, el.lat, el.lon),
            cuisines: el.tags?.cuisine
              ? el.tags.cuisine.split(";").map((c) => c.trim())
              : [],
            openingHours: el.tags?.opening_hours,
            attribution: "© OpenStreetMap contributors",
            hasVerifiedMenu: false,
          }));

        if (mapped.length > 0) return mapped;
      }
    } catch {
      // Fall through to Nominatim bounded search
    }

    // 2. Fallback to Nominatim bounded viewbox search (still live OSM data!)
    const delta = 0.025;
    const url = new URL("https://nominatim.openstreetmap.org/search");
    const searchText = q ? `${q} restaurant` : "restaurant";
    url.searchParams.set("q", searchText);
    url.searchParams.set("countrycodes", "in");
    url.searchParams.set(
      "viewbox",
      `${(lng - delta).toFixed(4)},${(lat + delta).toFixed(4)},${(lng + delta).toFixed(4)},${(lat - delta).toFixed(4)}`
    );
    url.searchParams.set("bounded", "1");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("extratags", "1");
    url.searchParams.set("limit", "12");

    const nomRes = await fetch(url.toString(), {
      headers: {
        "User-Agent": env.OSM_USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(7000),
    });

    if (!nomRes.ok) {
      throw new Error(`Nominatim restaurant search failed: ${nomRes.status}`);
    }

    const items = (await nomRes.json()) as Array<{
      place_id: number;
      osm_type?: string;
      osm_id?: number;
      name?: string;
      display_name: string;
      lat: string;
      lon: string;
      address?: {
        city?: string;
        town?: string;
        state?: string;
        postcode?: string;
      };
      extratags?: {
        cuisine?: string;
        opening_hours?: string;
      };
    }>;

    return items
      .filter((i) => Boolean(i.name || i.display_name))
      .map((i): RealRestaurantRecord => {
        const prefix =
          i.osm_type === "way" ? "W" : i.osm_type === "relation" ? "R" : "N";
        const extId = i.osm_id ? `${prefix}${i.osm_id}` : `N${i.place_id}`;
        const rLat = Number(i.lat);
        const rLng = Number(i.lon);
        return {
          id: `live-osm-${extId}`,
          externalId: extId,
          provider: "osm",
          name: i.name || i.display_name.split(",")[0],
          address: i.display_name,
          city: i.address?.city || i.address?.town || "",
          state: i.address?.state || "",
          pincode: i.address?.postcode,
          lat: rLat,
          lng: rLng,
          distanceKm: calculateDistanceKm(lat, lng, rLat, rLng),
          cuisines: i.extratags?.cuisine
            ? i.extratags.cuisine.split(";").map((c) => c.trim())
            : [],
          openingHours: i.extratags?.opening_hours,
          attribution: "© OpenStreetMap contributors",
          hasVerifiedMenu: false,
        };
      });
  },

  async getPlaceDetails(externalId) {
    const env = getServerGeoEnv();
    const osmId = /^[NWR]\d+$/i.test(externalId)
      ? externalId.toUpperCase()
      : `N${externalId}`;

    const url = new URL("https://nominatim.openstreetmap.org/lookup");
    url.searchParams.set("osm_ids", osmId);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("extratags", "1");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": env.OSM_USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return null;
    const arr = (await res.json()) as Array<{
      name?: string;
      display_name: string;
      lat: string;
      lon: string;
      address?: {
        city?: string;
        town?: string;
        state?: string;
        postcode?: string;
      };
      extratags?: {
        cuisine?: string;
        opening_hours?: string;
      };
    }>;
    const item = arr[0];
    if (!item) return null;

    return {
      id: `live-osm-${osmId}`,
      externalId: osmId,
      provider: "osm",
      name: item.name || item.display_name.split(",")[0],
      address: item.display_name,
      city: item.address?.city || item.address?.town || "",
      state: item.address?.state || "",
      pincode: item.address?.postcode,
      lat: Number(item.lat),
      lng: Number(item.lon),
      cuisines: item.extratags?.cuisine
        ? item.extratags.cuisine.split(";").map((c) => c.trim())
        : [],
      openingHours: item.extratags?.opening_hours,
      attribution: "© OpenStreetMap contributors",
      hasVerifiedMenu: false,
    };
  },
};
