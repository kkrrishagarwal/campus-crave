import { NextResponse } from "next/server";
import { z } from "zod";
import { mutateSquadCart } from "@/lib/squad/server-store";

const itemSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add"),
    participantId: z.string().min(1),
    menuItemId: z.string().min(1),
    restaurantId: z.string().min(1),
    customization: z.string().max(80).optional(),
  }),
  z.object({
    action: z.literal("update"),
    participantId: z.string().min(1),
    cartItemId: z.string().min(1),
    quantity: z.number().int().min(0).max(20),
  }),
  z.object({
    action: z.literal("remove"),
    participantId: z.string().min(1),
    cartItemId: z.string().min(1),
  }),
  z.object({
    action: z.literal("coupon"),
    couponCode: z.string().nullable(),
  }),
]);

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = itemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid cart action" },
        { status: 400 }
      );
    }
    const result = mutateSquadCart(id, parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cart update failed" },
      { status: 400 }
    );
  }
}
