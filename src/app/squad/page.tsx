"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Plus, Users } from "lucide-react";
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
import { SEED_RESTAURANTS } from "@/lib/data/seed";
import { useAppStore } from "@/store/use-app-store";
import type { SquadRoom } from "@/types/squad";

function SquadHubContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRestId =
    searchParams.get("restaurantId") ?? SEED_RESTAURANTS[0].id;

  const profile = useAppStore((s) => s.profile);
  const savedAddresses = useAppStore((s) => s.savedAddresses);
  const selectedAddressId = useAppStore((s) => s.selectedAddressId);
  const selectedLocationRecord = useAppStore((s) => s.selectedLocationRecord);

  const [roomName, setRoomName] = useState("Hostel 4 Midnight Squad");
  const [ownerName, setOwnerName] = useState(profile.fullName || "Aarav");
  const [restaurantId, setRestaurantId] = useState(initialRestId);
  const [deadlineMinutes, setDeadlineMinutes] = useState("30");
  const [joinCode, setJoinCode] = useState("");
  const [rooms, setRooms] = useState<SquadRoom[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/squad/rooms")
      .then((r) => r.json())
      .then((d: { rooms?: SquadRoom[] }) => setRooms(d.rooms ?? []))
      .catch(() => {});
  }, []);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const addr =
        savedAddresses.find((a) => a.id === selectedAddressId) ??
        savedAddresses[0];

      const res = await fetch("/api/squad/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: roomName,
          restaurantId,
          ownerName,
          expiresInMinutes: deadlineMinutes ? Number(deadlineMinutes) : null,
          deliveryAddress: {
            hostelOrBlock: addr?.hostelOrBlock ?? profile.hostelOrBlock,
            roomOrLandmark: addr?.roomOrLandmark ?? profile.roomNumber,
            phone: addr?.phone ?? profile.phone,
            instructions: addr?.instructions,
            city: selectedLocationRecord.city,
            state: selectedLocationRecord.state,
            pincode: selectedLocationRecord.pincode,
            lat: selectedLocationRecord.lat,
            lng: selectedLocationRecord.lng,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to create room.");
        return;
      }

      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `squad-participant-${json.room.id}`,
          json.ownerId
        );
      }
      router.push(`/squad/${json.room.id}`);
    } catch {
      setError("Network error while creating Squad room.");
    } finally {
      setCreating(false);
    }
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = joinCode.trim().toUpperCase();
    if (!trimmed) return;
    router.push(`/squad/${trimmed}`);
  };

  return (
    <div className="space-y-8">
      <div className="rounded-xl border bg-muted/30 p-6 sm:p-8 space-y-2">
        <Badge variant="default">Core Hackathon Innovation</Badge>
        <h1 className="text-3xl font-bold tracking-tight">
          Squad Pay — Order Together. Pay Separately.
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Create a shared campus ordering room, invite friends via link or QR
          code, let everyone add their own dishes, and split taxes, discounts,
          and fees automatically with separate demo payments.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Create Squad Room */}
        <form onSubmit={handleCreateRoom} className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Create a Squad Room
              </CardTitle>
              <CardDescription>
                One room is linked to one restaurant so delivery stays unified.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="room-name">Room Name</Label>
                  <Input
                    id="room-name"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="e.g. Wing B Midnight Maggi"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="owner-name">Your Display Name</Label>
                  <Input
                    id="owner-name"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Aarav"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="room-rest">Select Restaurant</Label>
                  <select
                    id="room-rest"
                    value={restaurantId}
                    onChange={(e) => setRestaurantId(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {SEED_RESTAURANTS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.deliveryTimeMinutes} mins • Min ₹
                        {r.minOrder})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="room-deadline">
                    Ordering Deadline (Optional)
                  </Label>
                  <select
                    id="room-deadline"
                    value={deadlineMinutes}
                    onChange={(e) => setDeadlineMinutes(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">No deadline</option>
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="60">60 minutes</option>
                  </select>
                </div>
              </div>

              {error ? (
                <p className="text-xs text-destructive">{error}</p>
              ) : null}
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={creating} className="gap-1.5">
                {creating ? "Creating Room..." : "Create Squad Room"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        </form>

        {/* Join by Code */}
        <div className="space-y-6">
          <form onSubmit={handleJoinByCode}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="h-5 w-5 text-primary" />
                  Join a Room
                </CardTitle>
                <CardDescription>
                  Enter a room ID shared by a friend (e.g. SQD-AB12)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  placeholder="SQD-XXXX"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                />
                <Button type="submit" variant="outline" className="w-full">
                  Open Room
                </Button>
              </CardContent>
            </Card>
          </form>

          {rooms.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Recent Squad Rooms</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {rooms.slice(0, 4).map((rm) => (
                  <Link
                    key={rm.id}
                    href={`/squad/${rm.id}`}
                    className="flex items-center justify-between rounded-md border p-2.5 hover:border-primary transition-colors"
                  >
                    <div>
                      <p className="font-semibold">{rm.name}</p>
                      <p className="text-muted-foreground">
                        {rm.restaurantName} • {rm.participants.filter((p) => p.status === "ACTIVE").length} members
                      </p>
                    </div>
                    <Badge
                      variant={
                        rm.status === "OPEN"
                          ? "success"
                          : rm.status === "SUBMITTED"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {rm.status}
                    </Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function SquadHubPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <SquadHubContent />
    </Suspense>
  );
}
