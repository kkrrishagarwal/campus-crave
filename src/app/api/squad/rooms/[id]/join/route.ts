import { NextResponse } from "next/server";
import { z } from "zod";
import { joinSquadRoom, leaveSquadRoom } from "@/lib/squad/server-store";

const joinSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("join"),
    name: z.string().trim().min(2, "Enter your display name"),
    joinedVia: z.enum(["link", "qr"]).optional(),
  }),
  z.object({
    action: z.literal("leave"),
    participantId: z.string().trim().min(1),
  }),
]);

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = joinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 }
      );
    }

    if (parsed.data.action === "join") {
      const result = joinSquadRoom(id, {
        name: parsed.data.name,
        joinedVia: parsed.data.joinedVia,
      });
      return NextResponse.json(result);
    }

    const result = leaveSquadRoom(id, parsed.data.participantId);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Room action failed" },
      { status: 400 }
    );
  }
}
