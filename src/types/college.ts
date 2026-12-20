export type AddressType = "hostel" | "pg" | "home" | "custom";

export interface CampusRecord {
  id: string;
  collegeId: string;
  campusName: string;
  city: string;
  state: string;
  pincode: string;
  fullAddress: string;
  lat: number;
  lng: number;
  source: "verified-catalog" | "osm" | "manual-pin";
}

export interface CollegeRecord {
  id: string;
  name: string;
  shortName: string;
  universityAffiliation: string;
  campuses: CampusRecord[];
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  onboardingCompleted: boolean;
}

export interface SupabaseProfileRow {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  college_id: string | null;
  campus_id: string | null;
  delivery_address: {
    label: string;
    addressType: AddressType;
    hostelOrBlock: string;
    roomOrLandmark: string;
    phone: string;
    instructions?: string;
    city?: string;
    state?: string;
    pincode?: string;
  } | null;
  onboarding_completed: boolean;
  created_at?: string;
  updated_at?: string;
}

export type DiscoveryRadiusKm = 1 | 3 | 5 | 10;
