"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  GraduationCap,
  Home,
  MapPin,
  Search,
} from "lucide-react";
import { CampusMap } from "@/components/geo/campus-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VERIFIED_COLLEGES } from "@/lib/colleges/catalog";
import { addressSchema } from "@/lib/schemas/checkout";
import { useAppStore } from "@/store/use-app-store";
import type {
  AddressType,
  CampusRecord,
  CollegeRecord,
  DiscoveryRadiusKm,
} from "@/types/college";

const STAGES = [
  "Welcome",
  "Select College",
  "Confirm Campus",
  "Delivery Address",
  "Launch Discovery",
] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const authUser = useAppStore((s) => s.authUser);
  const selectedCollege = useAppStore((s) => s.selectedCollege);
  const selectedCampus = useAppStore((s) => s.selectedCampus);
  const discoveryRadiusKm = useAppStore((s) => s.discoveryRadiusKm);
  const setCollegeDiscovery = useAppStore((s) => s.setCollegeDiscovery);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const addAddress = useAppStore((s) => s.addAddress);
  const profile = useAppStore((s) => s.profile);

  const [stage, setStage] = useState<number>(1);
  const [collegeQuery, setCollegeQuery] = useState("");
  const [colleges, setColleges] = useState<CollegeRecord[]>(VERIFIED_COLLEGES);
  const [searchingColleges, setSearchingColleges] = useState(false);

  const [draftCollege, setDraftCollege] = useState<CollegeRecord>(
    selectedCollege ?? VERIFIED_COLLEGES[0]
  );
  const [draftCampus, setDraftCampus] = useState<CampusRecord>(
    selectedCampus ?? VERIFIED_COLLEGES[0].campuses[0]
  );
  const [draftRadius, setDraftRadius] = useState<DiscoveryRadiusKm>(
    discoveryRadiusKm ?? 3
  );

  // Stage 4: Optional separate delivery address
  const [addressType, setAddressType] = useState<AddressType>("hostel");
  const [addrLabel, setAddrLabel] = useState("My Hostel Room");
  const [hostelOrBlock, setHostelOrBlock] = useState("");
  const [roomOrLandmark, setRoomOrLandmark] = useState("");
  const [phone, setPhone] = useState(authUser?.phone || profile.phone || "");
  const [addrError, setAddrError] = useState<string | null>(null);
  const [addressSaved, setAddressSaved] = useState(false);

  useEffect(() => {
    const q = collegeQuery.trim();
    const timer = window.setTimeout(async () => {
      setSearchingColleges(true);
      try {
        const res = await fetch(
          `/api/colleges/search?q=${encodeURIComponent(q)}&live=${q.length >= 3 ? "1" : "0"}`
        );
        const json = (await res.json()) as { colleges?: CollegeRecord[] };
        setColleges(json.colleges ?? VERIFIED_COLLEGES);
      } catch {
        setColleges(VERIFIED_COLLEGES);
      } finally {
        setSearchingColleges(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [collegeQuery]);

  const handleAdjustCampusPin = async (lat: number, lng: number) => {
    let updatedAddress = draftCampus.fullAddress;
    let updatedCity = draftCampus.city;
    let updatedState = draftCampus.state;
    let updatedPincode = draftCampus.pincode;

    try {
      const res = await fetch(`/api/geo/reverse?lat=${lat}&lng=${lng}`);
      if (res.ok) {
        const payload = await res.json();
        if (payload?.data) {
          updatedAddress = payload.data.formattedAddress || updatedAddress;
          updatedCity = payload.data.city || updatedCity;
          updatedState = payload.data.state || updatedState;
          updatedPincode = payload.data.pincode || updatedPincode;
        }
      }
    } catch {
      // keep existing labels if reverse geocode fails
    }

    setDraftCampus({
      ...draftCampus,
      lat,
      lng,
      fullAddress: updatedAddress,
      city: updatedCity,
      state: updatedState,
      pincode: updatedPincode,
      source: "manual-pin",
    });
  };

  const handleSaveInitialAddress = () => {
    setAddrError(null);
    const parsed = addressSchema.safeParse({
      label: addrLabel,
      addressType,
      hostelOrBlock,
      roomOrLandmark,
      phone,
    });
    if (!parsed.success) {
      setAddrError(parsed.error.issues[0]?.message ?? "Check address fields.");
      return;
    }
    addAddress({
      ...parsed.data,
      city: draftCampus.city,
      state: draftCampus.state,
      pincode: draftCampus.pincode,
      isDefault: true,
    });
    setAddressSaved(true);
    setStage(5);
  };

  const handleFinish = async () => {
    setCollegeDiscovery(draftCollege, draftCampus, draftRadius);
    await completeOnboarding();
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>
            Stage {stage} of {STAGES.length}: {STAGES[stage - 1]}
          </span>
          <span>{Math.round((stage / STAGES.length) * 100)}%</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {STAGES.map((label, idx) => (
            <div
              key={label}
              className={`h-2 rounded-full transition-colors ${
                idx + 1 <= stage ? "bg-primary" : "bg-muted"
              }`}
              title={label}
            />
          ))}
        </div>
      </div>

      {/* Stage 1: Welcome */}
      {stage === 1 ? (
        <Card>
          <CardHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <GraduationCap className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl">
              Welcome to CampusCrave{authUser ? `, ${authUser.fullName}` : ""}!
            </CardTitle>
            <CardDescription>
              Let&apos;s set up your college campus so we can discover nearby
              Indian restaurants around you.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              <strong>1. College Location = Restaurant Discovery:</strong> We
              use your confirmed campus coordinates and chosen radius (1–10 km)
              to find nearby restaurants.
            </p>
            <p>
              <strong>2. Delivery Address = Separate Drop-Off:</strong> Your
              hostel, PG, or home address is stored separately so food always
              arrives where you actually are.
            </p>
          </CardContent>
          <CardFooter>
            <Button onClick={() => setStage(2)} className="gap-1.5">
              Select My College <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}

      {/* Stage 2: Select College */}
      {stage === 2 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Search Your College or University
            </CardTitle>
            <CardDescription>
              Search by college name, university, city, state, or PIN code.
              Multi-campus institutions are supported.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="e.g. IIT Bombay, BITS Pilani, Christ University, 560029..."
                value={collegeQuery}
                onChange={(e) => setCollegeQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            {searchingColleges ? (
              <p className="text-xs text-muted-foreground">
                Searching verified Indian colleges &amp; OpenStreetMap...
              </p>
            ) : null}

            <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {colleges.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No matching college found. Try searching your city or adjust
                  the pin manually on the map in the next step.
                </p>
              ) : (
                colleges.map((col) => (
                  <div
                    key={col.id}
                    className={`rounded-lg border p-3 space-y-2 ${
                      draftCollege.id === col.id ? "border-primary bg-primary/5" : ""
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-sm">{col.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {col.universityAffiliation}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {col.campuses.map((camp) => {
                        const isPicked =
                          draftCollege.id === col.id &&
                          draftCampus.id === camp.id;
                        return (
                          <Button
                            key={camp.id}
                            type="button"
                            size="sm"
                            variant={isPicked ? "default" : "outline"}
                            onClick={() => {
                              setDraftCollege(col);
                              setDraftCampus(camp);
                            }}
                          >
                            {camp.campusName} ({camp.city})
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
          <CardFooter className="justify-between">
            <Button variant="outline" onClick={() => setStage(1)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            <Button onClick={() => setStage(3)} className="gap-1.5">
              Confirm Campus on Map <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}

      {/* Stage 3: Confirm Campus Location & Radius */}
      {stage === 3 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Confirm Campus Location
            </CardTitle>
            <CardDescription>
              Verify {draftCollege.shortName} — {draftCampus.campusName}. Click
              on the map bar to fine-tune your campus pin if needed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border bg-muted/30 p-3 text-sm space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{draftCollege.name}</span>
                <Badge variant="secondary">{draftCampus.campusName}</Badge>
                <Badge variant="outline">
                  {draftCampus.lat.toFixed(4)}, {draftCampus.lng.toFixed(4)}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {draftCampus.fullAddress}
              </p>
            </div>

            <CampusMap
              lat={draftCampus.lat}
              lng={draftCampus.lng}
              label={`${draftCollege.shortName} - ${draftCampus.campusName}`}
              onSelectCoordinates={handleAdjustCampusPin}
            />

            <div className="space-y-2">
              <Label>Restaurant Discovery Radius</Label>
              <div className="grid grid-cols-4 gap-2">
                {([1, 3, 5, 10] as const).map((km) => (
                  <Button
                    key={km}
                    type="button"
                    size="sm"
                    variant={draftRadius === km ? "default" : "outline"}
                    onClick={() => setDraftRadius(km)}
                  >
                    {km} km
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-between">
            <Button variant="outline" onClick={() => setStage(2)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Change College
            </Button>
            <Button
              onClick={() => {
                setCollegeDiscovery(draftCollege, draftCampus, draftRadius);
                setStage(4);
              }}
              className="gap-1.5"
            >
              Confirm Campus <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}

      {/* Stage 4: Set Initial Delivery Address or Skip */}
      {stage === 4 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" />
              Set Delivery Address (Separate from College)
            </CardTitle>
            <CardDescription>
              Where should food be delivered? Your hostel, PG, or home address
              is kept separate from your campus discovery location.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-4 gap-2">
              {(["hostel", "pg", "home", "custom"] as const).map((type) => (
                <Button
                  key={type}
                  type="button"
                  size="sm"
                  variant={addressType === type ? "default" : "outline"}
                  onClick={() => setAddressType(type)}
                  className="capitalize"
                >
                  {type}
                </Button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-label">Address Label</Label>
                <Input
                  id="ob-label"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="e.g. Hostel 4 Room"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-phone">Mobile Number</Label>
                <Input
                  id="ob-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-block">Hostel / PG / Building</Label>
                <Input
                  id="ob-block"
                  value={hostelOrBlock}
                  onChange={(e) => setHostelOrBlock(e.target.value)}
                  placeholder="e.g. Himalaya Bhavan"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-room">Room / Landmark</Label>
                <Input
                  id="ob-room"
                  value={roomOrLandmark}
                  onChange={(e) => setRoomOrLandmark(e.target.value)}
                  placeholder="e.g. B-204"
                />
              </div>
            </div>

            {addrError ? (
              <p className="text-xs text-destructive">{addrError}</p>
            ) : null}
          </CardContent>
          <CardFooter className="flex flex-wrap justify-between gap-2">
            <Button variant="outline" onClick={() => setStage(3)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setStage(5)}>
                Skip for Now
              </Button>
              <Button onClick={handleSaveInitialAddress}>
                Save Address &amp; Continue
              </Button>
            </div>
          </CardFooter>
        </Card>
      ) : null}

      {/* Stage 5: Open Discovery Homepage */}
      {stage === 5 ? (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl">You&apos;re All Set!</CardTitle>
            <CardDescription>
              Discovering restaurants within{" "}
              <strong>{draftRadius} km</strong> of{" "}
              <strong>
                {draftCollege.shortName} ({draftCampus.campusName})
              </strong>
              .
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center text-sm text-muted-foreground">
            {addressSaved
              ? `Initial ${addressType} delivery address (${hostelOrBlock}, ${roomOrLandmark}) saved.`
              : "You can add or switch delivery addresses anytime in Profile or Checkout."}
          </CardContent>
          <CardFooter className="justify-center">
            <Button size="lg" onClick={handleFinish} className="gap-1.5">
              Open Restaurant Discovery <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}
    </div>
  );
}
