"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ClipboardList,
  GraduationCap,
  LogIn,
  LogOut,
  ShoppingBag,
  Store,
  User,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";

interface NavbarProps {
  modeLabel: string;
  isDemoMode: boolean;
}

export function Navbar({ modeLabel, isDemoMode }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const authUser = useAppStore((s) => s.authUser);
  const setAuthUser = useAppStore((s) => s.setAuthUser);
  const logoutUser = useAppStore((s) => s.logoutUser);
  const selectedCollege = useAppStore((s) => s.selectedCollege);
  const selectedCampus = useAppStore((s) => s.selectedCampus);
  const cartCount = useAppStore((s) =>
    s.cart.reduce((sum, item) => sum + item.quantity, 0)
  );

  // Sync server session cookie on mount
  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { user?: typeof authUser } | null) => {
        if (data?.user) {
          setAuthUser(data.user);
        }
      })
      .catch(() => {});
  }, [setAuthUser]);

  const navLinks = [
    { href: "/", label: "Home", icon: UtensilsCrossed },
    { href: "/restaurants", label: "Restaurants", icon: Store },
    { href: "/squad", label: "Squad Pay", icon: Users },
    { href: "/orders", label: "Orders", icon: ClipboardList },
    { href: "/profile", label: "Profile", icon: User },
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <UtensilsCrossed className="h-4 w-4" />
            </span>
            <span className="hidden sm:inline">CampusCrave</span>
          </Link>

          {hasHydrated && selectedCollege ? (
            <Link
              href="/onboarding"
              title="Change college campus"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full border bg-muted/50 px-2.5 py-1 text-xs font-medium hover:border-primary transition-colors truncate max-w-[240px]"
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">
                {selectedCollege.shortName}
                {selectedCampus ? ` (${selectedCampus.city})` : ""}
              </span>
            </Link>
          ) : (
            <Badge
              variant={isDemoMode ? "warning" : "success"}
              className="hidden xl:inline-flex"
            >
              {modeLabel}
            </Badge>
          )}
        </div>

        <nav className="flex items-center gap-1 sm:gap-1.5">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden md:inline">{link.label}</span>
              </Link>
            );
          })}

          <Link
            href="/cart"
            className={cn(
              "flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-medium transition-colors",
              pathname.startsWith("/cart")
                ? "border-primary bg-primary/10 text-primary"
                : "hover:bg-secondary"
            )}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            <Badge variant="default" className="px-1.5 py-0 text-xs">
              {hasHydrated ? cartCount : 0}
            </Badge>
          </Link>

          {hasHydrated && authUser ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1 text-xs"
              onClick={async () => {
                await logoutUser();
                router.push("/login");
              }}
              title={`Logged in as ${authUser.fullName}`}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Logout</span>
            </Button>
          ) : (
            <Link href="/login">
              <Button type="button" variant="outline" size="sm" className="gap-1 text-xs">
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Login</span>
              </Button>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
