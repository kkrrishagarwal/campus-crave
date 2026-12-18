import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getUserBySessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/server-auth";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = getUserBySessionToken(token);
  return NextResponse.json({ user });
}
