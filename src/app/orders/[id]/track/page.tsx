"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Clock,
  Navigation,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Wrench,
  XCircle,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { StatusBadge } from "@/components/common/status-badge";
import { LiveTrackingMap } from "@/components/tracking/live-tracking-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  computeSimulationSnapshot,
  createDeliverySimulation,
} from "@/lib/simulation/engine";
import { formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";

function formatEta(seconds: number): string {
  if (seconds <= 0) return "Arrived";
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

export default function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const order = useAppStore((s) => s.orders.find((o) => o.id === id));
  const syncOrderSimulation = useAppStore((s) => s.syncOrderSimulation);
  const controlOrderSimulation = useAppStore((s) => s.controlOrderSimulation);
  const updateOrderRoute = useAppStore((s) => s.updateOrderRoute);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [contactNotice, setContactNotice] = useState<string | null>(null);
  const [showDevControls, setShowDevControls] = useState(false);

  useEffect(() => {
    if (!hasHydrated || !order) return;

    syncOrderSimulation(order.id, Date.now());

    // Upgrade fallback route to live OSRM road geometry if available
    if (order.simulation && !order.simulation.route.isLiveRoute) {
      const { restaurantCoords, customerCoords } = order.simulation;
      const params = new URLSearchParams({
        originLat: String(restaurantCoords.lat),
        originLng: String(restaurantCoords.lng),
        destLat: String(customerCoords.lat),
        destLng: String(customerCoords.lng),
      });
      fetch(`/api/geo/route?${params.toString()}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((plan) => {
          if (plan && plan.isLiveRoute && plan.points?.length >= 2) {
            updateOrderRoute(order.id, plan);
          }
        })
        .catch(() => {});
    }

    const timer = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      syncOrderSimulation(order.id, t);
    }, 400);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("campus-crave-sim-sync");
      channel.onmessage = () => {
        setNowMs(Date.now());
      };
    }

    return () => {
      window.clearInterval(timer);
      channel?.close();
    };
  }, [hasHydrated, order?.id, syncOrderSimulation]);

  if (!hasHydrated) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="Order not found"
        description={`No order found with ID ${id}.`}
        actionLabel="View Order History"
        actionHref="/orders"
      />
    );
  }

  const simulation =
    order.simulation ??
    createDeliverySimulation({
      orderId: order.id,
      mode: "accelerated",
      nowMs: new Date(order.createdAt).getTime(),
    });

  const snapshot = computeSimulationSnapshot(simulation, nowMs);
  const canCancel =
    order.status !== "DELIVERED" &&
    order.status !== "CANCELLED" &&
    snapshot.currentStageIndex < 5;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Order History
        </Link>
        <Badge variant="outline">
          {simulation.mode === "accelerated"
            ? "Simulated Delivery • Accelerated Demo Mode (~70s)"
            : "Simulated Delivery • Normal Speed"}
        </Badge>
      </div>

      {/* Live Map */}
      <LiveTrackingMap
        restaurantName={order.restaurantName}
        restaurantCoords={simulation.restaurantCoords}
        customerLabel={`${order.deliveryAddress.hostelOrBlock}`}
        customerCoords={simulation.customerCoords}
        riderCoords={snapshot.riderCoords}
        bearingDeg={snapshot.bearingDeg}
        route={simulation.route}
        showRider={
          order.status !== "CANCELLED" && snapshot.currentStageIndex >= 3
        }
      />

      {/* Order Status, ETA & Distance */}
      <Card>
        <CardHeader className="flex flex-col items-start justify-between gap-3 sm:flex-row">
          <div>
            <CardTitle>Order {order.id}</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {order.restaurantName} → {order.deliveryAddress.hostelOrBlock} (
              {order.deliveryAddress.roomOrLandmark})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            {simulation.playback === "paused" ? (
              <Badge variant="warning">Paused</Badge>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {order.status === "CANCELLED" ? (
            <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>This order was cancelled. Simulation stopped.</span>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">
                  Estimated Arrival
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-lg font-bold">
                  <Clock className="h-4 w-4 text-primary" />
                  {formatEta(snapshot.etaSeconds)}
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">
                  Remaining Distance
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-lg font-bold">
                  <Navigation className="h-4 w-4 text-primary" />
                  {snapshot.remainingDistanceKm} km
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Overall Progress</p>
                <p className="mt-0.5 text-lg font-bold">
                  {snapshot.progressPercent}%
                </p>
              </div>
            </div>
          )}

          {/* Simulated Delivery Partner Card */}
          {order.status !== "CANCELLED" ? (
            <div className="rounded-lg border p-4 space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                    {simulation.driver.avatarInitials}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm">
                        {simulation.driver.name}
                      </p>
                      <Badge variant="secondary">
                        {snapshot.driverAssigned
                          ? simulation.driver.assignmentStatus
                          : "Assigning Soon"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {simulation.driver.vehicleType} •{" "}
                      {simulation.driver.registrationNumber}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1.5 shrink-0"
                  onClick={() =>
                    setContactNotice(
                      `Simulated contact only (${simulation.driver.simulatedPhone}). No real call or SMS is placed.`
                    )
                  }
                >
                  <Phone className="h-3.5 w-3.5" />
                  Contact (Simulated)
                </Button>
              </div>
              {contactNotice ? (
                <p className="text-xs text-muted-foreground">{contactNotice}</p>
              ) : null}
            </div>
          ) : null}

          {/* 9-Stage Automatic Delivery Timeline */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Delivery Progress Timeline
            </h2>
            <div className="space-y-3.5">
              {snapshot.stages.map((step, idx) => {
                const isDone = step.state === "completed";
                const isActive = step.state === "active";
                return (
                  <div key={step.status} className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                        isDone || isActive
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/30 text-muted-foreground"
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className={`text-sm font-medium ${
                            isActive ? "text-primary font-semibold" : ""
                          }`}
                        >
                          {step.label}
                        </p>
                        <span className="text-[11px] text-muted-foreground">
                          {new Date(step.startedAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                          {step.durationMs > 0
                            ? ` (${Math.round(step.durationMs / 1000)}s)`
                            : ""}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {order.items.reduce((sum, i) => sum + i.quantity, 0)} items •{" "}
              {order.paymentMethod}
            </span>
            <span className="font-semibold">{formatINR(order.total)}</span>
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap justify-between gap-2 border-t pt-4">
          <div className="flex gap-2">
            <Link href={`/orders/${order.id}/confirmation`}>
              <Button variant="outline" size="sm">
                View Receipt
              </Button>
            </Link>
            {canCancel ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => controlOrderSimulation(order.id, "cancel")}
              >
                Cancel Order
              </Button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setShowDevControls((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <Wrench className="h-3 w-3" />
            {showDevControls ? "Hide Developer Controls" : "Developer Controls"}
          </button>
        </CardFooter>
      </Card>

      {/* Optional Developer-Only Simulation Control Panel */}
      {showDevControls ? (
        <Card className="border-dashed border-slate-400 bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">
              Developer-Only Simulation Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => controlOrderSimulation(order.id, "start")}
            >
              <Play className="mr-1 h-3.5 w-3.5" /> Start
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => controlOrderSimulation(order.id, "pause")}
              disabled={simulation.playback !== "running"}
            >
              <Pause className="mr-1 h-3.5 w-3.5" /> Pause
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => controlOrderSimulation(order.id, "resume")}
              disabled={simulation.playback !== "paused"}
            >
              <Play className="mr-1 h-3.5 w-3.5" /> Resume
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => controlOrderSimulation(order.id, "restart")}
            >
              <RotateCcw className="mr-1 h-3.5 w-3.5" /> Restart
            </Button>
            <Button
              type="button"
              size="sm"
              variant={
                simulation.mode === "accelerated" ? "default" : "outline"
              }
              onClick={() =>
                controlOrderSimulation(order.id, "speed_accelerated")
              }
            >
              Accelerated Demo Speed
            </Button>
            <Button
              type="button"
              size="sm"
              variant={simulation.mode === "normal" ? "default" : "outline"}
              onClick={() => controlOrderSimulation(order.id, "speed_normal")}
            >
              Normal Speed
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
