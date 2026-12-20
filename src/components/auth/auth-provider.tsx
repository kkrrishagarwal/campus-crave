"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { fetchUserProfile } from "@/lib/supabase/profiles";
import { useAppStore } from "@/store/use-app-store";

const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/auth/callback"];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const authLoading = useAppStore((s) => s.authLoading);
  const authUser = useAppStore((s) => s.authUser);
  const setAuthLoading = useAppStore((s) => s.setAuthLoading);
  const hydrateFromSupabaseAuth = useAppStore(
    (s) => s.hydrateFromSupabaseAuth
  );

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseConfigured()) {
      hydrateFromSupabaseAuth(null, null);
      return;
    }

    let mounted = true;

    async function syncSession() {
      if (!supabase) return;
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        if (!session?.user) {
          hydrateFromSupabaseAuth(null, null);
          return;
        }

        const profileRow = await fetchUserProfile(session.user.id).catch(
          () => null
        );
        if (!mounted) return;
        hydrateFromSupabaseAuth(session.user, profileRow);
      } catch {
        if (mounted) {
          hydrateFromSupabaseAuth(null, null);
        }
      }
    }

    setAuthLoading(true);
    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      if (!session?.user) {
        hydrateFromSupabaseAuth(null, null);
        return;
      }
      const profileRow = await fetchUserProfile(session.user.id).catch(
        () => null
      );
      if (!mounted) return;
      hydrateFromSupabaseAuth(session.user, profileRow);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [hydrateFromSupabaseAuth, setAuthLoading]);

  useEffect(() => {
    if (authLoading) return;

    const publicRoute = isPublicRoute(pathname);

    if (!authUser && !publicRoute) {
      router.replace("/login");
      return;
    }

    if (authUser && !authUser.onboardingCompleted && pathname !== "/onboarding" && !pathname.startsWith("/auth/callback")) {
      router.replace("/onboarding");
      return;
    }

    if (
      authUser &&
      authUser.onboardingCompleted &&
      (pathname === "/login" || pathname === "/signup")
    ) {
      router.replace("/");
    }
  }, [authLoading, authUser, pathname, router]);

  if (authLoading && !isPublicRoute(pathname)) {
    return (
      <div className="space-y-4 py-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!authUser && !isPublicRoute(pathname)) {
    return (
      <div className="space-y-4 py-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return <>{children}</>;
}
