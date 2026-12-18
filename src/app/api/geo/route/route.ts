import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateRoadRoute } from "@/lib/geo/routing";

const routeQuerySchema = z.object({
  originLat: z.coerce.number().min(-90).max(90),
  originLng: z.coerce.number().min(-180).max(180),
  destLat: z.coerce.number().min(-90).max(90),
  destLng: z.coerce.number().min(-180).max(180),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = routeQuerySchema.safeParse({
    originLat: searchParams.get("originLat"),
    originLng: searchParams.get("originLng"),
    destLat: searchParams.get("destLat"),
    destLng: searchParams.get("destLng"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid origin and destination coordinates are required." },
      { status: 400 }
    );
  }

  const plan = await calculateRoadRoute(
    { lat: parsed.data.originLat, lng: parsed.data.originLng },
    { lat: parsed.data.destLat, lng: parsed.data.destLng }
  );

  return NextResponse.json(plan);
}
