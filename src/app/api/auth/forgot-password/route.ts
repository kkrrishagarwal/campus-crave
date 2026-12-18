import { NextResponse } from "next/server";
import { forgotPasswordSchema } from "@/lib/schemas/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid email" },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: `If an account exists for ${parsed.data.email}, a password reset link has been simulated (Demo Auth Mode).`,
  });
}
