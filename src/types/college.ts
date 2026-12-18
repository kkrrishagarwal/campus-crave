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
  isDemo: boolean;
  onboardingCompleted: boolean;
}

export type DiscoveryRadiusKm = 1 | 3 | 5 | 10;
