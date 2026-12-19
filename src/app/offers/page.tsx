"use client";

import Link from "next/link";
import { Check, Tag } from "lucide-react";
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
import { SEED_OFFERS } from "@/lib/data/seed";
import { formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";

export default function OffersPage() {
  const appliedPromoCode = useAppStore((s) => s.appliedPromoCode);
  const setAppliedPromoCode = useAppStore((s) => s.setAppliedPromoCode);
  const cart = useAppStore((s) => s.cart);

  const activeOffers = SEED_OFFERS.filter((o) => o.badge !== "EXPIRED");

  return (
    <div className="space-y-8">
      <div className="rounded-xl border bg-card p-6 sm:p-8 space-y-2">
        <Badge variant="secondary">Transparent Student Deals</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Offers &amp; Coupons</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Honest campus discounts with clear minimum order values, maximum
          caps, and category rules. Applied coupons automatically calculate at
          checkout.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {activeOffers.map((offer) => {
          const isApplied = appliedPromoCode === offer.code;
          return (
            <Card
              key={offer.id}
              className={isApplied ? "border-primary bg-primary/5" : ""}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{offer.badge}</Badge>
                  <span className="font-mono text-xs font-bold text-primary">
                    {offer.code}
                  </span>
                </div>
                <CardTitle className="pt-2 text-lg">{offer.title}</CardTitle>
                <CardDescription>{offer.subtitle}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-1.5 text-xs text-muted-foreground">
                <p>
                  Discount: <strong className="text-foreground">{offer.discountPercent}% OFF</strong> (up to{" "}
                  <strong className="text-foreground">{formatINR(offer.maxDiscount)}</strong>)
                </p>
                <p>
                  Minimum Order:{" "}
                  <strong className="text-foreground">
                    {offer.minOrder > 0 ? formatINR(offer.minOrder) : "None"}
                  </strong>
                </p>
                <p>
                  Eligibility:{" "}
                  <strong className="text-foreground">
                    {offer.eligibleCategories?.join(", ") ?? "All campus categories"}
                  </strong>
                </p>
              </CardContent>

              <CardFooter className="flex items-center justify-between border-t pt-3">
                <Button
                  type="button"
                  size="sm"
                  variant={isApplied ? "default" : "outline"}
                  className="gap-1.5"
                  onClick={() =>
                    setAppliedPromoCode(isApplied ? null : offer.code)
                  }
                >
                  {isApplied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Applied
                    </>
                  ) : (
                    <>
                      <Tag className="h-3.5 w-3.5" />
                      Apply Coupon
                    </>
                  )}
                </Button>
                <Link href={cart.length > 0 ? "/cart" : "/restaurants"}>
                  <Button variant="ghost" size="sm">
                    {cart.length > 0 ? "View Cart" : "Browse Food"}
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
