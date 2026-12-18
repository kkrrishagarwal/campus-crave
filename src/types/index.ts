import type { AddressType } from "@/types/college";
export type DietaryType = "veg" | "non-veg" | "egg";

export type PriceRangeTier = "budget" | "mid" | "premium";

export type OrderStatus =
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "PARTNER_ASSIGNED"
  | "TRAVELLING_TO_RESTAURANT"
  | "PICKED_UP"
  | "TRAVELLING_TO_CUSTOMER"
  | "ARRIVED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentMethod = "UPI" | "CARD" | "COD";

export type PaymentStatus = "PAID_DEMO" | "PENDING_COD";

export type SimulationSpeedMode = "accelerated" | "normal";
export type SimulationPlaybackState =
  | "running"
  | "paused"
  | "completed"
  | "cancelled"
  | "failed";

export interface StageRecord {
  status: Exclude<OrderStatus, "CANCELLED">;
  label: string;
  description: string;
  startedAt: string;
  endedAt: string;
  durationMs: number;
}

export interface SimulatedDriverProfile {
  id: string;
  name: string;
  avatarInitials: string;
  vehicleType: string;
  registrationNumber: string; // Clearly labelled as fictional
  simulatedPhone: string;
  assignmentStatus: string;
  isSimulated: true;
}

export interface RouteCoordinate {
  lat: number;
  lng: number;
}

export interface RoutePlan {
  provider: "mappls" | "google" | "osrm" | "simulated-fallback";
  isLiveRoute: boolean;
  fallbackUsed: boolean;
  fallbackReason?: string;
  attribution: string;
  points: RouteCoordinate[];
  distanceKm: number;
  durationMinutes: number;
  instructions: string[];
}

export interface DeliverySimulationState {
  mode: SimulationSpeedMode;
  playback: SimulationPlaybackState;
  startedAtMs: number;
  pausedAtMs: number | null;
  accumulatedPausedMs: number;
  stages: StageRecord[];
  driver: SimulatedDriverProfile;
  route: RoutePlan;
  restaurantCoords: RouteCoordinate;
  customerCoords: RouteCoordinate;
  errorMessage?: string;
}

export interface FoodCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  accentColor: string;
}

export interface PromoOffer {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  discountPercent: number;
  minOrder: number;
  maxDiscount: number;
  badge: string;
  expiresAt: string;
  eligibleCategories?: string[];
}

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  image: string;
  cuisine: string[];
  description: string;
  rating: number;
  reviewCount: number;
  deliveryTimeMinutes: number;
  deliveryFee: number;
  minOrder: number;
  priceForTwo: number;
  priceRange: PriceRangeTier;
  isOpen: boolean;
  campusZone: string;
  lat?: number;
  lng?: number;
  isVegOnly: boolean;
  isPopular?: boolean;
  isRecommended?: boolean;
  tags: string[];
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  image: string;
  description: string;
  price: number;
  category: string;
  dietary: DietaryType;
  isAvailable: boolean;
  isBestseller?: boolean;
  isPopular?: boolean;
  prepTimeMinutes: number;
}

export interface CartItem {
  menuItem: MenuItem;
  restaurantId: string;
  restaurantName: string;
  quantity: number;
}

export interface DeliveryAddress {
  hostelOrBlock: string;
  roomOrLandmark: string;
  phone: string;
  instructions?: string;
  city?: string;
  state?: string;
  pincode?: string;
  lat?: number;
  lng?: number;
}

export interface SavedAddress extends DeliveryAddress {
  id: string;
  label: string;
  addressType?: AddressType;
  isDefault?: boolean;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  dietary: DietaryType;
}

export interface Order {
  id: string;
  restaurantId: string;
  restaurantName: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  tax: number;
  discount: number;
  couponCode?: string | null;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  deliveryAddress: DeliveryAddress;
  createdAt: string;
  estimatedDeliveryMinutes: number;
  simulation?: DeliverySimulationState;
}

export interface StudentProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  collegeName: string;
  hostelOrBlock: string;
  roomNumber: string;
  rollNumber: string;
}
