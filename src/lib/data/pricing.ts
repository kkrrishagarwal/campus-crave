import { SEED_OFFERS } from "@/lib/data/seed";
import type { CartItem, PromoOffer, Restaurant } from "@/types";

export const PLATFORM_FEE = 5;
export const TAX_RATE = 0.05; // 5% GST on restaurant food

export interface CouponValidationResult {
  valid: boolean;
  coupon: PromoOffer | null;
  discount: number;
  error?: string;
}

export interface BillBreakdown {
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  discount: number;
  appliedCouponCode: string | null;
  tax: number;
  total: number;
}

export function validateCoupon(
  rawCode: string | null | undefined,
  cart: CartItem[],
  offers: PromoOffer[] = SEED_OFFERS,
  now: Date = new Date()
): CouponValidationResult {
  const code = (rawCode ?? "").trim().toUpperCase();
  if (!code) {
    return { valid: false, coupon: null, discount: 0 };
  }

  const coupon = offers.find((o) => o.code.toUpperCase() === code) ?? null;
  if (!coupon) {
    return {
      valid: false,
      coupon: null,
      discount: 0,
      error: `Coupon "${code}" is not valid.`,
    };
  }

  if (new Date(coupon.expiresAt).getTime() < now.getTime()) {
    return {
      valid: false,
      coupon,
      discount: 0,
      error: `Coupon ${coupon.code} has expired.`,
    };
  }

  const subtotal = cart.reduce(
    (sum, item) => sum + item.menuItem.price * item.quantity,
    0
  );

  if (subtotal <= 0) {
    return {
      valid: false,
      coupon,
      discount: 0,
      error: "Add items to your cart before applying a coupon.",
    };
  }

  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      coupon,
      discount: 0,
      error: `Add ₹${coupon.minOrder - subtotal} more to use ${coupon.code} (min order ₹${coupon.minOrder}).`,
    };
  }

  if (coupon.eligibleCategories && coupon.eligibleCategories.length > 0) {
    const eligibleSubtotal = cart
      .filter((c) => coupon.eligibleCategories!.includes(c.menuItem.category))
      .reduce((sum, item) => sum + item.menuItem.price * item.quantity, 0);

    if (eligibleSubtotal <= 0) {
      return {
        valid: false,
        coupon,
        discount: 0,
        error: `${coupon.code} is only valid on ${coupon.eligibleCategories.join(", ")}.`,
      };
    }

    const rawDiscount = Math.round(
      (eligibleSubtotal * coupon.discountPercent) / 100
    );
    const discount = Math.min(rawDiscount, coupon.maxDiscount, subtotal);
    return { valid: true, coupon, discount };
  }

  const rawDiscount = Math.round((subtotal * coupon.discountPercent) / 100);
  const discount = Math.min(rawDiscount, coupon.maxDiscount, subtotal);

  return { valid: true, coupon, discount };
}

export function calculateBillBreakdown(
  cart: CartItem[],
  restaurant: Pick<Restaurant, "deliveryFee"> | null | undefined,
  couponCode: string | null | undefined,
  offers: PromoOffer[] = SEED_OFFERS,
  now: Date = new Date()
): BillBreakdown {
  if (cart.length === 0) {
    return {
      subtotal: 0,
      deliveryFee: 0,
      platformFee: 0,
      discount: 0,
      appliedCouponCode: null,
      tax: 0,
      total: 0,
    };
  }

  const subtotal = cart.reduce(
    (sum, item) => sum + item.menuItem.price * item.quantity,
    0
  );
  const deliveryFee = restaurant?.deliveryFee ?? 15;
  const platformFee = PLATFORM_FEE;

  const couponResult = validateCoupon(couponCode, cart, offers, now);
  const discount = couponResult.valid ? couponResult.discount : 0;
  const appliedCouponCode =
    couponResult.valid && couponResult.coupon ? couponResult.coupon.code : null;

  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = Math.round(taxableAmount * TAX_RATE);
  const total = taxableAmount + deliveryFee + platformFee + tax;

  return {
    subtotal,
    deliveryFee,
    platformFee,
    discount,
    appliedCouponCode,
    tax,
    total,
  };
}
