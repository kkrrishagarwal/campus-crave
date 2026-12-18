import { NextResponse } from "next/server";
import { z } from "zod";
import { searchIndianLocations } from "@/lib/geo/provider-registry";

const querySchema = z.object({
  q: z.string().trim().default(""),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Indian PIN code must be 6 digits")
    .optional()
    .or(z.literal("")),
  provider: z.enum(["mappls", "google", "osm"]).optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = querySchema.safeParse({
    q: searchParams.get("q") ?? "",
    pincode: searchParams.get("pincode") ?? "",
    provider: searchParams.get("provider") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid search parameters" },
      { status: 400 }
    );
  }

  const result = await searchIndianLocations(parsed.data.q, {
    pincode: parsed.data.pincode || undefined,
    provider: parsed.data.provider,
  });

  return NextResponse.json(result);
}
