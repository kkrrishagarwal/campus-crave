import { NextResponse } from "next/server";
import { searchAllIndianColleges } from "@/lib/colleges/catalog";
import { getServerGeoEnv } from "@/lib/env";
import type { CollegeRecord } from "@/types/college";

interface NominatimItem {
  place_id: number;
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state_district?: string;
    state?: string;
    postcode?: string;
  };
}

async function queryNominatim(
  searchText: string,
  userAgent: string
): Promise<NominatimItem[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", searchText);
  url.searchParams.set("countrycodes", "in");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "6");

  const res = await fetch(url.toString(), {
    headers: {
      "User-Agent": userAgent,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return [];
  return (await res.json()) as NominatimItem[];
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawQ = (searchParams.get("q") ?? "").trim();
  const cleanQ = rawQ.replace(/[.,;]+$/g, "").trim();
  const includeLive = searchParams.get("live") !== "0";

  const catalogMatches = searchAllIndianColleges(cleanQ);

  if (!includeLive || cleanQ.length < 3) {
    return NextResponse.json({
      colleges: catalogMatches,
      liveResultsIncluded: false,
    });
  }

  try {
    const env = getServerGeoEnv();
    let items = await queryNominatim(cleanQ, env.OSM_USER_AGENT);

    if (
      items.length === 0 &&
      !/\b(college|university|institute|campus|school)\b/i.test(cleanQ)
    ) {
      items = await queryNominatim(`${cleanQ} college`, env.OSM_USER_AGENT);
    }

    const liveColleges: CollegeRecord[] = items
      .filter((i) => Boolean(i.display_name) && Number.isFinite(Number(i.lat)))
      .map((i) => {
        const displayTitle =
          i.name?.trim() || i.display_name.split(",")[0].trim();
        const city =
          i.address?.city ||
          i.address?.town ||
          i.address?.village ||
          i.address?.state_district ||
          i.address?.county ||
          "India";
        const state = i.address?.state || "";
        const pincode = i.address?.postcode || "";
        const id = `col-osm-${i.place_id}`;
        return {
          id,
          name: displayTitle,
          shortName: displayTitle,
          universityAffiliation: "OpenStreetMap Indian Campus Result",
          campuses: [
            {
              id: `camp-osm-${i.place_id}`,
              collegeId: id,
              campusName: city ? `${city} Campus` : "Main Campus",
              city,
              state,
              pincode,
              fullAddress: i.display_name,
              lat: Number(i.lat),
              lng: Number(i.lon),
              source: "osm",
            },
          ],
        };
      });

    const existingNames = new Set(
      catalogMatches.map((c) => c.name.toLowerCase())
    );
    const merged = [
      ...catalogMatches,
      ...liveColleges.filter((c) => !existingNames.has(c.name.toLowerCase())),
    ];

    return NextResponse.json({
      colleges: merged,
      liveResultsIncluded: liveColleges.length > 0,
    });
  } catch {
    return NextResponse.json({
      colleges: catalogMatches,
      liveResultsIncluded: false,
    });
  }
}
