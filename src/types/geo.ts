export type MappingProviderName = "mappls" | "google" | "osm";

export interface LocationRecord {
  id: string;
  label: string;
  formattedAddress: string;
  city: string;
  state: string;
  pincode: string;
  country: "India";
  lat: number;
  lng: number;
  source: MappingProviderName | "preset";
  attribution: string;
}

export interface RealRestaurantRecord {
  id: string;
  externalId: string;
  provider: MappingProviderName;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode?: string;
  lat: number;
  lng: number;
  distanceKm?: number;
  cuisines: string[];
  rating?: number;
  openingHours?: string;
  imageUrl?: string;
  attribution: string;
  hasVerifiedMenu: false;
}

export interface GeoApiResponse<T> {
  data: T;
  provider: MappingProviderName | "preset-fallback";
  isLive: boolean;
  fallbackUsed: boolean;
  fallbackReason?: string;
  cached: boolean;
  attribution: string;
}
