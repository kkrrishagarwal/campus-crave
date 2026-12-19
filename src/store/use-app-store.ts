"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { calculateBillBreakdown, PLATFORM_FEE } from "@/lib/data/pricing";
import { persistOrder, persistOrderStatus } from "@/lib/data/repository";
import {
  CAMPUS_LOCATIONS,
  DEFAULT_SAVED_ADDRESSES,
  DEFAULT_STUDENT_PROFILE,
  SEED_ORDERS,
} from "@/lib/data/seed";
import { VERIFIED_COLLEGES } from "@/lib/colleges/catalog";
import { INDIA_PRESET_LOCATIONS } from "@/lib/geo/indian-cities";
import type { AuthUser, CampusRecord, CollegeRecord, DiscoveryRadiusKm } from "@/types/college";
import {
  changeSimulationSpeed,
  computeSimulationSnapshot,
  createDeliverySimulation,
  pauseSimulation,
  restartSimulation,
  resumeSimulation,
} from "@/lib/simulation/engine";
import type { LocationRecord, MappingProviderName } from "@/types/geo";
import type {
  CartItem,
  DeliveryAddress,
  MenuItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Restaurant,
  RoutePlan,
  SavedAddress,
  StudentProfile,
} from "@/types";

export { PLATFORM_FEE };

const SIM_CHANNEL_NAME = "orova-sim-sync";

function broadcastSimulationSync(orderId: string) {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return;
  }
  try {
    const ch = new BroadcastChannel(SIM_CHANNEL_NAME);
    ch.postMessage({ type: "SIM_UPDATED", orderId });
    ch.close();
  } catch {
    // ignore BroadcastChannel errors
  }
}

function createSafeLocalStorage(): StateStorage {
  return {
    getItem: (name) => {
      if (typeof window === "undefined") return null;
      try {
        const raw = window.localStorage.getItem(name);
        if (!raw) return null;
        JSON.parse(raw);
        return raw;
      } catch (err) {
        console.warn("Corrupted localStorage detected, resetting:", err);
        try {
          window.localStorage.removeItem(name);
        } catch {
          // ignore cleanup failure
        }
        return null;
      }
    },
    setItem: (name, value) => {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(name, value);
      } catch (err) {
        console.warn("Failed to persist to localStorage:", err);
      }
    },
    removeItem: (name) => {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.removeItem(name);
      } catch {
        // ignore
      }
    },
  };
}

interface PlaceOrderInput {
  restaurant: Restaurant;
  deliveryAddress: DeliveryAddress;
  paymentMethod: PaymentMethod;
}

export interface ReorderResult {
  conflict: boolean;
  restoredCount: number;
  unavailableItems: string[];
  restaurant?: Restaurant;
  itemsToRestore?: CartItem[];
}

export type SimulationControlAction =
  | "start"
  | "pause"
  | "resume"
  | "restart"
  | "speed_accelerated"
  | "speed_normal"
  | "cancel";

interface AppState {
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;

  authUser: AuthUser | null;
  setAuthUser: (user: AuthUser | null) => void;
  logoutUser: () => Promise<void>;
  selectedCollege: CollegeRecord | null;
  selectedCampus: CampusRecord | null;
  discoveryRadiusKm: DiscoveryRadiusKm;
  setCollegeDiscovery: (college: CollegeRecord, campus: CampusRecord, radiusKm?: DiscoveryRadiusKm) => void;
  setDiscoveryRadiusKm: (radiusKm: DiscoveryRadiusKm) => void;
  completeOnboarding: () => Promise<void>;

  selectedLocation: string;
  setSelectedLocation: (location: string) => void;
  selectedLocationRecord: LocationRecord;
  setSelectedLocationRecord: (loc: LocationRecord) => void;
  preferredProvider: MappingProviderName;
  setPreferredProvider: (provider: MappingProviderName) => void;
  appliedPromoCode: string | null;
  setAppliedPromoCode: (code: string | null) => void;

  savedAddresses: SavedAddress[];
  selectedAddressId: string | null;
  addAddress: (address: Omit<SavedAddress, "id">) => SavedAddress;
  updateAddress: (id: string, updates: Partial<Omit<SavedAddress, "id">>) => void;
  deleteAddress: (id: string) => void;
  selectAddress: (id: string) => void;

