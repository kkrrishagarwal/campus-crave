import type { LocationRecord } from "@/types/geo";

export const INDIA_PRESET_LOCATIONS: LocationRecord[] = [
  {
    id: "loc-blr-koramangala",
    label: "Koramangala / Bengaluru",
    formattedAddress: "Koramangala, Bengaluru, Karnataka 560034, India",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560034",
    country: "India",
    lat: 12.9352,
    lng: 77.6245,
    source: "preset",
    attribution: "CampusCrave Indian City Preset",
  },
  {
    id: "loc-bom-powai",
    label: "Powai (IIT Bombay) / Mumbai",
    formattedAddress: "Powai, Mumbai, Maharashtra 400076, India",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400076",
    country: "India",
    lat: 19.1334,
    lng: 72.9133,
    source: "preset",
    attribution: "CampusCrave Indian City Preset",
  },
  {
    id: "loc-del-hauz-khas",
    label: "Hauz Khas (IIT Delhi) / New Delhi",
    formattedAddress: "Hauz Khas, New Delhi, Delhi 110016, India",
    city: "New Delhi",
    state: "Delhi",
    pincode: "110016",
    country: "India",
    lat: 28.545,
    lng: 77.1926,
    source: "preset",
    attribution: "CampusCrave Indian City Preset",
  },
  {
    id: "loc-hyd-gachibowli",
    label: "Gachibowli (IIIT-H) / Hyderabad",
    formattedAddress: "Gachibowli, Hyderabad, Telangana 500032, India",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500032",
    country: "India",
    lat: 17.4455,
    lng: 78.3489,
    source: "preset",
    attribution: "CampusCrave Indian City Preset",
  },
  {
    id: "loc-maa-guindy",
    label: "Guindy (IIT Madras) / Chennai",
    formattedAddress: "Guindy, Chennai, Tamil Nadu 600036, India",
    city: "Chennai",
    state: "Tamil Nadu",
    pincode: "600036",
    country: "India",
    lat: 13.0068,
    lng: 80.2206,
    source: "preset",
    attribution: "CampusCrave Indian City Preset",
  },
  {
    id: "loc-pnq-shivajinagar",
    label: "Shivajinagar / Pune",
    formattedAddress: "Shivajinagar, Pune, Maharashtra 411004, India",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411004",
    country: "India",
    lat: 18.5308,
    lng: 73.8475,
    source: "preset",
    attribution: "CampusCrave Indian City Preset",
  },
  {
    id: "loc-kgp-campus",
    label: "IIT Kharagpur / Kharagpur",
    formattedAddress: "Kharagpur, Paschim Medinipur, West Bengal 721302, India",
    city: "Kharagpur",
    state: "West Bengal",
    pincode: "721302",
    country: "India",
    lat: 22.3149,
    lng: 87.3105,
    source: "preset",
    attribution: "CampusCrave Indian City Preset",
  },
  {
    id: "loc-pilani-campus",
    label: "Vidya Vihar (BITS) / Pilani",
    formattedAddress: "Vidya Vihar, Pilani, Rajasthan 333031, India",
    city: "Pilani",
    state: "Rajasthan",
    pincode: "333031",
    country: "India",
    lat: 28.3639,
    lng: 75.587,
    source: "preset",
    attribution: "CampusCrave Indian City Preset",
  },
];

export function searchPresetLocations(
  query: string,
  pincode?: string
): LocationRecord[] {
  const q = query.trim().toLowerCase();
  const pin = (pincode ?? "").trim();

  return INDIA_PRESET_LOCATIONS.filter((loc) => {
    if (pin && loc.pincode.includes(pin)) return true;
    if (!q) return !pin;
    return (
      loc.label.toLowerCase().includes(q) ||
      loc.city.toLowerCase().includes(q) ||
      loc.state.toLowerCase().includes(q) ||
      loc.pincode.includes(q) ||
      loc.formattedAddress.toLowerCase().includes(q)
    );
  });
}

export function findNearestPresetLocation(
  lat: number,
  lng: number
): LocationRecord {
  let best = INDIA_PRESET_LOCATIONS[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const loc of INDIA_PRESET_LOCATIONS) {
    const d = Math.hypot(loc.lat - lat, loc.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      best = loc;
    }
  }
  return best;
}
