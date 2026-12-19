"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, GraduationCap, Home, MapPin, RotateCcw, Save, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { formatDateTime, formatINR } from "@/lib/utils";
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
import { Skeleton } from "@/components/ui/skeleton";
import { VERIFIED_COLLEGES } from "@/lib/colleges/catalog";
import { profileSchema } from "@/lib/schemas/profile";
import { useAppStore } from "@/store/use-app-store";
import type { DiscoveryRadiusKm } from "@/types/college";

export default function ProfilePage() {
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const selectedCollege = useAppStore((s) => s.selectedCollege);
  const selectedCampus = useAppStore((s) => s.selectedCampus);
  const discoveryRadiusKm = useAppStore((s) => s.discoveryRadiusKm);
  const setCollegeDiscovery = useAppStore((s) => s.setCollegeDiscovery);
  const setDiscoveryRadiusKm = useAppStore((s) => s.setDiscoveryRadiusKm);
  const savedAddresses = useAppStore((s) => s.savedAddresses);
  const deleteAddress = useAppStore((s) => s.deleteAddress);
  const orders = useAppStore((s) => s.orders);

  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (hasHydrated) {
      setForm(profile);
    }
  }, [hasHydrated, profile]);

  if (!hasHydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSavedNotice(false);

    const parsed = profileSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    updateProfile(parsed.data);
    setSavedNotice(true);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Student Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your college discovery campus and separate delivery addresses
          </p>
        </div>
        {savedNotice ? <Badge variant="success">Profile Saved</Badge> : null}
      </div>

      {/* College & Discovery Location Section */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <GraduationCap className="h-5 w-5 text-primary" />
              College &amp; Discovery Location
            </CardTitle>
            <Link href="/onboarding">
              <Button type="button" variant="outline" size="sm">
                Open College Onboarding
              </Button>
            </Link>
          </div>
          <CardDescription>
            Used as the reference point for nearby restaurant discovery (kept
            separate from your delivery addresses).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-college">Selected College</Label>
              <select
                id="prof-college"
                value={selectedCollege?.id ?? VERIFIED_COLLEGES[0].id}
                onChange={(e) => {
                  const col = VERIFIED_COLLEGES.find(
                    (c) => c.id === e.target.value
                  );
                  if (col) {
                    setCollegeDiscovery(col, col.campuses[0], discoveryRadiusKm);
                  }
                }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {VERIFIED_COLLEGES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-campus">Campus</Label>
              <select
                id="prof-campus"
                value={selectedCampus?.id ?? ""}
                onChange={(e) => {
                  if (!selectedCollege) return;
                  const camp = selectedCollege.campuses.find(
                    (cp) => cp.id === e.target.value
                  );
                  if (camp) {
                    setCollegeDiscovery(
                      selectedCollege,
                      camp,
                      discoveryRadiusKm
                    );
                  }
                }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {(selectedCollege?.campuses ?? []).map((cp) => (
                  <option key={cp.id} value={cp.id}>
                    {cp.campusName} ({cp.city})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3 text-xs">
            <div className="space-y-0.5">
              <p className="font-medium flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                {selectedCampus?.city}, {selectedCampus?.state} (
                {selectedCampus?.pincode})
              </p>
              <p className="text-muted-foreground">
                {selectedCampus?.fullAddress}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="prof-radius" className="text-xs">
                Radius:
              </Label>
              <select
                id="prof-radius"
                value={String(discoveryRadiusKm)}
                onChange={(e) =>
                  setDiscoveryRadiusKm(
                    Number(e.target.value) as DiscoveryRadiusKm
                  )
                }
                className="h-8 rounded border bg-background px-2 text-xs font-medium"
              >
                <option value="1">1 km</option>
                <option value="3">3 km</option>
                <option value="5">5 km</option>
                <option value="10">10 km</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Saved Delivery Addresses */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Home className="h-5 w-5 text-primary" />
              Saved Delivery Addresses ({savedAddresses.length})
            </CardTitle>
            <CardDescription>
              Hostel, PG, home, or custom drop-off addresses used at checkout.
            </CardDescription>
          </div>
          <Link href="/checkout">
            <Button variant="outline" size="sm">
              Manage in Checkout
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {savedAddresses.map((addr) => (
            <div
              key={addr.id}
              className="flex items-start justify-between rounded-lg border p-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{addr.label}</span>
                  <Badge variant="secondary" className="capitalize">
                    {addr.addressType ?? "hostel"}
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  {addr.hostelOrBlock}, {addr.roomOrLandmark}
                </p>
                <p className="text-muted-foreground">Phone: {addr.phone}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => deleteAddress(addr.id)}
                aria-label={`Delete ${addr.label}`}
              >
                <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Recent Orders Preview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ClipboardList className="h-5 w-5 text-primary" />
              Recent Orders ({orders.length})
            </CardTitle>
            <CardDescription>
              Track active deliveries or view past receipts
            </CardDescription>
          </div>
          <Link href="/orders">
            <Button variant="outline" size="sm">
              View All Orders
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs">
          {orders.slice(0, 3).map((ord) => (
            <div
              key={ord.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
            >
              <div>
                <p className="font-semibold text-sm">{ord.restaurantName}</p>
                <p className="text-muted-foreground">
                  {ord.id} • {formatDateTime(ord.createdAt)} • {formatINR(ord.total)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={ord.status} />
                <Link href={`/orders/${ord.id}/track`}>
                  <Button size="sm" variant="secondary">
                    Track
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Student Identity Form */}
      <form onSubmit={handleSave}>
        <Card>
          <CardHeader>
            <CardTitle>Student Identity</CardTitle>
            <CardDescription>
              Update your student contact details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                />
                {errors.fullName ? (
                  <p className="text-xs text-destructive">{errors.fullName}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rollNumber">Roll Number</Label>
                <Input
                  id="rollNumber"
                  value={form.rollNumber}
                  onChange={(e) =>
                    setForm({ ...form, rollNumber: e.target.value })
                  }
                />
                {errors.rollNumber ? (
                  <p className="text-xs text-destructive">
                    {errors.rollNumber}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="email">College Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                {errors.email ? (
                  <p className="text-xs text-destructive">{errors.email}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">Mobile Number</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                {errors.phone ? (
                  <p className="text-xs text-destructive">{errors.phone}</p>
                ) : null}
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetDemoData();
                setErrors({});
                setSavedNotice(false);
              }}
              className="gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Demo Data
            </Button>
            <Button type="submit" className="gap-1.5">
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
