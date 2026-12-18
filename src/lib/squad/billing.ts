import { PLATFORM_FEE, TAX_RATE, validateCoupon } from "@/lib/data/pricing";
import type { CartItem, Restaurant } from "@/types";
import type {
  GroupBillSummary,
  IndividualBillShare,
  SquadRoom,
} from "@/types/squad";

function distributeWithRemainder(total: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0 || total === 0) return new Array(n).fill(0);

  const weightSum = weights.reduce((s, w) => s + w, 0);
  if (weightSum <= 0) {
    const base = Math.floor(total / n);
    const rem = total - base * n;
    return weights.map((_, i) => base + (i < rem ? 1 : 0));
  }

  const exact = weights.map((w) => (total * w) / weightSum);
  const floored = exact.map((v) => Math.floor(v));
  let remainder = total - floored.reduce((s, v) => s + v, 0);

  // Assign remainder 1 rupee at a time to largest fractional parts
  const order = exact
    .map((v, i) => ({ idx: i, frac: v - floored[i] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < order.length && remainder > 0; i += 1) {
    floored[order[i].idx] += 1;
    remainder -= 1;
  }

  return floored;
}

export function calculateSquadBill(
  room: SquadRoom,
  restaurant: Pick<Restaurant, "deliveryFee"> | null | undefined
): GroupBillSummary {
  const activeParticipants = room.participants.filter(
    (p) => p.status === "ACTIVE"
  );

  const activeItemsByParticipant = new Map<string, typeof room.items>();
  for (const p of activeParticipants) {
    activeItemsByParticipant.set(p.id, []);
  }
  for (const item of room.items) {
    const list = activeItemsByParticipant.get(item.participantId);
    if (list) {
      list.push(item);
    }
  }

  const payingParticipants = activeParticipants.filter(
    (p) => (activeItemsByParticipant.get(p.id)?.length ?? 0) > 0
  );

  if (payingParticipants.length === 0) {
    return {
      groupSubtotal: 0,
      groupDiscount: 0,
      couponCode: null,
      groupDeliveryFee: 0,
      groupPlatformFee: 0,
      groupTax: 0,
      groupTotal: 0,
      individualShares: activeParticipants.map((p) => ({
        participantId: p.id,
        participantName: p.name,
        isOwner: p.isOwner,
        itemCount: 0,
        foodSubtotal: 0,
        discountShare: 0,
        taxShare: 0,
        feeShare: 0,
        totalPayable: 0,
        paymentStatus: p.paymentStatus,
        paymentMethod: p.paymentMethod,
      })),
      sumOfIndividualTotals: 0,
      reconciled: true,
    };
  }

  const subtotals = payingParticipants.map((p) =>
    (activeItemsByParticipant.get(p.id) ?? []).reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    )
  );
  const groupSubtotal = subtotals.reduce((s, v) => s + v, 0);

  // Validate coupon against aggregated group cart
  const cartItemsForCoupon: CartItem[] = payingParticipants.flatMap((p) =>
    (activeItemsByParticipant.get(p.id) ?? []).map((item) => ({
      menuItem: {
        id: item.menuItemId,
        restaurantId: item.restaurantId,
        name: item.name,
        image: "",
        description: "",
        price: item.price,
        category: item.category,
        dietary: item.dietary,
        isAvailable: true,
        prepTimeMinutes: 10,
      },
      restaurantId: item.restaurantId,
      restaurantName: room.restaurantName,
      quantity: item.quantity,
    }))
  );

  const couponRes = validateCoupon(room.couponCode, cartItemsForCoupon);
  const groupDiscount = couponRes.valid ? couponRes.discount : 0;
  const appliedCouponCode =
    couponRes.valid && couponRes.coupon ? couponRes.coupon.code : null;

  const groupDeliveryFee = restaurant?.deliveryFee ?? 15;
  const groupPlatformFee = PLATFORM_FEE;
  const taxableGroup = Math.max(0, groupSubtotal - groupDiscount);
  const groupTax = Math.round(taxableGroup * TAX_RATE);
  const groupTotal =
    taxableGroup + groupDeliveryFee + groupPlatformFee + groupTax;

  // Allocate discount, tax, and equal delivery+platform fees with exact rounding reconciliation
  const discountShares = distributeWithRemainder(groupDiscount, subtotals);
  const taxableShares = subtotals.map((sub, i) =>
    Math.max(0, sub - discountShares[i])
  );
  const taxShares = distributeWithRemainder(groupTax, taxableShares);
  const feeShares = distributeWithRemainder(
    groupDeliveryFee + groupPlatformFee,
    payingParticipants.map(() => 1)
  );

  const payingShareMap = new Map<string, IndividualBillShare>();
  payingParticipants.forEach((p, idx) => {
    const items = activeItemsByParticipant.get(p.id) ?? [];
    const itemCount = items.reduce((s, i) => s + i.quantity, 0);
    const foodSubtotal = subtotals[idx];
    const discountShare = discountShares[idx];
    const taxShare = taxShares[idx];
    const feeShare = feeShares[idx];
    const totalPayable =
      Math.max(0, foodSubtotal - discountShare) + taxShare + feeShare;

    payingShareMap.set(p.id, {
      participantId: p.id,
      participantName: p.name,
      isOwner: p.isOwner,
      itemCount,
      foodSubtotal,
      discountShare,
      taxShare,
      feeShare,
      totalPayable,
      paymentStatus: p.paymentStatus,
      paymentMethod: p.paymentMethod,
    });
  });

  const individualShares: IndividualBillShare[] = activeParticipants.map(
    (p) =>
      payingShareMap.get(p.id) ?? {
        participantId: p.id,
        participantName: p.name,
        isOwner: p.isOwner,
        itemCount: 0,
        foodSubtotal: 0,
        discountShare: 0,
        taxShare: 0,
        feeShare: 0,
        totalPayable: 0,
        paymentStatus: p.paymentStatus,
        paymentMethod: p.paymentMethod,
      }
  );

  const sumOfIndividualTotals = individualShares.reduce(
    (s, sh) => s + sh.totalPayable,
    0
  );

  return {
    groupSubtotal,
    groupDiscount,
    couponCode: appliedCouponCode,
    groupDeliveryFee,
    groupPlatformFee,
    groupTax,
    groupTotal,
    individualShares,
    sumOfIndividualTotals,
    reconciled: sumOfIndividualTotals === groupTotal,
  };
}
