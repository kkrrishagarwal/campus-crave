import type { DeliveryAddress, DietaryType, Order, PaymentMethod } from "@/types";

export type SquadRoomStatus =
  | "OPEN"
  | "EXPIRED"
  | "SUBMITTED"
  | "CANCELLED";

export type SquadPaymentStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED";

export interface SquadParticipant {
  id: string;
  name: string;
  isOwner: boolean;
  joinedVia: "owner" | "link" | "qr";
  joinedAt: string;
  leftAt?: string | null;
  status: "ACTIVE" | "LEFT";
  paymentStatus: SquadPaymentStatus;
  paymentMethod?: PaymentMethod;
  paidAt?: string | null;
  paymentReference?: string | null;
}

export interface SquadCartItem {
  id: string;
  participantId: string;
  participantName: string;
  restaurantId: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  dietary: DietaryType;
  category: string;
  customization?: string;
}

export interface IndividualBillShare {
  participantId: string;
  participantName: string;
  isOwner: boolean;
  itemCount: number;
  foodSubtotal: number;
  discountShare: number;
  taxShare: number;
  feeShare: number;
  totalPayable: number;
  paymentStatus: SquadPaymentStatus;
  paymentMethod?: PaymentMethod;
}

export interface GroupBillSummary {
  groupSubtotal: number;
  groupDiscount: number;
  couponCode: string | null;
  groupDeliveryFee: number;
  groupPlatformFee: number;
  groupTax: number;
  groupTotal: number;
  individualShares: IndividualBillShare[];
  sumOfIndividualTotals: number;
  reconciled: boolean;
}

export interface SquadRoom {
  id: string;
  name: string;
  restaurantId: string;
  restaurantName: string;
  ownerId: string;
  ownerName: string;
  status: SquadRoomStatus;
  createdAt: string;
  expiresAt?: string | null;
  couponCode?: string | null;
  deliveryAddress: DeliveryAddress;
  participants: SquadParticipant[];
  items: SquadCartItem[];
  submittedOrderId?: string | null;
  submittedOrder?: Order | null;
}
