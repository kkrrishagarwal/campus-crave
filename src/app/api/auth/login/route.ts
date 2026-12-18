import { NextResponse } from "next/server";
import {
  loginAsPresetDemoStudent,
  loginDemoUser,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/server-auth";
import { loginSchema } from "@/lib/schemas/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    let result: { user: ReturnType<typeof loginDemoUser>["user"]; sessionToken: string };
    if (body?.demoQuickLogin === true) {
      result = loginAsPresetDemoStudent();
    } else {
      const parsed = loginSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid login details" },
          { status: 400 }
        );
      }
      result = loginDemoUser(parsed.data);
    }

    const res = NextResponse.json({ user: result.user });
    res.cookies.set(SESSION_COOKIE_NAME, result.sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 401 }
    );
  }
}
