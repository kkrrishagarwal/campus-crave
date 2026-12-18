import type {
  LocationRecord,
  MappingProviderName,
  RealRestaurantRecord,
} from "@/types/geo";

export interface MappingProvider {
  name: MappingProviderName;
  attribution: string;
  isConfigured: () => boolean;
  searchAddress: (
    query: string,
    opts?: { pincode?: string; city?: string }
  ) => Promise<LocationRecord[]>;
  reverseGeocode: (lat: number, lng: number) => Promise<LocationRecord | null>;
  nearbyRestaurants: (
    lat: number,
    lng: number,
    opts?: { query?: string; radiusMeters?: number; city?: string }
  ) => Promise<RealRestaurantRecord[]>;
  getPlaceDetails: (
    externalId: string
  ) => Promise<RealRestaurantRecord | null>;
}
