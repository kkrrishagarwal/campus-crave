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
  User,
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

const STEPS = [
  "Full Name",
  "Select College",
  "Select Campus",
  "Confirm Location",
  "Delivery Address",
  "Save & Enter OROVA",
] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const authUser = useAppStore((s) => s.authUser);
  const selectedCollege = useAppStore((s) => s.selectedCollege);
  const selectedCampus = useAppStore((s) => s.selectedCampus);
  const discoveryRadiusKm = useAppStore((s) => s.discoveryRadiusKm);
  const saveOnboardingProfile = useAppStore((s) => s.saveOnboardingProfile);

  const [step, setStep] = useState<number>(1);
  const [fullName, setFullName] = useState(authUser?.fullName ?? "");
  const [nameError, setNameError] = useState<string | null>(null);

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

  // Step 5: Delivery address
  const [addressType, setAddressType] = useState<AddressType>("hostel");
  const [addrLabel, setAddrLabel] = useState("My Hostel Room");
  const [hostelOrBlock, setHostelOrBlock] = useState("");
  const [roomOrLandmark, setRoomOrLandmark] = useState("");
  const [phone, setPhone] = useState(authUser?.phone ?? "");
  const [addrError, setAddrError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (authUser?.fullName && !fullName) {
      setFullName(authUser.fullName);
    }
  }, [authUser?.fullName, fullName]);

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

  const handleValidateStep5 = () => {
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
    setStep(6);
  };

  const handleCompleteOnboarding = async () => {
    setSaveError(null);
    setSaving(true);
    try {
      await saveOnboardingProfile({
        fullName: fullName.trim(),
        college: draftCollege,
        campus: draftCampus,
        radiusKm: draftRadius,
        deliveryAddress: {
          label: addrLabel.trim(),
          addressType,
          hostelOrBlock: hostelOrBlock.trim(),
          roomOrLandmark: roomOrLandmark.trim(),
          phone: phone.trim(),
          city: draftCampus.city,
          state: draftCampus.state,
          pincode: draftCampus.pincode,
          isDefault: true,
        },
      });
      router.replace("/");
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Failed to save onboarding profile."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      {/* 6-Step Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>
            Step {step} of {STEPS.length}: {STEPS[step - 1]}
          </span>
          <span>{Math.round((step / STEPS.length) * 100)}%</span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {STEPS.map((label, idx) => (
            <div
              key={label}
              className={`h-2 rounded-full transition-colors ${
                idx + 1 <= step ? "bg-primary" : "bg-muted"
              }`}
              title={label}
            />
          ))}
        </div>
      </div>

      {/* Step 1: Enter Full Name */}
      {step === 1 ? (
        <Card>
          <CardHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <User className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl">Welcome to OROVA</CardTitle>
            <CardDescription>
              Good food. Great company. Confirm your name to personalize your
              campus profile ({authUser?.email}).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ob-fullname">Full Name</Label>
              <Input
                id="ob-fullname"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setNameError(null);
                }}
                placeholder="Enter your full name"
              />
              {nameError ? (
                <p className="text-xs text-destructive">{nameError}</p>
              ) : null}
            </div>
          </CardContent>
          <CardFooter>
            <Button
              onClick={() => {
                if (fullName.trim().length < 2) {
                  setNameError("Please enter your full name (min 2 characters).");
                  return;
                }
                setStep(2);
              }}
              className="gap-1.5"
            >
              Continue to College Selection <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}

      {/* Step 2: Search and Select College */}
      {step === 2 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Search &amp; Select Your College
            </CardTitle>
            <CardDescription>
              Search by college name, university, city, state, or PIN code.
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

            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {colleges.map((col) => {
                const isSelected = draftCollege.id === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => {
                      setDraftCollege(col);
                      setDraftCampus(col.campuses[0]);
                    }}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "hover:border-primary/40"
                    }`}
                  >
                    <p className="font-semibold text-sm">{col.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {col.universityAffiliation} • {col.campuses.length}{" "}
                      {col.campuses.length === 1 ? "campus" : "campuses"}
                    </p>
                  </button>
                );
              })}
            </div>
          </CardContent>
          <CardFooter className="justify-between">
            <Button variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            <Button onClick={() => setStep(3)} className="gap-1.5">
              Select Campus <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}

      {/* Step 3: Select the Correct Campus */}
      {step === 3 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-primary" />
              Select Campus for {draftCollege.shortName}
            </CardTitle>
            <CardDescription>
              Choose the exact campus where you study so nearby restaurants are
              accurately located.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {draftCollege.campuses.map((camp) => {
              const isPicked = draftCampus.id === camp.id;
              return (
                <button
                  key={camp.id}
                  type="button"
                  onClick={() => setDraftCampus(camp)}
                  className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                    isPicked
                      ? "border-primary bg-primary/5"
                      : "hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">
                      {camp.campusName}
                    </span>
                    <Badge variant="secondary">
                      {camp.city}, {camp.state}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {camp.fullAddress}
                  </p>
                </button>
              );
            })}
          </CardContent>
          <CardFooter className="justify-between">
            <Button variant="outline" onClick={() => setStep(2)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Change College
            </Button>
            <Button onClick={() => setStep(4)} className="gap-1.5">
              Confirm Location on Map <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}

      {/* Step 4: Confirm Campus Location */}
      {step === 4 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Confirm Campus Location
            </CardTitle>
            <CardDescription>
              Verify {draftCollege.shortName} — {draftCampus.campusName}. Adjust
              the pin if needed and choose your discovery radius.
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
              <Label>Discovery Radius</Label>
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
            <Button variant="outline" onClick={() => setStep(3)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            <Button onClick={() => setStep(5)} className="gap-1.5">
              Add Delivery Address <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}

      {/* Step 5: Add Delivery Address */}
      {step === 5 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" />
              Add Delivery Address
            </CardTitle>
            <CardDescription>
              Saved separately from your campus discovery coordinates so food is
              delivered to your actual hostel, PG, or home.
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
                  placeholder="e.g. Hostel 4"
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
          <CardFooter className="justify-between">
            <Button variant="outline" onClick={() => setStep(4)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            <Button onClick={handleValidateStep5} className="gap-1.5">
              Review &amp; Save Profile <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}

      {/* Step 6: Save Profile & Enter OROVA */}
      {step === 6 ? (
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl">Save Profile &amp; Enter OROVA</CardTitle>
            <CardDescription>
              Review your details before saving to your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="rounded-lg border bg-muted/30 p-4 space-y-1.5">
              <p>
                <strong>Name:</strong> {fullName}
              </p>
              <p>
                <strong>College:</strong> {draftCollege.name} ({draftCampus.campusName})
              </p>
              <p>
                <strong>Discovery Radius:</strong> {draftRadius} km
              </p>
              <p>
                <strong>Delivery Address ({addressType}):</strong> {hostelOrBlock},{" "}
                {roomOrLandmark} ({phone})
              </p>
            </div>
            {saveError ? (
              <p className="text-xs text-destructive">{saveError}</p>
            ) : null}
          </CardContent>
          <CardFooter className="justify-between">
            <Button variant="outline" onClick={() => setStep(5)}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Button>
            <Button
              size="lg"
              disabled={saving}
              onClick={handleCompleteOnboarding}
              className="gap-1.5"
            >
              {saving ? "Saving Profile..." : "Save Profile & Enter OROVA"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      ) : null}
    </div>
  );
}
