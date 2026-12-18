import fs from "fs";
import path from "path";
import { SEED_MENU_ITEMS, SEED_RESTAURANTS } from "@/lib/data/seed";
import { calculateRoadRoute } from "@/lib/geo/routing";
import { createDeliverySimulation } from "@/lib/simulation/engine";
import { calculateSquadBill } from "@/lib/squad/billing";
import type { DeliveryAddress, Order, PaymentMethod } from "@/types";
import type {
  GroupBillSummary,
  SquadPaymentStatus,
  SquadRoom,
} from "@/types/squad";

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "squad-rooms.json");

type RoomListener = (payload: {
  room: SquadRoom;
  bill: GroupBillSummary;
}) => void;

const globalForSquad = globalThis as unknown as {
  __squadRooms?: Map<string, SquadRoom>;
  __squadListeners?: Map<string, Set<RoomListener>>;
};

function getRoomsMap(): Map<string, SquadRoom> {
  if (!globalForSquad.__squadRooms) {
    const map = new Map<string, SquadRoom>();
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, "utf8");
        const parsed = JSON.parse(raw) as SquadRoom[];
        for (const r of parsed) {
          map.set(r.id, r);
        }
      }
    } catch (err) {
      console.warn("Failed to load squad rooms from disk:", err);
    }
    globalForSquad.__squadRooms = map;
  }
  return globalForSquad.__squadRooms;
}

function getListenersMap(): Map<string, Set<RoomListener>> {
  if (!globalForSquad.__squadListeners) {
    globalForSquad.__squadListeners = new Map();
  }
  return globalForSquad.__squadListeners;
}

function persistRoomsToDisk(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const list = Array.from(getRoomsMap().values());
    fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2));
  } catch (err) {
    console.warn("Failed to persist squad rooms:", err);
  }
}

function checkExpiry(room: SquadRoom): SquadRoom {
  if (
    room.status === "OPEN" &&
    room.expiresAt &&
    new Date(room.expiresAt).getTime() < Date.now()
  ) {
    const updated: SquadRoom = { ...room, status: "EXPIRED" };
    getRoomsMap().set(room.id, updated);
    persistRoomsToDisk();
    return updated;
  }
  return room;
}

function notifyRoom(room: SquadRoom): void {
  const restaurant = SEED_RESTAURANTS.find((r) => r.id === room.restaurantId);
  const bill = calculateSquadBill(room, restaurant);
  const listeners = getListenersMap().get(room.id);
  if (!listeners) return;
  for (const listener of listeners) {
    try {
      listener({ room, bill });
    } catch {
      // ignore closed stream
    }
  }
}

export function subscribeToRoom(
  roomId: string,
  listener: RoomListener
): () => void {
  const map = getListenersMap();
  if (!map.has(roomId)) {
    map.set(roomId, new Set());
  }
  map.get(roomId)!.add(listener);
  return () => {
    map.get(roomId)?.delete(listener);
  };
}

export function getRoomWithBill(roomId: string): {
  room: SquadRoom;
  bill: GroupBillSummary;
} | null {
  const raw = getRoomsMap().get(roomId);
  if (!raw) return null;
  const room = checkExpiry(raw);
  const restaurant = SEED_RESTAURANTS.find((r) => r.id === room.restaurantId);
  const bill = calculateSquadBill(room, restaurant);
  return { room, bill };
}

