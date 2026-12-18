import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().or(z.literal("")),
  NEXT_PUBLIC_APP_NAME: z.string().default("CampusCrave"),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
  NEXT_PUBLIC_OSM_TILE_URL: z
    .string()
    .default("https://tile.openstreetmap.org/{z}/{x}/{y}.png"),
});

const serverGeoEnvSchema = z.object({
  MAPPING_PROVIDER: z.enum(["mappls", "google", "osm"]).default("mappls"),
  MAPPLS_CLIENT_ID: z.string().optional().or(z.literal("")),
  MAPPLS_CLIENT_SECRET: z.string().optional().or(z.literal("")),
  MAPPLS_REST_API_KEY: z.string().optional().or(z.literal("")),
  GOOGLE_MAPS_API_KEY: z.string().optional().or(z.literal("")),
  OSM_USER_AGENT: z.string().default("CampusCrave-Hackathon-App/1.0"),
  ROUTING_PROVIDER: z.enum(["osrm", "mappls", "google"]).default("osrm"),
  OSRM_BASE_URL: z
    .string()
    .default("https://router.project-osrm.org/route/v1/driving"),
});

export const env = envSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || "CampusCrave",
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  NEXT_PUBLIC_OSM_TILE_URL:
    process.env.NEXT_PUBLIC_OSM_TILE_URL ||
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
});

export function getServerGeoEnv() {
  return serverGeoEnvSchema.parse({
    MAPPING_PROVIDER: process.env.MAPPING_PROVIDER || "mappls",
    MAPPLS_CLIENT_ID: process.env.MAPPLS_CLIENT_ID,
    MAPPLS_CLIENT_SECRET: process.env.MAPPLS_CLIENT_SECRET,
    MAPPLS_REST_API_KEY: process.env.MAPPLS_REST_API_KEY,
    GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY,
    OSM_USER_AGENT: process.env.OSM_USER_AGENT || "CampusCrave-Hackathon-App/1.0",
    ROUTING_PROVIDER: process.env.ROUTING_PROVIDER || "osrm",
    OSRM_BASE_URL:
      process.env.OSRM_BASE_URL ||
      "https://router.project-osrm.org/route/v1/driving",
  });
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      env.NEXT_PUBLIC_SUPABASE_URL.length > 0 &&
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length > 0
  );
}
