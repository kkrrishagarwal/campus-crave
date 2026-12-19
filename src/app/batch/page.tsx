"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Layers, MapPin, ShieldCheck, Users } from "lucide-react";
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
import { SEED_MENU_ITEMS } from "@/lib/data/seed";
import { formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";
import type { Order, PaymentMethod } from "@/types";
import type { BatchRun } from "@/types/batch";

export default function BatchDeliveryPage() {
  const profile = useAppStore((s) => s.profile);
  const authUser = useAppStore((s) => s.authUser);
  const upsertExternalOrder = useAppStore((s) => s.upsertExternalOrder);

  const [runs, setRuns] = useState<BatchRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [studentName, setStudentName] = useState(
    authUser?.fullName || profile.fullName || ""
  );
  const [phone, setPhone] = useState(authUser?.phone || profile.phone || "");
  const [menuItemId, setMenuItemId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinedOrder, setJoinedOrder] = useState<Order | null>(null);

  useEffect(() => {
    fetch("/api/batch/runs")
      .then((r) => r.json())
      .then((d: { runs?: BatchRun[] }) => setRuns(d.runs ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeBatch = runs.find((r) => r.id === selectedBatchId) ?? null;
  const batchMenu = activeBatch
    ? SEED_MENU_ITEMS.filter((m) => m.restaurantId === activeBatch.restaurantId)
    : [];

  const openJoin = (batch: BatchRun) => {
    setError(null);
    setJoinedOrder(null);
    setSelectedBatchId(batch.id);
    const firstDish = SEED_MENU_ITEMS.find(
      (m) => m.restaurantId === batch.restaurantId
    );
    setMenuItemId(firstDish?.id ?? "");
    setQuantity(1);
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBatch) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/batch/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: activeBatch.id,
          studentName,
          menuItemId,
          quantity,
          paymentMethod,
          phone,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to join batch.");
        return;
      }

      setRuns((prev) =>
        prev.map((r) => (r.id === json.batch.id ? json.batch : r))
      );
      if (json.order) {
        upsertExternalOrder(json.order);
        setJoinedOrder(json.order);
      }
      setSelectedBatchId(null);
    } catch {
      setError("Network error while joining batch run.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="rounded-xl border bg-card p-6 sm:p-8 space-y-2">
        <Badge variant="secondary">Scheduled Campus Drops</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Batch Delivery</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Join a scheduled hostel or library delivery run to slash delivery fees
          with fellow students. Each student orders and pays individually.
        </p>
        <p className="text-xs text-muted-foreground">
          Simulation notice: Batch runs use simulated delivery tracking — no
          real rider is dispatched.
        </p>
      </div>

      {joinedOrder ? (
        <Card className="border-emerald-500 bg-emerald-50/50">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-emerald-950">
                Joined Batch Run! Order {joinedOrder.id} confirmed (Simulated).
              </p>
              <p className="text-xs text-emerald-900">
                Total paid: {formatINR(joinedOrder.total)} ({joinedOrder.paymentMethod})
              </p>
            </div>
            <Link href={`/orders/${joinedOrder.id}/track`}>
              <Button size="sm">Track Simulated Delivery</Button>
            </Link>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-5 md:grid-cols-3">
        {runs.map((batch) => (
          <Card key={batch.id} className="flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="success">
                  Save {formatINR(batch.savingsPerStudent)}
                </Badge>
                <Badge variant="outline">{batch.status}</Badge>
              </div>
              <CardTitle className="pt-2 text-lg">{batch.title}</CardTitle>
              <CardDescription>{batch.restaurantName}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-2.5 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5 text-foreground font-medium">
                <Clock className="h-3.5 w-3.5 text-primary" />
                Window: {batch.deliveryWindow}
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                Drop-off: {batch.campusDropPoint}
              </p>
              <p className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                {batch.entries.length} / {batch.maxParticipants} students joined
              </p>
              <p>
                Batch Fee:{" "}
                <strong className="text-foreground">
                  {formatINR(batch.batchDeliveryFee)}
                </strong>{" "}
                <span className="line-through">
                  {formatINR(batch.standardDeliveryFee)}
                </span>
              </p>
            </CardContent>

            <CardFooter className="border-t pt-3">
              <Button
                type="button"
                className="w-full gap-1.5"
                variant={selectedBatchId === batch.id ? "secondary" : "default"}
                onClick={() => openJoin(batch)}
              >
                <Layers className="h-4 w-4" />
                Join This Batch Run
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {activeBatch ? (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>Join {activeBatch.title}</CardTitle>
            <CardDescription>
              Ordering from {activeBatch.restaurantName} • Delivery fee{" "}
              {formatINR(activeBatch.batchDeliveryFee)} (Save{" "}
              {formatINR(activeBatch.savingsPerStudent)})
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleJoinSubmit}>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="bat-name">Your Name</Label>
                  <Input
                    id="bat-name"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bat-phone">Mobile Number</Label>
                  <Input
                    id="bat-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="bat-dish">Select Dish</Label>
                  <select
                    id="bat-dish"
                    value={menuItemId}
                    onChange={(e) => setMenuItemId(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {batchMenu.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {formatINR(m.price)} (Demo)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bat-qty">Quantity</Label>
                  <Input
                    id="bat-qty"
                    type="number"
                    min={1}
                    max={10}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Individual Demo Payment
                </Label>
                <div className="grid grid-cols-3 gap-2 max-w-md">
                  {(["UPI", "CARD", "COD"] as const).map((m) => (
                    <Button
                      key={m}
                      type="button"
                      size="sm"
                      variant={paymentMethod === m ? "default" : "outline"}
                      onClick={() => setPaymentMethod(m)}
                    >
                      {m} (Demo)
                    </Button>
                  ))}
                </div>
              </div>

              {error ? (
                <p className="text-xs text-destructive">{error}</p>
              ) : null}
            </CardContent>
            <CardFooter className="justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedBatchId(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Joining Batch..." : "Confirm & Pay Share (Demo)"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
