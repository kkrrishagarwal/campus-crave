import { NextResponse } from "next/server";
import { z } from "zod";
import { reverseGeocodeIndianLocation } from "@/lib/geo/provider-registry";

const reverseSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  provider: z.enum(["mappls", "google", "osm"]).optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = reverseSchema.safeParse({
    lat: searchParams.get("lat"),
    lng: searchParams.get("lng"),
    provider: searchParams.get("provider") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid lat and lng coordinates are required." },
      { status: 400 }
    );
  }

  const result = await reverseGeocodeIndianLocation(
    parsed.data.lat,
    parsed.data.lng,
    parsed.data.provider
  );

  return NextResponse.json(result);
}
