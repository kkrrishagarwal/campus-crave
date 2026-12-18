"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { SafeImage } from "@/components/common/safe-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateBillBreakdown, validateCoupon } from "@/lib/data/pricing";
import { SEED_OFFERS, SEED_RESTAURANTS } from "@/lib/data/seed";
import { formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";

export default function CartPage() {
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const cart = useAppStore((s) => s.cart);
  const cartRestaurantId = useAppStore((s) => s.cartRestaurantId);
  const cartRestaurantName = useAppStore((s) => s.cartRestaurantName);
  const appliedPromoCode = useAppStore((s) => s.appliedPromoCode);
  const setAppliedPromoCode = useAppStore((s) => s.setAppliedPromoCode);
  const updateQuantity = useAppStore((s) => s.updateQuantity);
  const removeFromCart = useAppStore((s) => s.removeFromCart);
  const clearCart = useAppStore((s) => s.clearCart);

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    if (hasHydrated && appliedPromoCode) {
      setCouponInput(appliedPromoCode);
    }
  }, [hasHydrated, appliedPromoCode]);

  if (!hasHydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Your Cart</h1>
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Browse campus canteens and add items to get started."
          actionLabel="Browse Restaurants"
          actionHref="/restaurants"
        />
      </div>
    );
  }

  const restaurant = SEED_RESTAURANTS.find((r) => r.id === cartRestaurantId);
  if (!restaurant) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Your Cart</h1>
        <ErrorState
          title="Restaurant unavailable"
          message="The restaurant associated with your cart could not be found. Clear your cart to start fresh."
          onRetry={clearCart}
        />
      </div>
    );
  }

  const minOrder = restaurant.minOrder;
  const couponValidation = validateCoupon(appliedPromoCode, cart);
  const bill = calculateBillBreakdown(cart, restaurant, appliedPromoCode);
  const belowMinOrder = bill.subtotal < minOrder;

  const handleApplyCoupon = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      setCouponError("Enter a coupon code.");
      return;
    }
    const result = validateCoupon(code, cart);
    if (!result.valid) {
      setCouponError(result.error ?? "Coupon is not valid.");
      setAppliedPromoCode(null);
      return;
    }
    setCouponError(null);
    setAppliedPromoCode(result.coupon!.code);
    setCouponInput(result.coupon!.code);
  };

  const handleRemoveCoupon = () => {
    setAppliedPromoCode(null);
    setCouponInput("");
    setCouponError(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your Cart</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ordering from{" "}
            <Link
              href={`/restaurants/${cartRestaurantId}`}
              className="font-medium text-foreground underline underline-offset-4"
            >
              {cartRestaurantName}
            </Link>
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={clearCart}>
          Clear Cart
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {cart.map((entry) => (
            <Card key={entry.menuItem.id}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={entry.menuItem.image}
                    alt={entry.menuItem.name}
                    fallbackSubtitle={entry.menuItem.category}
                    className="h-14 w-16 shrink-0 rounded-md object-cover bg-muted"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block h-2.5 w-2.5 shrink-0 rounded-sm border ${
                          entry.menuItem.dietary === "veg"
                            ? "border-emerald-600 bg-emerald-500"
                            : "border-red-600 bg-red-500"
                        }`}
                      />
                      <h2 className="font-medium">{entry.menuItem.name}</h2>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {entry.menuItem.category} • {formatINR(entry.menuItem.price)} each
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="flex items-center gap-2 rounded-md border px-1.5 py-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() =>
                        updateQuantity(entry.menuItem.id, entry.quantity - 1)
                      }
                      aria-label={`Decrease quantity of ${entry.menuItem.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="min-w-[1.25rem] text-center text-sm font-semibold">
                      {entry.quantity}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() =>
                        updateQuantity(entry.menuItem.id, entry.quantity + 1)
                      }
                      aria-label={`Increase quantity of ${entry.menuItem.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <span className="min-w-[4rem] text-right font-semibold">
                    {formatINR(entry.menuItem.price * entry.quantity)}
                  </span>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFromCart(entry.menuItem.id)}
                    aria-label={`Remove ${entry.menuItem.name}`}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Coupon Section */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Tag className="h-4 w-4 text-primary" />
                Apply Coupon
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter coupon code (e.g. CAMPUS20)"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    setCouponError(null);
                  }}
                />
                {bill.appliedCouponCode ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRemoveCoupon}
                    className="gap-1 shrink-0"
                  >
                    <X className="h-4 w-4" />
                    Remove
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => handleApplyCoupon(couponInput)}
                    className="shrink-0"
                  >
                    Apply
                  </Button>
                )}
              </div>

              {couponError ? (
                <p className="text-xs text-destructive">{couponError}</p>
              ) : appliedPromoCode && !couponValidation.valid && couponValidation.error ? (
                <p className="text-xs text-destructive">{couponValidation.error}</p>
              ) : bill.appliedCouponCode && bill.discount > 0 ? (
                <p className="text-xs font-medium text-emerald-700">
                  Coupon <strong>{bill.appliedCouponCode}</strong> applied! You
                  saved {formatINR(bill.discount)}.
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2 pt-1">
                {SEED_OFFERS.filter((o) => o.badge !== "EXPIRED").map((offer) => (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => handleApplyCoupon(offer.code)}
                    className="rounded-md border px-2.5 py-1 text-xs hover:border-primary transition-colors text-left"
                  >
                    <span className="font-mono font-semibold text-primary">
                      {offer.code}
                    </span>
                    <span className="ml-1.5 text-muted-foreground">
                      (Min {formatINR(offer.minOrder)})
                    </span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bill Summary */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Bill Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Item Subtotal</span>
              <span>{formatINR(bill.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Delivery Fee</span>
              <span>{formatINR(bill.deliveryFee)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Platform Fee</span>
              <span>{formatINR(bill.platformFee)}</span>
            </div>
            {bill.discount > 0 && bill.appliedCouponCode ? (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>
                  Coupon Discount{" "}
                  <Badge variant="success" className="ml-1">
                    {bill.appliedCouponCode}
                  </Badge>
                </span>
                <span>−{formatINR(bill.discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Taxes (5% GST)</span>
              <span>{formatINR(bill.tax)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-base font-semibold">
              <span>Final Payable</span>
              <span>{formatINR(bill.total)}</span>
            </div>
            {belowMinOrder ? (
              <p className="text-xs text-destructive">
                Minimum order for {cartRestaurantName} is{" "}
                {formatINR(minOrder)}. Add {formatINR(minOrder - bill.subtotal)}{" "}
                more.
              </p>
            ) : null}
          </CardContent>
          <CardFooter>
            {belowMinOrder ? (
              <Button className="w-full" disabled>
                Proceed to Checkout
              </Button>
            ) : (
              <Link href="/checkout" className="w-full">
                <Button className="w-full">Proceed to Checkout</Button>
              </Link>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