  cart: CartItem[];
  cartRestaurantId: string | null;
  cartRestaurantName: string | null;
  addToCart: (item: MenuItem, restaurant: Restaurant) => { conflict: boolean };
  replaceCartWithItem: (item: MenuItem, restaurant: Restaurant) => void;
  replaceCartWithItems: (items: CartItem[], restaurant: Restaurant) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  removeFromCart: (menuItemId: string) => void;
  clearCart: () => void;

  orders: Order[];
  isPlacingOrder: boolean;
  placeOrder: (input: PlaceOrderInput) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  syncOrderSimulation: (orderId: string, nowMs?: number) => void;
  controlOrderSimulation: (
    orderId: string,
    action: SimulationControlAction,
    nowMs?: number
  ) => void;
  updateOrderRoute: (orderId: string, route: RoutePlan) => void;
  upsertExternalOrder: (order: Order) => void;
  getOrderById: (orderId: string) => Order | undefined;
  reorderFromOrder: (
    order: Order,
    allMenuItems: MenuItem[],
    allRestaurants: Restaurant[]
  ) => ReorderResult;

  profile: StudentProfile;
  updateProfile: (updates: Partial<StudentProfile>) => void;
  resetDemoData: () => void;
}

let inFlightOrderPromise: Promise<Order> | null = null;

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),

      authUser: null,
      setAuthUser: (user) =>
        set((state) => ({
          authUser: user,
          profile: user
            ? {
                ...state.profile,
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
              }
            : state.profile,
        })),
      logoutUser: async () => {
        if (typeof fetch === "function") {
          await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        }
        set({ authUser: null });
      },
      selectedCollege: VERIFIED_COLLEGES[0],
      selectedCampus: VERIFIED_COLLEGES[0].campuses[0],
      discoveryRadiusKm: 3,
      setCollegeDiscovery: (college, campus, radiusKm) =>
        set((state) => ({
          selectedCollege: college,
          selectedCampus: campus,
          discoveryRadiusKm: radiusKm ?? state.discoveryRadiusKm,
          selectedLocation: `${college.shortName} — ${campus.campusName}`,
          selectedLocationRecord: {
            id: campus.id,
            label: `${college.shortName} (${campus.campusName})`,
            formattedAddress: campus.fullAddress,
            city: campus.city,
            state: campus.state,
            pincode: campus.pincode,
            country: "India",
            lat: campus.lat,
            lng: campus.lng,
            source: campus.source === "osm" ? "osm" : "preset",
            attribution: "Selected College Campus",
          },
          profile: {
            ...state.profile,
            collegeName: college.name,
          },
        })),
      setDiscoveryRadiusKm: (radiusKm) => set({ discoveryRadiusKm: radiusKm }),
      completeOnboarding: async () => {
        if (typeof fetch === "function") {
          await fetch("/api/auth/onboarding", { method: "POST" }).catch(() => {});
        }
        set((state) => ({
          authUser: state.authUser
            ? { ...state.authUser, onboardingCompleted: true }
            : null,
        }));
      },

      selectedLocation: `${VERIFIED_COLLEGES[0].shortName} — ${VERIFIED_COLLEGES[0].campuses[0].campusName}`,
      setSelectedLocation: (location) => set({ selectedLocation: location }),
      selectedLocationRecord: {
        id: VERIFIED_COLLEGES[0].campuses[0].id,
        label: `${VERIFIED_COLLEGES[0].shortName} (${VERIFIED_COLLEGES[0].campuses[0].campusName})`,
        formattedAddress: VERIFIED_COLLEGES[0].campuses[0].fullAddress,
        city: VERIFIED_COLLEGES[0].campuses[0].city,
        state: VERIFIED_COLLEGES[0].campuses[0].state,
        pincode: VERIFIED_COLLEGES[0].campuses[0].pincode,
        country: "India",
        lat: VERIFIED_COLLEGES[0].campuses[0].lat,
        lng: VERIFIED_COLLEGES[0].campuses[0].lng,
        source: "preset",
        attribution: "Selected College Campus",
      },
      setSelectedLocationRecord: (loc) =>
        set({ selectedLocationRecord: loc, selectedLocation: loc.label }),
      preferredProvider: "mappls",
      setPreferredProvider: (provider) => set({ preferredProvider: provider }),
      appliedPromoCode: null,
      setAppliedPromoCode: (code) =>
        set({ appliedPromoCode: code ? code.trim().toUpperCase() : null }),

      savedAddresses: DEFAULT_SAVED_ADDRESSES,
      selectedAddressId: DEFAULT_SAVED_ADDRESSES[0].id,

      addAddress: (address) => {
        const created: SavedAddress = {
          ...address,
          id: `addr-${Date.now()}`,
        };
        set((state) => ({
          savedAddresses: [created, ...state.savedAddresses],
          selectedAddressId: created.id,
        }));
        return created;
      },

      updateAddress: (id, updates) => {
        set((state) => ({
          savedAddresses: state.savedAddresses.map((addr) =>
            addr.id === id ? { ...addr, ...updates } : addr
          ),
        }));
      },

      deleteAddress: (id) => {
        set((state) => {
          const remaining = state.savedAddresses.filter((a) => a.id !== id);
          const nextSelected =
            state.selectedAddressId === id
              ? (remaining[0]?.id ?? null)
              : state.selectedAddressId;
          return {
            savedAddresses: remaining,
            selectedAddressId: nextSelected,
          };
        });
      },

      selectAddress: (id) => set({ selectedAddressId: id }),

      cart: [],
      cartRestaurantId: null,
      cartRestaurantName: null,

      addToCart: (item, restaurant) => {
        const state = get();
        if (
          state.cartRestaurantId &&
          state.cartRestaurantId !== restaurant.id &&
          state.cart.length > 0
        ) {
          return { conflict: true };
        }

        const existing = state.cart.find((c) => c.menuItem.id === item.id);
        if (existing) {
          set({
            cart: state.cart.map((c) =>
              c.menuItem.id === item.id
                ? { ...c, quantity: c.quantity + 1 }
                : c
            ),
          });
        } else {
          set({
            cartRestaurantId: restaurant.id,
            cartRestaurantName: restaurant.name,
            cart: [
              ...state.cart,
              {
                menuItem: item,
                restaurantId: restaurant.id,
                restaurantName: restaurant.name,
                quantity: 1,
              },
            ],
          });
        }
        return { conflict: false };
      },

      replaceCartWithItem: (item, restaurant) => {
        set({
          cartRestaurantId: restaurant.id,
          cartRestaurantName: restaurant.name,
          appliedPromoCode: null,
          cart: [
            {
              menuItem: item,
              restaurantId: restaurant.id,
              restaurantName: restaurant.name,
              quantity: 1,
            },
          ],
        });
      },

      replaceCartWithItems: (items, restaurant) => {
        set({
          cartRestaurantId: restaurant.id,
          cartRestaurantName: restaurant.name,
          appliedPromoCode: null,
          cart: items,
        });
      },

      updateQuantity: (menuItemId, quantity) => {
        if (quantity <= 0) {
          get().removeFromCart(menuItemId);
          return;
        }
        set((state) => ({
          cart: state.cart.map((c) =>
            c.menuItem.id === menuItemId ? { ...c, quantity } : c
          ),
        }));
      },

      removeFromCart: (menuItemId) => {
        set((state) => {
          const nextCart = state.cart.filter(
            (c) => c.menuItem.id !== menuItemId
          );
          return {
            cart: nextCart,
            cartRestaurantId:
              nextCart.length === 0 ? null : state.cartRestaurantId,
            cartRestaurantName:
              nextCart.length === 0 ? null : state.cartRestaurantName,
            appliedPromoCode:
              nextCart.length === 0 ? null : state.appliedPromoCode,
          };
        });
      },

      clearCart: () =>
        set({
          cart: [],
          cartRestaurantId: null,
          cartRestaurantName: null,
          appliedPromoCode: null,
        }),

      orders: SEED_ORDERS,
      isPlacingOrder: false,

      placeOrder: async ({ restaurant, deliveryAddress, paymentMethod }) => {
        if (inFlightOrderPromise) {
          return inFlightOrderPromise;
        }

        const state = get();
        if (state.cart.length === 0) {
          throw new Error("Cannot place an order with an empty cart.");
        }

        set({ isPlacingOrder: true });

        inFlightOrderPromise = (async () => {
          try {
            const bill = calculateBillBreakdown(
              state.cart,
              restaurant,
              state.appliedPromoCode
            );

            const orderId = `ORD-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;
            const restaurantCoords = {
              lat: restaurant.lat ?? 12.9412,
              lng: restaurant.lng ?? 77.6198,
            };
            const customerCoords = {
              lat: deliveryAddress.lat ?? state.selectedLocationRecord.lat,
              lng: deliveryAddress.lng ?? state.selectedLocationRecord.lng,
            };

            const simulation = createDeliverySimulation({
              orderId,
              restaurantCoords,
              customerCoords,
              mode: "accelerated",
            });

            const order: Order = {
              id: orderId,
              restaurantId: restaurant.id,
              restaurantName: restaurant.name,
              items: state.cart.map((c) => ({
                menuItemId: c.menuItem.id,
                name: c.menuItem.name,
                price: c.menuItem.price,
                quantity: c.quantity,
                dietary: c.menuItem.dietary,
              })),
              subtotal: bill.subtotal,
              deliveryFee: bill.deliveryFee,
              platformFee: bill.platformFee,
              tax: bill.tax,
              discount: bill.discount,
              couponCode: bill.appliedCouponCode,
              total: bill.total,
              status: "PLACED",
              paymentMethod,
              paymentStatus:
                paymentMethod === "COD" ? "PENDING_COD" : "PAID_DEMO",
              deliveryAddress,
              createdAt: new Date().toISOString(),
              estimatedDeliveryMinutes: restaurant.deliveryTimeMinutes,
              simulation,
            };

            await persistOrder(order);

            set((prev) => ({
              orders: [order, ...prev.orders],
              cart: [],
              cartRestaurantId: null,
              cartRestaurantName: null,
              appliedPromoCode: null,
            }));

            // Fetch real road route asynchronously in browser if available
            if (typeof window !== "undefined" && typeof fetch === "function") {
              const params = new URLSearchParams({
                originLat: String(restaurantCoords.lat),
                originLng: String(restaurantCoords.lng),
                destLat: String(customerCoords.lat),
                destLng: String(customerCoords.lng),
              });
              fetch(`/api/geo/route?${params.toString()}`)
                .then((r) => (r.ok ? r.json() : null))
                .then((routePlan: RoutePlan | null) => {
                  if (routePlan && routePlan.points?.length >= 2) {
                    get().updateOrderRoute(orderId, routePlan);
                  }
                })
                .catch(() => {
                  // keep simulated fallback route
                });
            }

            broadcastSimulationSync(orderId);
            return order;
          } finally {
            set({ isPlacingOrder: false });
            inFlightOrderPromise = null;
          }
        })();

        return inFlightOrderPromise;
      },

      updateOrderStatus: async (orderId, status) => {
        await persistOrderStatus(orderId, status);
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, status } : o
          ),
        }));
      },

      syncOrderSimulation: (orderId, nowMs = Date.now()) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order || !order.simulation) return;
        if (
          order.status === "CANCELLED" ||
          order.simulation.playback === "cancelled" ||
          order.simulation.playback === "completed"
        ) {
          return;
        }

        const snap = computeSimulationSnapshot(order.simulation, nowMs);
        const nextPlayback = snap.isCompleted
          ? ("completed" as const)
          : order.simulation.playback;

        if (
          order.status !== snap.currentStatus ||
          order.simulation.playback !== nextPlayback
        ) {
          persistOrderStatus(orderId, snap.currentStatus).catch(() => {});
          set((state) => ({
            orders: state.orders.map((o) =>
              o.id === orderId && o.simulation
                ? {
                    ...o,
                    status: snap.currentStatus,
                    simulation: { ...o.simulation, playback: nextPlayback },
                  }
                : o
            ),
          }));
        }
      },

      controlOrderSimulation: (orderId, action, nowMs = Date.now()) => {
        set((state) => ({
          orders: state.orders.map((o) => {
            if (o.id !== orderId) return o;
            const sim =
              o.simulation ??
              createDeliverySimulation({
                orderId: o.id,
                nowMs,
              });

            let nextSim = sim;
            let nextStatus = o.status;

            switch (action) {
              case "start":
                nextSim =
                  sim.playback === "paused"
                    ? resumeSimulation(sim, nowMs)
                    : restartSimulation(sim, nowMs);
                nextStatus = computeSimulationSnapshot(nextSim, nowMs).currentStatus;
                break;
              case "pause":
                nextSim = pauseSimulation(sim, nowMs);
                break;
              case "resume":
                nextSim = resumeSimulation(sim, nowMs);
                break;
              case "restart":
                nextSim = restartSimulation(sim, nowMs);
                nextStatus = "PLACED";
                break;
              case "speed_accelerated":
                nextSim = changeSimulationSpeed(sim, "accelerated", nowMs);
                break;
              case "speed_normal":
                nextSim = changeSimulationSpeed(sim, "normal", nowMs);
                break;
              case "cancel":
                nextSim = { ...sim, playback: "cancelled" };
                nextStatus = "CANCELLED";
                break;
            }

            return {
              ...o,
              status: nextStatus,
              simulation: nextSim,
            };
          }),
        }));
        broadcastSimulationSync(orderId);
      },

      upsertExternalOrder: (order) => {
        set((state) => {
          const exists = state.orders.some((o) => o.id === order.id);
          if (exists) return state;
          return { orders: [order, ...state.orders] };
        });
      },

      updateOrderRoute: (orderId, route) => {
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId && o.simulation
              ? {
                  ...o,
                  simulation: {
                    ...o.simulation,
                    route,
                  },
                }
              : o
          ),
        }));
      },

      getOrderById: (orderId) => {
        return get().orders.find((o) => o.id === orderId);
      },

      reorderFromOrder: (order, allMenuItems, allRestaurants) => {
        const restaurant = allRestaurants.find(
          (r) => r.id === order.restaurantId && r.isOpen
        );
        if (!restaurant) {
          return {
            conflict: false,
            restoredCount: 0,
            unavailableItems: order.items.map((i) => i.name),
          };
        }

        const unavailableItems: string[] = [];
        const itemsToRestore: CartItem[] = [];

        for (const orderItem of order.items) {
          const liveItem = allMenuItems.find(
            (m) =>
              m.id === orderItem.menuItemId &&
              m.restaurantId === restaurant.id &&
              m.isAvailable
          );
          if (!liveItem) {
            unavailableItems.push(orderItem.name);
            continue;
          }
          itemsToRestore.push({
            menuItem: liveItem,
            restaurantId: restaurant.id,
            restaurantName: restaurant.name,
            quantity: orderItem.quantity,
          });
        }

        if (itemsToRestore.length === 0) {
          return {
            conflict: false,
            restoredCount: 0,
            unavailableItems,
            restaurant,
          };
        }

        const state = get();
        if (
          state.cartRestaurantId &&
          state.cartRestaurantId !== restaurant.id &&
          state.cart.length > 0
        ) {
          return {
            conflict: true,
            restoredCount: itemsToRestore.length,
            unavailableItems,
            restaurant,
            itemsToRestore,
          };
        }

        set({
          cartRestaurantId: restaurant.id,
          cartRestaurantName: restaurant.name,
          cart: itemsToRestore,
        });

        return {
          conflict: false,
          restoredCount: itemsToRestore.length,
          unavailableItems,
          restaurant,
          itemsToRestore,
        };
      },

      profile: DEFAULT_STUDENT_PROFILE,

      updateProfile: (updates) =>
        set((state) => ({
          profile: { ...state.profile, ...updates },
        })),

      resetDemoData: () =>
        set({
          selectedLocation: `${VERIFIED_COLLEGES[0].shortName} — ${VERIFIED_COLLEGES[0].campuses[0].campusName}`,
          selectedLocationRecord: {
        id: VERIFIED_COLLEGES[0].campuses[0].id,
        label: `${VERIFIED_COLLEGES[0].shortName} (${VERIFIED_COLLEGES[0].campuses[0].campusName})`,
        formattedAddress: VERIFIED_COLLEGES[0].campuses[0].fullAddress,
        city: VERIFIED_COLLEGES[0].campuses[0].city,
        state: VERIFIED_COLLEGES[0].campuses[0].state,
        pincode: VERIFIED_COLLEGES[0].campuses[0].pincode,
        country: "India",
        lat: VERIFIED_COLLEGES[0].campuses[0].lat,
        lng: VERIFIED_COLLEGES[0].campuses[0].lng,
        source: "preset",
        attribution: "Selected College Campus",
      },
          preferredProvider: "mappls",
          appliedPromoCode: null,
          savedAddresses: DEFAULT_SAVED_ADDRESSES,
          selectedAddressId: DEFAULT_SAVED_ADDRESSES[0].id,
          cart: [],
          cartRestaurantId: null,
          cartRestaurantName: null,
          orders: SEED_ORDERS,
          profile: DEFAULT_STUDENT_PROFILE,
        }),
    }),
    {
      name: "orova-storage",
      storage: createJSONStorage(() => createSafeLocalStorage()),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
