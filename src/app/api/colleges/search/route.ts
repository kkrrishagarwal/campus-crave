import { NextResponse } from "next/server";
import { searchVerifiedColleges } from "@/lib/colleges/catalog";
import { getServerGeoEnv } from "@/lib/env";
import type { CollegeRecord } from "@/types/college";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const includeLive = searchParams.get("live") !== "0";

  const catalogMatches = searchVerifiedColleges(q);

  if (!includeLive || q.length < 3) {
    return NextResponse.json({
      colleges: catalogMatches,
      liveResultsIncluded: false,
    });
  }

  // Also query live OSM Nominatim for Indian colleges/universities not in the curated list
  try {
    const env = getServerGeoEnv();
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", `${q} college university`);
    url.searchParams.set("countrycodes", "in");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "5");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": env.OSM_USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(5000),
    });

    if (res.ok) {
      const items = (await res.json()) as Array<{
        place_id: number;
        name?: string;
        display_name: string;
        lat: string;
        lon: string;
        address?: {
          city?: string;
          town?: string;
          state?: string;
          postcode?: string;
        };
      }>;

      const liveColleges: CollegeRecord[] = items
        .filter((i) => Boolean(i.name))
        .map((i) => {
          const city = i.address?.city || i.address?.town || "India";
          const state = i.address?.state || "";
          const pincode = i.address?.postcode || "";
          const id = `col-osm-${i.place_id}`;
          return {
            id,
            name: i.name!,
            shortName: i.name!,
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
    }
  } catch {
    // Fallback to verified catalog only
  }

  return NextResponse.json({
    colleges: catalogMatches,
    liveResultsIncluded: false,
  });
}
