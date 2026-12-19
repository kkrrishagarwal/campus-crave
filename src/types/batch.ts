import type { Order, PaymentMethod } from "@/types";

export interface BatchParticipantEntry {
  id: string;
  studentName: string;
  menuItemId: string;
  itemName: string;
  quantity: number;
  itemTotal: number;
  batchFee: number;
  tax: number;
  totalPaid: number;
  paymentMethod: PaymentMethod;
  paymentStatus: "PAID_DEMO" | "PENDING_COD";
  orderId: string;
  joinedAt: string;
}

export interface BatchRun {
  id: string;
  title: string;
  restaurantId: string;
  restaurantName: string;
  campusDropPoint: string;
  deliveryWindow: string;
  standardDeliveryFee: number;
  batchDeliveryFee: number;
  savingsPerStudent: number;
  maxParticipants: number;
  status: "OPEN" | "DISPATCHED";
  entries: BatchParticipantEntry[];
  createdOrder?: Order | null;
}
