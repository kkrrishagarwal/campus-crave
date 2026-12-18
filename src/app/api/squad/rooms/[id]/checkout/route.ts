import { NextResponse } from "next/server";
import { z } from "zod";
import { submitSquadGroupOrder } from "@/lib/squad/server-store";

const checkoutSchema = z.object({
  ownerId: z.string().min(1),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Owner ID is required." },
        { status: 400 }
      );
    }
    const result = await submitSquadGroupOrder(id, parsed.data.ownerId);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Checkout failed";
    const status = message.includes("Duplicate") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
