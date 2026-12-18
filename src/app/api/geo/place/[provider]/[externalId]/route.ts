import { NextResponse } from "next/server";
import { getRealRestaurantDetails } from "@/lib/geo/provider-registry";
import type { MappingProviderName } from "@/types/geo";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ provider: string; externalId: string }> }
) {
  const { provider, externalId } = await params;
  if (provider !== "mappls" && provider !== "google" && provider !== "osm") {
    return NextResponse.json({ error: "Unsupported provider" }, { status: 400 });
  }

  const result = await getRealRestaurantDetails(
    provider as MappingProviderName,
    decodeURIComponent(externalId)
  );
  if (!result.data) {
    return NextResponse.json(
      { error: result.fallbackReason ?? "Place details unavailable", ...result },
      { status: 404 }
    );
  }
  return NextResponse.json(result);
}
