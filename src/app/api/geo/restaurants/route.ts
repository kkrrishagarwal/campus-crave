import { NextResponse } from "next/server";
import { z } from "zod";
import { discoverNearbyRealRestaurants } from "@/lib/geo/provider-registry";

const nearbySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  q: z.string().trim().optional(),
  radius: z.coerce.number().min(500).max(15000).optional(),
  provider: z.enum(["mappls", "google", "osm"]).optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = nearbySchema.safeParse({
    lat: searchParams.get("lat"),
    lng: searchParams.get("lng"),
    q: searchParams.get("q") ?? undefined,
    radius: searchParams.get("radius") ?? undefined,
    provider: searchParams.get("provider") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid lat and lng coordinates are required." },
      { status: 400 }
    );
  }

  const result = await discoverNearbyRealRestaurants(
    parsed.data.lat,
    parsed.data.lng,
    {
      query: parsed.data.q,
      radiusMeters: parsed.data.radius,
      provider: parsed.data.provider,
    }
  );

  return NextResponse.json(result);
}
