"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema } from "@/lib/schemas/auth";
import { useAppStore } from "@/store/use-app-store";
import type { AuthUser } from "@/types/college";

export default function LoginPage() {
  const router = useRouter();
  const setAuthUser = useAppStore((s) => s.setAuthUser);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSuccess = (user: AuthUser) => {
    setAuthUser(user);
    if (!user.onboardingCompleted) {
      router.push("/onboarding");
    } else {
      router.push("/");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setServerError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? "Login failed.");
        return;
      }
      handleSuccess(json.user);
    } catch {
      setServerError("Network error while logging in.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setServerError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoQuickLogin: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? "Demo login failed.");
        return;
      }
      handleSuccess(json.user);
    } catch {
      setServerError("Network error during demo login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card>
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl">Student Login</CardTitle>
            <Badge variant="warning">Demo Auth Mode</Badge>
          </div>
          <CardDescription>
            Sign in to discover restaurants around your college campus.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">College / Personal Email</Label>
              <Input
                id="login-email"
                type="email"
                placeholder="you@campus.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email ? (
                <p className="text-xs text-destructive">{errors.email}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {errors.password ? (
                <p className="text-xs text-destructive">{errors.password}</p>
              ) : null}
            </div>

            {serverError ? (
              <p className="text-xs text-destructive">{serverError}</p>
            ) : null}

            <Button type="submit" className="w-full gap-1.5" disabled={loading}>
              <LogIn className="h-4 w-4" />
              {loading ? "Signing in..." : "Log In"}
            </Button>

            <Button
              type="button"
              variant="secondary"
              className="w-full gap-1.5"
              disabled={loading}
              onClick={handleDemoLogin}
            >
              <Sparkles className="h-4 w-4" />
              Demo Student Login (Aarav Sharma)
            </Button>
          </CardContent>
        </form>

        <CardFooter className="justify-center border-t pt-4 text-sm text-muted-foreground">
          New to CampusCrave?{" "}
          <Link href="/signup" className="ml-1 font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
