import { getServerGeoEnv } from "@/lib/env";
import { getCachedGeo, setCachedGeo } from "@/lib/geo/cache";
import { calculateDistanceKm } from "@/lib/geo/distance";
import type { RouteCoordinate, RoutePlan } from "@/types";

function decodeGooglePolyline(encoded: string): RouteCoordinate[] {
  const points: RouteCoordinate[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

export function buildSimulatedRoadGridRoute(
  origin: RouteCoordinate,
  dest: RouteCoordinate,
  reason: string
): RoutePlan {
  // Construct a multi-segment road-grid style path (not a raw 2-point straight line)
  const dLat = dest.lat - origin.lat;
  const dLng = dest.lng - origin.lng;
  const points: RouteCoordinate[] = [
    origin,
    { lat: origin.lat + dLat * 0.25, lng: origin.lng },
    { lat: origin.lat + dLat * 0.25, lng: origin.lng + dLng * 0.55 },
    { lat: origin.lat + dLat * 0.72, lng: origin.lng + dLng * 0.55 },
    { lat: origin.lat + dLat * 0.72, lng: dest.lng },
    dest,
  ];

  let totalKm = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    totalKm += calculateDistanceKm(
      points[i].lat,
      points[i].lng,
      points[i + 1].lat,
      points[i + 1].lng
    );
  }
  const distanceKm = Math.max(0.4, Math.round(totalKm * 10) / 10);
  const durationMinutes = Math.max(4, Math.round(distanceKm * 4.5));

  return {
    provider: "simulated-fallback",
    isLiveRoute: false,
    fallbackUsed: true,
    fallbackReason: reason,
    attribution: "Simulated road-grid fallback route (live routing unavailable)",
    points,
    distanceKm,
    durationMinutes,
    instructions: [
      "Depart from restaurant kitchen onto main campus road",
      "Turn onto connecting hostel block avenue",
      "Continue straight past academic intersection",
      "Arrive at customer hostel / delivery gate",
    ],
  };
}

async function fetchMapplsRoute(
  origin: RouteCoordinate,
  dest: RouteCoordinate
): Promise<RoutePlan> {
  const env = getServerGeoEnv();
  if (!env.MAPPLS_REST_API_KEY) {
    throw new Error("MAPPLS_REST_API_KEY not configured");
  }

  const url = `https://apis.mappls.com/advancedmaps/v1/${env.MAPPLS_REST_API_KEY}/route_adv/driving/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?geometries=geojson&overview=full&steps=true`;
  const res = await fetch(url, {
    headers: { "User-Agent": env.OSM_USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Mappls Route API ${res.status}`);

  const json = (await res.json()) as {
    code?: string;
    routes?: Array<{
      distance?: number;
      duration?: number;
      geometry?: { coordinates?: Array<[number, number]> };
      legs?: Array<{
        steps?: Array<{ name?: string; maneuver?: { instruction?: string } }>;
      }>;
    }>;
  };

  if (json.code && json.code !== "Ok") {
    throw new Error(`No route found (${json.code})`);
  }
  const route = json.routes?.[0];
  const coords = route?.geometry?.coordinates ?? [];
  if (coords.length < 2) throw new Error("Empty Mappls route geometry");

  const points: RouteCoordinate[] = coords.map(([lng, lat]) => ({ lat, lng }));
  const instructions =
    route?.legs?.[0]?.steps
      ?.map((s) => s.maneuver?.instruction || s.name)
      .filter((x): x is string => Boolean(x))
      .slice(0, 8) ?? [];

  return {
    provider: "mappls",
    isLiveRoute: true,
    fallbackUsed: false,
    attribution: "Route geometry © Mappls (MapmyIndia)",
    points,
    distanceKm: Math.round(((route?.distance ?? 1000) / 1000) * 10) / 10,
    durationMinutes: Math.max(2, Math.round((route?.duration ?? 300) / 60)),
    instructions,
  };
}

async function fetchGoogleRoute(
  origin: RouteCoordinate,
  dest: RouteCoordinate
): Promise<RoutePlan> {
  const env = getServerGeoEnv();
  if (!env.GOOGLE_MAPS_API_KEY) {
    throw new Error("GOOGLE_MAPS_API_KEY not configured");
  }

  const url = new URL("https://maps.googleapis.com/maps/api/directions/json");
  url.searchParams.set("origin", `${origin.lat},${origin.lng}`);
  url.searchParams.set("destination", `${dest.lat},${dest.lng}`);
  url.searchParams.set("mode", "driving");
  url.searchParams.set("key", env.GOOGLE_MAPS_API_KEY);

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw new Error(`Google Directions API ${res.status}`);

  const json = (await res.json()) as {
    routes?: Array<{
      overview_polyline?: { points?: string };
      legs?: Array<{
        distance?: { value?: number };
        duration?: { value?: number };
        steps?: Array<{ html_instructions?: string }>;
      }>;
    }>;
  };

  const route = json.routes?.[0];
  const encoded = route?.overview_polyline?.points;
  if (!encoded) throw new Error("Empty Google polyline");

  const points = decodeGooglePolyline(encoded);
  const leg = route?.legs?.[0];
  const instructions =
    leg?.steps
      ?.map((s) => (s.html_instructions ?? "").replace(/<[^>]+>/g, ""))
      .filter(Boolean)
      .slice(0, 8) ?? [];

  return {
    provider: "google",
    isLiveRoute: true,
    fallbackUsed: false,
    attribution: "Directions © Google Maps Platform",
    points,
    distanceKm: Math.round(((leg?.distance?.value ?? 1000) / 1000) * 10) / 10,
    durationMinutes: Math.max(2, Math.round((leg?.duration?.value ?? 300) / 60)),
    instructions,
  };
}

async function fetchOsrmRoute(
  origin: RouteCoordinate,
  dest: RouteCoordinate
): Promise<RoutePlan> {
  const env = getServerGeoEnv();
  const base = env.OSRM_BASE_URL.replace(/\/$/, "");
  const url = `${base}/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson&steps=true`;
  const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!res.ok) throw new Error(`OSRM API ${res.status}`);

  const json = (await res.json()) as {
    routes?: Array<{
      distance?: number;
      duration?: number;
      geometry?: { coordinates?: Array<[number, number]> };
      legs?: Array<{
        steps?: Array<{ name?: string; maneuver?: { type?: string } }>;
      }>;
    }>;
  };

  const route = json.routes?.[0];
  const coords = route?.geometry?.coordinates ?? [];
  if (coords.length < 2) throw new Error("Empty OSRM geometry");

  const points: RouteCoordinate[] = coords.map(([lng, lat]) => ({ lat, lng }));
  const instructions =
    route?.legs?.[0]?.steps
      ?.map((s) =>
        s.name ? `${s.maneuver?.type ?? "Continue"} on ${s.name}` : ""
      )
      .filter(Boolean)
      .slice(0, 8) ?? [];

  return {
    provider: "osrm",
    isLiveRoute: true,
    fallbackUsed: false,
    attribution: "Road routing via OSRM / © OpenStreetMap contributors",
    points,
    distanceKm: Math.round(((route?.distance ?? 1000) / 1000) * 10) / 10,
    durationMinutes: Math.max(2, Math.round((route?.duration ?? 300) / 60)),
    instructions,
  };
}

function isValidCoord(c: RouteCoordinate | undefined): boolean {
  return Boolean(
    c &&
      Number.isFinite(c.lat) &&
      Number.isFinite(c.lng) &&
      c.lat >= -90 &&
      c.lat <= 90 &&
      c.lng >= -180 &&
      c.lng <= 180
  );
}

export async function calculateRoadRoute(
  origin: RouteCoordinate,
  dest: RouteCoordinate
): Promise<RoutePlan> {
  if (!isValidCoord(origin) || !isValidCoord(dest)) {
    return buildSimulatedRoadGridRoute(
      isValidCoord(origin) ? origin : { lat: 12.9412, lng: 77.6198 },
      isValidCoord(dest) ? dest : { lat: 12.9352, lng: 77.6245 },
      "Missing or invalid origin/destination coordinates"
    );
  }
  const cacheKey = `route:${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}->${dest.lat.toFixed(4)},${dest.lng.toFixed(4)}`;
  const cached = getCachedGeo<RoutePlan>(cacheKey);
  if (cached) return cached;

  const env = getServerGeoEnv();
  const errors: string[] = [];

  if (env.MAPPLS_REST_API_KEY) {
    try {
      const plan = await fetchMapplsRoute(origin, dest);
      setCachedGeo(cacheKey, plan, 10 * 60 * 1000);
      return plan;
    } catch (err) {
      errors.push(`Mappls: ${err instanceof Error ? err.message : "failed"}`);
    }
  }

  if (env.GOOGLE_MAPS_API_KEY) {
    try {
      const plan = await fetchGoogleRoute(origin, dest);
      setCachedGeo(cacheKey, plan);
      return plan;
    } catch (err) {
      errors.push(`Google: ${err instanceof Error ? err.message : "failed"}`);
    }
  }

  try {
    const plan = await fetchOsrmRoute(origin, dest);
    setCachedGeo(cacheKey, plan);
    return plan;
  } catch (err) {
    errors.push(`OSRM: ${err instanceof Error ? err.message : "failed"}`);
  }

  const fallback = buildSimulatedRoadGridRoute(
    origin,
    dest,
    `Live road routing unavailable (${errors.join("; ")})`
  );
  setCachedGeo(cacheKey, fallback, 60 * 1000);
  return fallback;
}
