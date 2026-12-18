"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Edit2, MapPin, Plus, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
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
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateBillBreakdown } from "@/lib/data/pricing";
import { SEED_RESTAURANTS } from "@/lib/data/seed";
import { addressSchema } from "@/lib/schemas/checkout";
import { formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";
import type { PaymentMethod, SavedAddress } from "@/types";
import type { AddressType } from "@/types/college";

export default function CheckoutPage() {
  const router = useRouter();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const cart = useAppStore((s) => s.cart);
  const cartRestaurantId = useAppStore((s) => s.cartRestaurantId);
  const appliedPromoCode = useAppStore((s) => s.appliedPromoCode);
  const savedAddresses = useAppStore((s) => s.savedAddresses);
  const selectedAddressId = useAppStore((s) => s.selectedAddressId);
  const selectedLocationRecord = useAppStore((s) => s.selectedLocationRecord);
  const selectAddress = useAppStore((s) => s.selectAddress);
  const addAddress = useAppStore((s) => s.addAddress);
  const updateAddress = useAppStore((s) => s.updateAddress);
  const deleteAddress = useAppStore((s) => s.deleteAddress);
  const clearCart = useAppStore((s) => s.clearCart);
  const isPlacingOrder = useAppStore((s) => s.isPlacingOrder);
  const placeOrder = useAppStore((s) => s.placeOrder);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [addressMode, setAddressMode] = useState<"none" | "add" | "edit">("none");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addrForm, setAddrForm] = useState({
    label: "",
    addressType: "hostel" as AddressType,
    hostelOrBlock: "",
    roomOrLandmark: "",
    phone: "",
    instructions: "",
  });
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  if (!hasHydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Checkout</h1>
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to checkout"
          description="Add items to your cart before proceeding to checkout."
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
        <h1 className="text-3xl font-bold tracking-tight">Checkout</h1>
        <ErrorState
          title="Restaurant unavailable"
          message="The restaurant for your cart items could not be found. Clear your cart to continue."
          onRetry={clearCart}
        />
      </div>
    );
  }

  const bill = calculateBillBreakdown(cart, restaurant, appliedPromoCode);
  const selectedAddress =
    savedAddresses.find((a) => a.id === selectedAddressId) ?? savedAddresses[0];
  const belowMinOrder = bill.subtotal < restaurant.minOrder;

  const openAddAddress = () => {
    setAddrErrors({});
    setEditingId(null);
    setAddrForm({
      label: "",
      addressType: "hostel",
      hostelOrBlock: "",
      roomOrLandmark: "",
      phone: selectedAddress?.phone ?? "",
      instructions: "",
    });
    setAddressMode("add");
  };

  const openEditAddress = (addr: SavedAddress) => {
    setAddrErrors({});
    setEditingId(addr.id);
    setAddrForm({
      label: addr.label,
      addressType: addr.addressType ?? "hostel",
      hostelOrBlock: addr.hostelOrBlock,
      roomOrLandmark: addr.roomOrLandmark,
      phone: addr.phone,
      instructions: addr.instructions ?? "",
    });
    setAddressMode("edit");
  };

  const handleSaveAddress = () => {
    setAddrErrors({});
    const parsed = addressSchema.safeParse(addrForm);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setAddrErrors(next);
      return;
    }

    if (addressMode === "add") {
      addAddress(parsed.data);
    } else if (addressMode === "edit" && editingId) {
      updateAddress(editingId, parsed.data);
      selectAddress(editingId);
    }
    setAddressMode("none");
    setEditingId(null);
  };

  const handleConfirmOrder = async () => {
    setCheckoutError(null);
    if (isPlacingOrder) return;
    if (!selectedAddress) {
      setCheckoutError("Please add and select a delivery address.");
      return;
    }
    if (belowMinOrder) {
      setCheckoutError(
        `Minimum order for ${restaurant.name} is ${formatINR(restaurant.minOrder)}.`
      );
      return;
    }

    try {
      const order = await placeOrder({
        restaurant,
        deliveryAddress: {
          hostelOrBlock: selectedAddress.hostelOrBlock,
          roomOrLandmark: selectedAddress.roomOrLandmark,
          phone: selectedAddress.phone,
          instructions: selectedAddress.instructions,
          city: selectedAddress.city ?? selectedLocationRecord.city,
          state: selectedAddress.state ?? selectedLocationRecord.state,
          pincode: selectedAddress.pincode ?? selectedLocationRecord.pincode,
          lat: selectedAddress.lat ?? selectedLocationRecord.lat,
          lng: selectedAddress.lng ?? selectedLocationRecord.lng,
        },
        paymentMethod,
      });
      router.push(`/orders/${order.id}/confirmation`);
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : "Failed to place order."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Checkout</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Select your campus delivery address and simulated payment option
          </p>
        </div>
        <Link href="/cart">
          <Button variant="outline" size="sm">
            Back to Cart
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Delivery Address Selection */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <MapPin className="h-5 w-5 text-primary" />
                Delivery Address
              </CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1"
                onClick={openAddAddress}
              >
                <Plus className="h-4 w-4" />
                Add New Address
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {savedAddresses.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No saved addresses yet. Add a campus delivery address to
                  continue.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddress?.id === addr.id;
                    return (
                      <div
                        key={addr.id}
                        className={`rounded-lg border p-3.5 transition-colors ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "hover:border-primary/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => selectAddress(addr.id)}
                            className="flex-1 text-left"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm">
                                {addr.label}
                              </span>
                              <Badge variant="outline" className="capitalize text-[10px]">
                                {addr.addressType ?? "hostel"}
                              </Badge>
                              {isSelected ? (
                                <Badge variant="default" className="gap-1 px-1.5 py-0 text-[10px]">
                                  <Check className="h-3 w-3" /> Selected
                                </Badge>
                              ) : null}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {addr.hostelOrBlock}, {addr.roomOrLandmark}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              Phone: {addr.phone}
                            </p>
                          </button>
                          <div className="flex shrink-0 gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openEditAddress(addr)}
                              aria-label={`Edit ${addr.label}`}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => deleteAddress(addr.id)}
                              aria-label={`Delete ${addr.label}`}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {addressMode !== "none" ? (
                <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
                  <h3 className="text-sm font-semibold">
                    {addressMode === "add"
                      ? "Add New Campus Address"
                      : "Edit Saved Address"}
                  </h3>
                  <div className="grid grid-cols-4 gap-2">
                    {(["hostel", "pg", "home", "custom"] as const).map((t) => (
                      <Button
                        key={t}
                        type="button"
                        size="sm"
                        variant={addrForm.addressType === t ? "default" : "outline"}
                        onClick={() => setAddrForm({ ...addrForm, addressType: t })}
                        className="capitalize"
                      >
                        {t}
                      </Button>
                    ))}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="addr-label">Address Label</Label>
                      <Input
                        id="addr-label"
                        placeholder="e.g. Hostel Room, Lab"
                        value={addrForm.label}
                        onChange={(e) =>
                          setAddrForm({ ...addrForm, label: e.target.value })
                        }
                      />
                      {addrErrors.label ? (
                        <p className="text-xs text-destructive">
                          {addrErrors.label}
                        </p>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="addr-phone">Mobile Number</Label>
                      <Input
                        id="addr-phone"
                        placeholder="10-digit mobile"
                        value={addrForm.phone}
                        onChange={(e) =>
                          setAddrForm({ ...addrForm, phone: e.target.value })
                        }
                      />
                      {addrErrors.phone ? (
                        <p className="text-xs text-destructive">
                          {addrErrors.phone}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="addr-block">Hostel / Block</Label>
                      <Input
                        id="addr-block"
                        placeholder="e.g. Hostel 4"
                        value={addrForm.hostelOrBlock}
                        onChange={(e) =>
                          setAddrForm({
                            ...addrForm,
                            hostelOrBlock: e.target.value,
                          })
                        }
                      />
                      {addrErrors.hostelOrBlock ? (
                        <p className="text-xs text-destructive">
                          {addrErrors.hostelOrBlock}
                        </p>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="addr-room">Room / Landmark</Label>
                      <Input
                        id="addr-room"
                        placeholder="e.g. B-204"
                        value={addrForm.roomOrLandmark}
                        onChange={(e) =>
                          setAddrForm({
                            ...addrForm,
                            roomOrLandmark: e.target.value,
                          })
                        }
                      />
                      {addrErrors.roomOrLandmark ? (
                        <p className="text-xs text-destructive">
                          {addrErrors.roomOrLandmark}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="addr-inst">
                      Delivery Instructions (Optional)
                    </Label>
                    <Input
                      id="addr-inst"
                      placeholder="e.g. Call at main gate"
                      value={addrForm.instructions}
                      onChange={(e) =>
                        setAddrForm({
                          ...addrForm,
                          instructions: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAddressMode("none")}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveAddress}
                    >
                      Save Address
                    </Button>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Demo Payment Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Demo Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    {
                      id: "UPI",
                      title: "Online UPI (Demo)",
                      desc: "Simulated instant UPI",
                    },
                    {
                      id: "CARD",
                      title: "Online Card (Demo)",
                      desc: "Simulated card payment",
                    },
                    {
                      id: "COD",
                      title: "Cash on Delivery",
                      desc: "Pay at hostel gate",
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      paymentMethod === opt.id
                        ? "border-primary bg-primary/5"
                        : "hover:border-primary/40"
                    }`}
                  >
                    <p className="text-sm font-semibold">{opt.title}</p>
                    <p className="text-xs text-muted-foreground">{opt.desc}</p>
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Prototype notice: No real card numbers are collected or
                processed. Online options simulate instant demo payment.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Order & Coupon Summary */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="font-semibold">{restaurant.name}</p>
            <div className="space-y-1.5">
              {cart.map((item) => (
                <div
                  key={item.menuItem.id}
                  className="flex justify-between text-muted-foreground"
                >
                  <span>
                    {item.menuItem.name} × {item.quantity}
                  </span>
                  <span>{formatINR(item.menuItem.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <Separator />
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
                <span>Coupon ({bill.appliedCouponCode})</span>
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

            {checkoutError ? (
              <p className="text-xs text-destructive">{checkoutError}</p>
            ) : null}
          </CardContent>
          <CardFooter>
            <Button
              type="button"
              className="w-full"
              disabled={isPlacingOrder || belowMinOrder || !selectedAddress}
              onClick={handleConfirmOrder}
            >
              {isPlacingOrder
                ? "Confirming Order..."
                : `Confirm Order (${formatINR(bill.total)})`}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
