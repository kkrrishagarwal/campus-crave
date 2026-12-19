import { NextResponse } from "next/server";
import { z } from "zod";
import { joinBatchRun, listBatchRuns } from "@/lib/batch/server-store";

const joinBatchSchema = z.object({
  batchId: z.string().min(1),
  studentName: z.string().trim().min(2, "Enter your name"),
  menuItemId: z.string().min(1, "Select a dish"),
  quantity: z.number().int().min(1).max(10),
  paymentMethod: z.enum(["UPI", "CARD", "COD"]),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
});

export async function GET() {
  return NextResponse.json({ runs: listBatchRuns() });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = joinBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid batch order" },
        { status: 400 }
      );
    }
    const result = joinBatchRun(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to join batch" },
      { status: 400 }
    );
  }
}
