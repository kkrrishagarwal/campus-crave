"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  GraduationCap,
  Layers,
  LogIn,
  LogOut,
  ShoppingBag,
  Tag,
  User,
  Users,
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
  const logoutUser = useAppStore((s) => s.logoutUser);
  const selectedCollege = useAppStore((s) => s.selectedCollege);
  const selectedCampus = useAppStore((s) => s.selectedCampus);
  const cartCount = useAppStore((s) =>
    s.cart.reduce((sum, item) => sum + item.quantity, 0)
  );

  const navLinks = [
    { href: "/", label: "Discover", icon: Compass },
    { href: "/squad", label: "Squad", icon: Users },
    { href: "/batch", label: "Batch", icon: Layers },
    { href: "/offers", label: "Offers", icon: Tag },
    { href: "/profile", label: "Profile", icon: User },
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background font-bold text-sm tracking-tight">
              O
            </span>
            <div className="hidden sm:flex flex-col leading-none">
              <span className="font-bold text-base tracking-wider">OROVA</span>
              <span className="text-[10px] text-muted-foreground">
                Good food. Great company.
              </span>
            </div>
          </Link>

          {hasHydrated && authUser && selectedCollege ? (
            <Link
              href="/onboarding"
              title="Change college campus"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs font-medium hover:border-primary transition-colors truncate max-w-[220px]"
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
          {authUser ? (
            <>
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive =
                  link.href === "/"
                    ? pathname === "/" || pathname.startsWith("/restaurants")
                    : pathname.startsWith(link.href);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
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
                  "ml-1 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm font-medium transition-colors",
                  pathname.startsWith("/cart")
                    ? "border-primary bg-primary/10 text-primary"
                    : "bg-card hover:bg-secondary/60"
                )}
              >
                <ShoppingBag className="h-4 w-4" />
                <Badge variant="default" className="px-1.5 py-0 text-xs">
                  {hasHydrated ? cartCount : 0}
                </Badge>
              </Link>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={async () => {
                  await logoutUser();
                  router.replace("/login");
                }}
                title={`Signed in as ${authUser.fullName || authUser.email}`}
              >
                {authUser.avatarUrl ? (
                  <img
                    src={authUser.avatarUrl}
                    alt={authUser.fullName || "User"}
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : null}
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Logout</span>
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1 text-xs"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </Button>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