export function listAllRooms(): SquadRoom[] {
  return Array.from(getRoomsMap().values())
    .map(checkExpiry)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export function createSquadRoom(input: {
  name: string;
  restaurantId: string;
  ownerName: string;
  expiresInMinutes?: number | null;
  deliveryAddress: DeliveryAddress;
}): { room: SquadRoom; ownerId: string; bill: GroupBillSummary } {
  const restaurant = SEED_RESTAURANTS.find((r) => r.id === input.restaurantId);
  if (!restaurant) {
    throw new Error("Selected restaurant not found.");
  }

  const roomId = `SQD-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;
  const ownerId = `usr-${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();
  const expiresAt =
    input.expiresInMinutes && input.expiresInMinutes > 0
      ? new Date(now + input.expiresInMinutes * 60 * 1000).toISOString()
      : null;

  const room: SquadRoom = {
    id: roomId,
    name: input.name.trim(),
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    ownerId,
    ownerName: input.ownerName.trim(),
    status: "OPEN",
    createdAt: new Date(now).toISOString(),
    expiresAt,
    couponCode: null,
    deliveryAddress: input.deliveryAddress,
    participants: [
      {
        id: ownerId,
        name: input.ownerName.trim(),
        isOwner: true,
        joinedVia: "owner",
        joinedAt: new Date(now).toISOString(),
        status: "ACTIVE",
        paymentStatus: "PENDING",
      },
    ],
    items: [],
    submittedOrderId: null,
    submittedOrder: null,
  };

  getRoomsMap().set(room.id, room);
  persistRoomsToDisk();
  const bill = calculateSquadBill(room, restaurant);
  return { room, ownerId, bill };
}

export function joinSquadRoom(
  roomId: string,
  input: { name: string; joinedVia?: "link" | "qr" }
): { room: SquadRoom; participantId: string; bill: GroupBillSummary } {
  const existing = getRoomWithBill(roomId);
  if (!existing) throw new Error("Squad room not found.");
  const { room } = existing;

  if (room.status === "EXPIRED") throw new Error("This Squad room has expired.");
  if (room.status !== "OPEN") {
    throw new Error("This Squad room is no longer accepting new members.");
  }

  const participantId = `usr-${Math.random().toString(36).slice(2, 8)}`;
  const nextRoom: SquadRoom = {
    ...room,
    participants: [
      ...room.participants,
      {
        id: participantId,
        name: input.name.trim(),
        isOwner: false,
        joinedVia: input.joinedVia ?? "link",
        joinedAt: new Date().toISOString(),
        status: "ACTIVE",
        paymentStatus: "PENDING",
      },
    ],
  };

  getRoomsMap().set(roomId, nextRoom);
  persistRoomsToDisk();
  notifyRoom(nextRoom);

  const restaurant = SEED_RESTAURANTS.find((r) => r.id === nextRoom.restaurantId);
  return {
    room: nextRoom,
    participantId,
    bill: calculateSquadBill(nextRoom, restaurant),
  };
}

export function leaveSquadRoom(
  roomId: string,
  participantId: string
): { room: SquadRoom; bill: GroupBillSummary } {
  const existing = getRoomWithBill(roomId);
  if (!existing) throw new Error("Squad room not found.");
  const { room } = existing;

  const participant = room.participants.find((p) => p.id === participantId);
  if (!participant) throw new Error("Participant not found.");
  if (participant.isOwner) {
    throw new Error("Room owner cannot leave while the room is open.");
  }
  if (participant.paymentStatus === "PAID") {
    throw new Error("Cannot leave after completing payment.");
  }

  const nextRoom: SquadRoom = {
    ...room,
    participants: room.participants.map((p) =>
      p.id === participantId
        ? {
            ...p,
            status: "LEFT",
            leftAt: new Date().toISOString(),
            paymentStatus: "CANCELLED",
          }
        : p
    ),
    items: room.items.filter((i) => i.participantId !== participantId),
  };

  getRoomsMap().set(roomId, nextRoom);
  persistRoomsToDisk();
  notifyRoom(nextRoom);

  const restaurant = SEED_RESTAURANTS.find((r) => r.id === nextRoom.restaurantId);
  return { room: nextRoom, bill: calculateSquadBill(nextRoom, restaurant) };
}

export function mutateSquadCart(
  roomId: string,
  input:
    | {
        action: "add";
        participantId: string;
        menuItemId: string;
        restaurantId: string;
        customization?: string;
      }
    | {
        action: "update";
        participantId: string;
        cartItemId: string;
        quantity: number;
      }
    | {
        action: "remove";
        participantId: string;
        cartItemId: string;
      }
    | {
        action: "coupon";
        couponCode: string | null;
      }
): { room: SquadRoom; bill: GroupBillSummary } {
  const existing = getRoomWithBill(roomId);
  if (!existing) throw new Error("Squad room not found.");
  const { room } = existing;

  if (room.status === "EXPIRED") throw new Error("This Squad room has expired.");
  if (room.status !== "OPEN") {
    throw new Error("Cart is locked because the group order was already submitted.");
  }

  let nextRoom = { ...room };

  if (input.action === "coupon") {
    nextRoom.couponCode = input.couponCode ? input.couponCode.trim().toUpperCase() : null;
  } else {
    const participant = room.participants.find(
      (p) => p.id === input.participantId && p.status === "ACTIVE"
    );
    if (!participant) {
      throw new Error("Active participant not found in this room.");
    }

    if (input.action === "add") {
      if (input.restaurantId !== room.restaurantId) {
        throw new Error(
          `Participants can only add items from ${room.restaurantName}.`
        );
      }
      const menuItem = SEED_MENU_ITEMS.find(
        (m) => m.id === input.menuItemId && m.restaurantId === room.restaurantId
      );
      if (!menuItem || !menuItem.isAvailable) {
        throw new Error("Menu item is unavailable.");
      }

      const normCustom = (input.customization ?? "").trim();
      const existingItem = room.items.find(
        (i) =>
          i.participantId === participant.id &&
          i.menuItemId === menuItem.id &&
          (i.customization ?? "") === normCustom
      );

      if (existingItem) {
        nextRoom.items = room.items.map((i) =>
          i.id === existingItem.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      } else {
        nextRoom.items = [
          ...room.items,
          {
            id: `sqi-${Math.random().toString(36).slice(2, 9)}`,
            participantId: participant.id,
            participantName: participant.name,
            restaurantId: room.restaurantId,
            menuItemId: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
            quantity: 1,
            dietary: menuItem.dietary,
            category: menuItem.category,
            customization: normCustom || undefined,
          },
        ];
      }
    } else if (input.action === "update") {
      const target = room.items.find((i) => i.id === input.cartItemId);
      if (!target) throw new Error("Cart item not found.");
      if (target.participantId !== participant.id) {
        throw new Error("You can only modify your own items.");
      }
      if (input.quantity <= 0) {
        nextRoom.items = room.items.filter((i) => i.id !== input.cartItemId);
      } else {
        nextRoom.items = room.items.map((i) =>
          i.id === input.cartItemId ? { ...i, quantity: input.quantity } : i
        );
      }
    } else if (input.action === "remove") {
      const target = room.items.find((i) => i.id === input.cartItemId);
      if (!target) throw new Error("Cart item not found.");
      if (target.participantId !== participant.id) {
        throw new Error("You can only remove your own items.");
      }
      nextRoom.items = room.items.filter((i) => i.id !== input.cartItemId);
    }

    // Reset participant's payment to PENDING if they modify their items
    nextRoom.participants = room.participants.map((p) =>
      p.id === participant.id && p.paymentStatus === "PAID"
        ? { ...p, paymentStatus: "PENDING", paidAt: null, paymentReference: null }
        : p
    );
  }

  getRoomsMap().set(roomId, nextRoom);
  persistRoomsToDisk();
  notifyRoom(nextRoom);

  const restaurant = SEED_RESTAURANTS.find((r) => r.id === nextRoom.restaurantId);
  return { room: nextRoom, bill: calculateSquadBill(nextRoom, restaurant) };
}

export function simulateParticipantPayment(
  roomId: string,
  input: {
    participantId: string;
    paymentMethod: PaymentMethod;
    outcome?: Extract<SquadPaymentStatus, "PAID" | "FAILED" | "CANCELLED">;
  }
): { room: SquadRoom; bill: GroupBillSummary } {
  const existing = getRoomWithBill(roomId);
  if (!existing) throw new Error("Squad room not found.");
  const { room, bill } = existing;

  if (room.status === "EXPIRED") throw new Error("This Squad room has expired.");
  if (room.status !== "OPEN") {
    throw new Error("Room is already submitted.");
  }

  const participant = room.participants.find(
    (p) => p.id === input.participantId && p.status === "ACTIVE"
  );
  if (!participant) throw new Error("Active participant not found.");

  if (participant.paymentStatus === "PAID") {
    throw new Error("Duplicate payment blocked: you have already paid.");
  }

  const share = bill.individualShares.find(
    (s) => s.participantId === participant.id
  );
  if (!share || share.totalPayable <= 0) {
    throw new Error("Add at least one item before paying your share.");
  }

  const outcome = input.outcome ?? "PAID";
  const nextRoom: SquadRoom = {
    ...room,
    participants: room.participants.map((p) =>
      p.id === participant.id
        ? {
            ...p,
            paymentStatus: outcome,
            paymentMethod: input.paymentMethod,
            paidAt: outcome === "PAID" ? new Date().toISOString() : null,
            paymentReference:
              outcome === "PAID"
                ? `DEMO-${Math.floor(100000 + Math.random() * 900000)}`
                : null,
          }
        : p
    ),
  };

  getRoomsMap().set(roomId, nextRoom);
  persistRoomsToDisk();
  notifyRoom(nextRoom);

  const restaurant = SEED_RESTAURANTS.find((r) => r.id === nextRoom.restaurantId);
  return { room: nextRoom, bill: calculateSquadBill(nextRoom, restaurant) };
}

export async function submitSquadGroupOrder(
  roomId: string,
  ownerId: string
): Promise<{ room: SquadRoom; bill: GroupBillSummary; order: Order }> {
  const existing = getRoomWithBill(roomId);
  if (!existing) throw new Error("Squad room not found.");
  const { room, bill } = existing;

  if (room.status === "SUBMITTED" && room.submittedOrder) {
    throw new Error("Duplicate submission blocked: group order already placed.");
  }
  if (room.status === "EXPIRED") {
    throw new Error("Cannot submit an expired Squad room.");
  }
  if (room.ownerId !== ownerId) {
    throw new Error("Only the room owner can submit the group order.");
  }
  if (bill.groupSubtotal <= 0) {
    throw new Error("Cannot submit an empty group cart.");
  }

  const restaurant = SEED_RESTAURANTS.find((r) => r.id === room.restaurantId);
  if (!restaurant) throw new Error("Restaurant not found.");

  if (bill.groupSubtotal < restaurant.minOrder) {
    throw new Error(
      `Group subtotal must be at least ₹${restaurant.minOrder} for ${restaurant.name}.`
    );
  }

  const unpaid = bill.individualShares.filter(
    (s) => s.itemCount > 0 && s.paymentStatus !== "PAID"
  );
  if (unpaid.length > 0) {
    throw new Error(
      `Waiting for payment from: ${unpaid.map((u) => u.participantName).join(", ")}`
    );
  }

  if (!bill.reconciled) {
    throw new Error("Bill reconciliation mismatch detected.");
  }

  const orderId = `ORD-SQD-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 89)}`;
  const restaurantCoords = {
    lat: restaurant.lat ?? 12.9412,
    lng: restaurant.lng ?? 77.6198,
  };
  const customerCoords = {
    lat: room.deliveryAddress.lat ?? 12.9352,
    lng: room.deliveryAddress.lng ?? 77.6245,
  };

  const route = await calculateRoadRoute(restaurantCoords, customerCoords);
  const simulation = createDeliverySimulation({
    orderId,
    restaurantCoords,
    customerCoords,
    route,
    mode: "accelerated",
  });

  const order: Order = {
    id: orderId,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    items: room.items.map((i) => ({
      menuItemId: i.menuItemId,
      name: i.customization
        ? `${i.name} (${i.customization}) — ${i.participantName}`
        : `${i.name} — ${i.participantName}`,
      price: i.price,
      quantity: i.quantity,
      dietary: i.dietary,
    })),
    subtotal: bill.groupSubtotal,
    deliveryFee: bill.groupDeliveryFee,
    platformFee: bill.groupPlatformFee,
    tax: bill.groupTax,
    discount: bill.groupDiscount,
    couponCode: bill.couponCode,
    total: bill.groupTotal,
    status: "PLACED",
    paymentMethod: "UPI",
    paymentStatus: "PAID_DEMO",
    deliveryAddress: room.deliveryAddress,
    createdAt: new Date().toISOString(),
    estimatedDeliveryMinutes: restaurant.deliveryTimeMinutes,
    simulation,
  };

  const nextRoom: SquadRoom = {
    ...room,
    status: "SUBMITTED",
    submittedOrderId: order.id,
    submittedOrder: order,
  };

  getRoomsMap().set(roomId, nextRoom);
  persistRoomsToDisk();
  notifyRoom(nextRoom);

  return { room: nextRoom, bill, order };
}
