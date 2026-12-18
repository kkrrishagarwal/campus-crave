import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getUserBySessionToken,
  markUserOnboardingCompleted,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/server-auth";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const updated = markUserOnboardingCompleted(user.id, true);
  return NextResponse.json({ user: updated });
}
