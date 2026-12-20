"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { fetchUserProfile } from "@/lib/supabase/profiles";
import { useAppStore } from "@/store/use-app-store";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hydrateFromSupabaseAuth = useAppStore(
    (s) => s.hydrateFromSupabaseAuth
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function handleCallback() {
      const oauthError =
        searchParams.get("error_description") || searchParams.get("error");
      if (oauthError) {
        if (active) setError(oauthError);
        return;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        if (active) {
          setError(
            "Supabase credentials are not configured in this environment."
          );
        }
        return;
      }

      try {
        // detectSessionInUrl: true may already exchange the PKCE code on init
        let {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        const code = searchParams.get("code");
        if (!session?.user && code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          const refreshed = await supabase.auth.getSession();
          session = refreshed.data.session;
          sessionError = refreshed.error;

          if (exchangeError && !session?.user) {
            throw exchangeError;
          }
        }

        if (sessionError && !session?.user) throw sessionError;
        if (!session?.user) {
          throw new Error("Could not establish an authenticated session.");
        }

        const row = await fetchUserProfile(session.user.id);
        hydrateFromSupabaseAuth(session.user, row);

        if (!row || !row.onboarding_completed) {
          router.replace("/onboarding");
        } else {
          router.replace("/");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Authentication callback failed."
          );
        }
      }
    }

    handleCallback();
    return () => {
      active = false;
    };
  }, [searchParams, hydrateFromSupabaseAuth, router]);

  if (error) {
    return (
      <div className="mx-auto max-w-md py-10 space-y-4">
        <ErrorState title="Sign-in could not be completed" message={error} />
        <div className="text-center">
          <Link href="/login">
            <Button variant="outline">Back to Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Card className="mx-auto max-w-md my-10">
      <CardContent className="space-y-4 p-8 text-center">
        <p className="font-semibold">Completing sign-in with OROVA...</p>
        <p className="text-xs text-muted-foreground">
          Verifying your Supabase session and loading your college profile.
        </p>
        <Skeleton className="h-3 w-full" />
      </CardContent>
    </Card>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-10 h-40 max-w-md" />}>
      <AuthCallbackContent />
    </Suspense>
  );
}
