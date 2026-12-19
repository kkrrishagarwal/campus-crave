import fs from "fs";
import path from "path";
import { TAX_RATE } from "@/lib/data/pricing";
import { SEED_MENU_ITEMS, SEED_RESTAURANTS } from "@/lib/data/seed";
import { createDeliverySimulation } from "@/lib/simulation/engine";
import type { Order, PaymentMethod } from "@/types";
import type { BatchParticipantEntry, BatchRun } from "@/types/batch";

const DATA_DIR = path.join(process.cwd(), ".data");
const BATCH_FILE = path.join(DATA_DIR, "batch-runs.json");

const SEED_BATCH_RUNS: BatchRun[] = [
  {
    id: "BATCH-H4-EVE",
    title: "Hostel 4 Evening Batch Run",
    restaurantId: "rest-night-canteen",
    restaurantName: "Hostel 4 Night Canteen",
    campusDropPoint: "Hostel 4 Main Gate",
    deliveryWindow: "8:30 PM – 9:00 PM",
    standardDeliveryFee: 25,
    batchDeliveryFee: 5,
    savingsPerStudent: 20,
    maxParticipants: 15,
    status: "OPEN",
    entries: [
      {
        id: "bp-seed-1",
        studentName: "Riya Verma",
        menuItemId: "item-nc-1",
        itemName: "Cheese Masala Maggi",
        quantity: 1,
        itemTotal: 65,
        batchFee: 5,
        tax: 3,
        totalPaid: 73,
        paymentMethod: "UPI",
        paymentStatus: "PAID_DEMO",
        orderId: "ORD-BAT-101",
        joinedAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
      },
      {
        id: "bp-seed-2",
        studentName: "Kabir Mehta",
        menuItemId: "item-nc-2",
        itemName: "Double Egg Chicken Roll",
        quantity: 1,
        itemTotal: 120,
        batchFee: 5,
        tax: 6,
        totalPaid: 131,
        paymentMethod: "UPI",
        paymentStatus: "PAID_DEMO",
        orderId: "ORD-BAT-102",
        joinedAt: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
      },
    ],
  },
  {
    id: "BATCH-LIB-LATE",
    title: "Central Library Study Break Run",
    restaurantId: "rest-chai-samosa-adda",
    restaurantName: "Chai & Samosa Adda",
    campusDropPoint: "Central Library Steps",
    deliveryWindow: "9:30 PM – 10:00 PM",
    standardDeliveryFee: 20,
    batchDeliveryFee: 5,
    savingsPerStudent: 15,
    maxParticipants: 12,
    status: "OPEN",
    entries: [
      {
        id: "bp-seed-3",
        studentName: "Ananya Iyer",
        menuItemId: "item-cs-2",
        itemName: "Bombay Cheese Grill Sandwich",
        quantity: 1,
        itemTotal: 90,
        batchFee: 5,
        tax: 5,
        totalPaid: 100,
        paymentMethod: "UPI",
        paymentStatus: "PAID_DEMO",
        orderId: "ORD-BAT-103",
        joinedAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
      },
    ],
  },
  {
    id: "BATCH-QUAD-NOON",
    title: "Academic Quad Tiffin Batch",
    restaurantId: "rest-annapurna-tiffins",
    restaurantName: "Annapurna South Tiffins",
    campusDropPoint: "Academic Quad Porch",
    deliveryWindow: "1:00 PM – 1:30 PM",
    standardDeliveryFee: 25,
    batchDeliveryFee: 8,
    savingsPerStudent: 17,
    maxParticipants: 10,
    status: "OPEN",
    entries: [],
  },
];

const globalBatch = globalThis as unknown as { __orovaBatches?: BatchRun[] };

function loadBatches(): BatchRun[] {
  if (!globalBatch.__orovaBatches) {
    try {
      if (fs.existsSync(BATCH_FILE)) {
        globalBatch.__orovaBatches = JSON.parse(
          fs.readFileSync(BATCH_FILE, "utf8")
        ) as BatchRun[];
      }
    } catch {
      // ignore corrupted cache
    }
    if (!globalBatch.__orovaBatches) {
      globalBatch.__orovaBatches = SEED_BATCH_RUNS;
      saveBatches(globalBatch.__orovaBatches);
    }
  }
  return globalBatch.__orovaBatches;
}

function saveBatches(runs: BatchRun[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(BATCH_FILE, JSON.stringify(runs, null, 2));
  } catch {
    // ignore
  }
}

export function listBatchRuns(): BatchRun[] {
  return loadBatches();
}

export function joinBatchRun(input: {
  batchId: string;
  studentName: string;
  menuItemId: string;
  quantity: number;
  paymentMethod: PaymentMethod;
  phone: string;
}): { batch: BatchRun; entry: BatchParticipantEntry; order: Order } {
  const runs = loadBatches();
  const idx = runs.findIndex((r) => r.id === input.batchId);
  if (idx === -1) throw new Error("Batch run not found.");

  const batch = runs[idx];
  if (batch.status !== "OPEN") {
    throw new Error("This batch run has already been dispatched.");
  }
  if (batch.entries.length >= batch.maxParticipants) {
    throw new Error("This batch run is full.");
  }

  const menuItem = SEED_MENU_ITEMS.find(
    (m) => m.id === input.menuItemId && m.restaurantId === batch.restaurantId
  );
  if (!menuItem || !menuItem.isAvailable) {
    throw new Error("Selected dish is not available in this batch.");
  }

  const restaurant = SEED_RESTAURANTS.find((r) => r.id === batch.restaurantId);
  const itemTotal = menuItem.price * input.quantity;
  const tax = Math.round(itemTotal * TAX_RATE);
  const totalPaid = itemTotal + batch.batchDeliveryFee + tax;
  const orderId = `ORD-BAT-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 89)}`;

  const entry: BatchParticipantEntry = {
    id: `bp-${Date.now()}`,
    studentName: input.studentName.trim(),
    menuItemId: menuItem.id,
    itemName: menuItem.name,
    quantity: input.quantity,
    itemTotal,
    batchFee: batch.batchDeliveryFee,
    tax,
    totalPaid,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentMethod === "COD" ? "PENDING_COD" : "PAID_DEMO",
    orderId,
    joinedAt: new Date().toISOString(),
  };

  const order: Order = {
    id: orderId,
    restaurantId: batch.restaurantId,
    restaurantName: batch.restaurantName,
    items: [
      {
        menuItemId: menuItem.id,
        name: `${menuItem.name} (${batch.title})`,
        price: menuItem.price,
        quantity: input.quantity,
        dietary: menuItem.dietary,
      },
    ],
    subtotal: itemTotal,
    deliveryFee: batch.batchDeliveryFee,
    platformFee: 0,
    tax,
    discount: 0,
    couponCode: null,
    total: totalPaid,
    status: "PLACED",
    paymentMethod: input.paymentMethod,
    paymentStatus: entry.paymentStatus,
    deliveryAddress: {
      hostelOrBlock: batch.campusDropPoint,
      roomOrLandmark: batch.deliveryWindow,
      phone: input.phone,
    },
    createdAt: new Date().toISOString(),
    estimatedDeliveryMinutes: restaurant?.deliveryTimeMinutes ?? 25,
    simulation: createDeliverySimulation({
      orderId,
      mode: "accelerated",
    }),
  };

  const updated: BatchRun = {
    ...batch,
    entries: [...batch.entries, entry],
  };
  runs[idx] = updated;
  saveBatches(runs);

  return { batch: updated, entry, order };
}
