import { NextResponse } from "next/server";
import { z } from "zod";
import { simulateParticipantPayment } from "@/lib/squad/server-store";

const paySchema = z.object({
  participantId: z.string().min(1),
  paymentMethod: z.enum(["UPI", "CARD", "COD"]),
  outcome: z.enum(["PAID", "FAILED", "CANCELLED"]).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = paySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payment request" },
        { status: 400 }
      );
    }
    const result = simulateParticipantPayment(id, parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment failed";
    const status = message.includes("Duplicate") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
