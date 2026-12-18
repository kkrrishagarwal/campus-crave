import { NextResponse } from "next/server";
import { z } from "zod";
import { createSquadRoom, listAllRooms } from "@/lib/squad/server-store";

const createRoomSchema = z.object({
  name: z.string().trim().min(2, "Enter a room name"),
  restaurantId: z.string().trim().min(1, "Select a restaurant"),
  ownerName: z.string().trim().min(2, "Enter your display name"),
  expiresInMinutes: z.number().int().min(5).max(240).nullable().optional(),
  deliveryAddress: z.object({
    hostelOrBlock: z.string().trim().min(2),
    roomOrLandmark: z.string().trim().min(1),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/),
    instructions: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
  }),
});

export async function GET() {
  return NextResponse.json({ rooms: listAllRooms() });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createRoomSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid room details" },
        { status: 400 }
      );
    }
    const created = createSquadRoom(parsed.data);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create room" },
      { status: 400 }
    );
  }
}
