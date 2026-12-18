"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  LogOut,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { SafeImage } from "@/components/common/safe-image";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { SEED_MENU_ITEMS, SEED_OFFERS } from "@/lib/data/seed";
import { getOptionalQuizRewardPreview } from "@/lib/squad/rewards-hook";
import { formatINR } from "@/lib/utils";
import { useAppStore } from "@/store/use-app-store";
import type { PaymentMethod } from "@/types";
import type { GroupBillSummary, SquadRoom } from "@/types/squad";

export default function SquadRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const via = searchParams.get("via") === "qr" ? "qr" : "link";

  const upsertExternalOrder = useAppStore((s) => s.upsertExternalOrder);

  const [room, setRoom] = useState<SquadRoom | null>(null);
  const [bill, setBill] = useState<GroupBillSummary | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [inviteUrl, setInviteUrl] = useState<string>("");
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [joinName, setJoinName] = useState("");
  const [customization, setCustomization] = useState<Record<string, string>>({});
  const [couponInput, setCouponInput] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const loadRoom = useCallback(async () => {
    try {
      const res = await fetch(`/api/squad/rooms/${id}`);
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error ?? "Room not found.");
        setRoom(null);
        return;
      }
      setRoom(json.room);
      setBill(json.bill);
      setQrDataUrl(json.qrDataUrl ?? "");
      setInviteUrl(json.inviteUrl ?? "");
      if (json.room?.submittedOrder) {
        upsertExternalOrder(json.room.submittedOrder);
      }
    } catch {
      setActionError("Failed to load Squad room.");
    } finally {
      setLoading(false);
    }
  }, [id, upsertExternalOrder]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = window.sessionStorage.getItem(`squad-participant-${id}`);
      if (stored) setParticipantId(stored);
    }
    loadRoom();

    // Real-time SSE synchronization across browser sessions
    let es: EventSource | null = null;
    if (typeof EventSource !== "undefined") {
      es = new EventSource(`/api/squad/rooms/${id}/events`);
      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as {
            room: SquadRoom;
            bill: GroupBillSummary;
          };
          setRoom(payload.room);
          setBill(payload.bill);
          if (payload.room.submittedOrder) {
            upsertExternalOrder(payload.room.submittedOrder);
          }
        } catch {
          // ignore malformed SSE chunk
        }
      };
    }

    const poll = window.setInterval(loadRoom, 5000);
    return () => {
      es?.close();
      window.clearInterval(poll);
    };
  }, [id, loadRoom, upsertExternalOrder]);

  const restaurantMenu = useMemo(() => {
    if (!room) return [];
    return SEED_MENU_ITEMS.filter((m) => m.restaurantId === room.restaurantId);
  }, [room]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (!room || !bill) {
    return (
      <ErrorState
        title="Squad room not found"
        message={actionError ?? "This room may have been removed or invalid."}
        onRetry={() => router.push("/squad")}
      />
    );
  }

  const currentParticipant =
    room.participants.find(
      (p) => p.id === participantId && p.status === "ACTIVE"
    ) ?? null;

  const isOwner = Boolean(currentParticipant?.isOwner);
  const activeParticipants = room.participants.filter(
    (p) => p.status === "ACTIVE"
  );

  const myShare = currentParticipant
    ? bill.individualShares.find(
        (s) => s.participantId === currentParticipant.id
      )
    : undefined;

  const unpaidPayingCount = bill.individualShares.filter(
    (s) => s.itemCount > 0 && s.paymentStatus !== "PAID"
  ).length;

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const res = await fetch(`/api/squad/rooms/${id}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "join",
        name: joinName,
        joinedVia: via,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionError(json.error ?? "Could not join room.");
      return;
    }
    window.sessionStorage.setItem(
      `squad-participant-${id}`,
      json.participantId
    );
    setParticipantId(json.participantId);
    setRoom(json.room);
    setBill(json.bill);
  };

  const handleLeave = async () => {
    if (!currentParticipant) return;
    setActionError(null);
    const res = await fetch(`/api/squad/rooms/${id}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "leave",
        participantId: currentParticipant.id,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionError(json.error ?? "Unable to leave room.");
      return;
    }
    window.sessionStorage.removeItem(`squad-participant-${id}`);
    setParticipantId(null);
    setRoom(json.room);
    setBill(json.bill);
  };

  const mutateCart = async (payload: Record<string, unknown>) => {
    setActionError(null);
    const res = await fetch(`/api/squad/rooms/${id}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionError(json.error ?? "Cart update failed.");
      return;
    }
    setRoom(json.room);
    setBill(json.bill);
  };

  const handlePay = async (outcome: "PAID" | "FAILED" | "CANCELLED") => {
    if (!currentParticipant) return;
    setActionError(null);
    const res = await fetch(`/api/squad/rooms/${id}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        participantId: currentParticipant.id,
        paymentMethod,
        outcome,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionError(json.error ?? "Payment failed.");
      return;
    }
    setRoom(json.room);
    setBill(json.bill);
  };

  const handleGroupCheckout = async () => {
    if (!currentParticipant?.isOwner) return;
    setActionError(null);
    setSubmittingOrder(true);
    try {
      const res = await fetch(`/api/squad/rooms/${id}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerId: currentParticipant.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error ?? "Group checkout failed.");
        return;
      }
      setRoom(json.room);
      setBill(json.bill);
      if (json.order) {
        upsertExternalOrder(json.order);
      }
    } finally {
      setSubmittingOrder(false);
    }
  };

  const rewardPreview = getOptionalQuizRewardPreview(
    myShare?.itemCount ?? 0,
    myShare?.paymentStatus === "PAID"
  );

  return (
    <div className="space-y-6">
      {/* Room Header + QR + Shareable Invite */}
      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{room.id}</Badge>
              <Badge
                variant={
                  room.status === "OPEN"
                    ? "success"
                    : room.status === "SUBMITTED"
                    ? "default"
                    : "destructive"
                }
              >
                {room.status}
              </Badge>
              {room.expiresAt ? (
                <Badge variant="secondary" className="gap-1">
                  <Clock className="h-3 w-3" />
                  Ends{" "}
                  {new Date(room.expiresAt).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Badge>
              ) : null}
            </div>
            <CardTitle className="text-2xl">{room.name}</CardTitle>
            <CardDescription>
              Restaurant: <strong>{room.restaurantName}</strong> • Host:{" "}
              <strong>{room.ownerName}</strong> • Delivering to{" "}
              {room.deliveryAddress.hostelOrBlock} (
              {room.deliveryAddress.roomOrLandmark})
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {qrDataUrl ? (
              <div className="flex flex-col items-center rounded-md border bg-white p-2">
                <img
                  src={qrDataUrl}
                  alt={`QR code to join ${room.name}`}
                  className="h-24 w-24"
                />
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-slate-700">
                  <QrCode className="h-3 w-3" /> Scan to Join
                </span>
              </div>
            ) : null}

            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => {
                  navigator.clipboard?.writeText(inviteUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Invite Link Copied!" : "Copy Invite Link"}
              </Button>
              {currentParticipant && !currentParticipant.isOwner && room.status === "OPEN" ? (
                <div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-destructive"
                    onClick={handleLeave}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Leave Room
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        </CardHeader>

        <CardContent className="border-t pt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Users className="h-3.5 w-3.5 text-primary" />
              Participants ({activeParticipants.length}):
            </span>
            {activeParticipants.map((p) => (
              <Badge
                key={p.id}
                variant={p.paymentStatus === "PAID" ? "success" : "secondary"}
              >
                {p.name}
                {p.isOwner ? " (Host)" : ""} • {p.paymentStatus}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {actionError ? (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-3 text-sm text-destructive">
            {actionError}
          </CardContent>
        </Card>
      ) : null}

      {/* Submitted Shared Order + Individual Receipt + Live Tracking Link */}
      {room.status === "SUBMITTED" && room.submittedOrder ? (
        <Card className="border-emerald-500 bg-emerald-50/40">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Group Order Submitted ({room.submittedOrder.id})
              </CardTitle>
              <Link href={`/orders/${room.submittedOrder.id}/track`}>
                <Button size="sm">Track Live Group Delivery</Button>
              </Link>
            </div>
            <CardDescription className="text-emerald-900">
              Simulated group order & separate demo payments completed. All
              participants share live tracking for {room.restaurantName}.
            </CardDescription>
          </CardHeader>
          {myShare ? (
            <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-lg border bg-background p-4 space-y-1.5">
                <p className="font-semibold">
                  Your Individual Receipt ({myShare.participantName})
                </p>
                <p className="text-xs text-muted-foreground">
                  Food: {formatINR(myShare.foodSubtotal)} • Discount: −
                  {formatINR(myShare.discountShare)} • Tax:{" "}
                  {formatINR(myShare.taxShare)} • Fees:{" "}
                  {formatINR(myShare.feeShare)}
                </p>
                <p className="text-base font-bold">
                  Paid: {formatINR(myShare.totalPayable)} ({myShare.paymentMethod})
                </p>
                <p className="text-xs text-emerald-700">{rewardPreview.label}</p>
              </div>
              <div className="rounded-lg border bg-background p-4 space-y-1.5">
                <p className="font-semibold">Group Order Total</p>
                <p className="text-xs text-muted-foreground">
                  {activeParticipants.length} participants • Exact reconciliation:{" "}
                  {bill.reconciled ? "Verified" : "Pending"}
                </p>
                <p className="text-base font-bold">
                  {formatINR(bill.groupTotal)}
                </p>
              </div>
            </CardContent>
          ) : null}
        </Card>
      ) : null}

      {/* Join Form if not yet a member in this browser session */}
      {!currentParticipant && room.status === "OPEN" ? (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>Join {room.name}</CardTitle>
            <CardDescription>
              Joined via {via === "qr" ? "QR Code" : "Invite Link"}. Enter your
              display name to add your own dishes and pay separately.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleJoin}>
            <CardContent className="flex flex-col gap-3 sm:flex-row">
              <Input
                placeholder="Your display name (e.g. Priya)"
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
              />
              <Button type="submit" className="shrink-0">
                Join Squad Room
              </Button>
            </CardContent>
          </form>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 cols: Restaurant Menu (when OPEN & joined) + Shared Cart */}
        <div className="space-y-6 lg:col-span-2">
          {room.status === "OPEN" && currentParticipant ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Add Items from {room.restaurantName}
                </CardTitle>
                <CardDescription>
                  Adding as <strong>{currentParticipant.name}</strong>. Single
                  restaurant rule enforced.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {restaurantMenu.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <SafeImage
                        src={item.image}
                        alt={item.name}
                        fallbackSubtitle={item.category}
                        className="h-14 w-16 shrink-0 rounded object-cover"
                      />
                      <div className="space-y-1">
                        <p className="font-semibold text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.description}
                        </p>
                        <p className="text-sm font-semibold">
                          {formatINR(item.price)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Input
                        placeholder="Customisation (optional)"
                        value={customization[item.id] ?? ""}
                        onChange={(e) =>
                          setCustomization({
                            ...customization,
                            [item.id]: e.target.value,
                          })
                        }
                        className="h-8 w-40 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          mutateCart({
                            action: "add",
                            participantId: currentParticipant.id,
                            menuItemId: item.id,
                            restaurantId: room.restaurantId,
                            customization: customization[item.id],
                          })
                        }
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {/* Shared Group Cart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Shared Group Cart</CardTitle>
              <CardDescription>
                Each student manages their own items; everyone can view the live
                group cart.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {room.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No items added to this Squad room yet.
                </p>
              ) : (
                activeParticipants.map((p) => {
                  const pItems = room.items.filter(
                    (i) => i.participantId === p.id
                  );
                  if (pItems.length === 0) return null;
                  const pSubtotal = pItems.reduce(
                    (s, i) => s + i.price * i.quantity,
                    0
                  );
                  const canEdit =
                    room.status === "OPEN" && currentParticipant?.id === p.id;

                  return (
                    <div key={p.id} className="rounded-lg border p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">
                          {p.name}
                          {p.isOwner ? " (Host)" : ""}
                        </span>
                        <span className="text-sm font-semibold">
                          Subtotal: {formatINR(pSubtotal)}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {pItems.map((ci) => (
                          <div
                            key={ci.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-sm"
                          >
                            <div>
                              <span>
                                {ci.name} × {ci.quantity}
                              </span>
                              {ci.customization ? (
                                <span className="ml-2 text-xs text-muted-foreground">
                                  ({ci.customization})
                                </span>
                              ) : null}
                            </div>

                            <div className="flex items-center gap-2">
                              <span>{formatINR(ci.price * ci.quantity)}</span>
                              {canEdit ? (
                                <>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() =>
                                      mutateCart({
                                        action: "update",
                                        participantId: p.id,
                                        cartItemId: ci.id,
                                        quantity: ci.quantity - 1,
                                      })
                                    }
                                  >
                                    <Minus className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() =>
                                      mutateCart({
                                        action: "update",
                                        participantId: p.id,
                                        cartItemId: ci.id,
                                        quantity: ci.quantity + 1,
                                      })
                                    }
                                  >
                                    <Plus className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() =>
                                      mutateCart({
                                        action: "remove",
                                        participantId: p.id,
                                        cartItemId: ci.id,
                                      })
                                    }
                                  >
                                    <Trash2 className="h-3 w-3 text-destructive" />
                                  </Button>
                                </>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Individual Bill Split, Separate Payment Simulation & Group Checkout */}
        <div className="space-y-6">
          {/* Group Coupon */}
          {room.status === "OPEN" && currentParticipant ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Tag className="h-4 w-4 text-primary" />
                  Group Coupon
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="CAMPUS20"
                    value={couponInput}
                    onChange={(e) =>
                      setCouponInput(e.target.value.toUpperCase())
                    }
                    className="h-9"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      mutateCart({ action: "coupon", couponCode: couponInput })
                    }
                  >
                    Apply
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SEED_OFFERS.filter((o) => o.badge !== "EXPIRED").map(
                    (offer) => (
                      <button
                        key={offer.id}
                        type="button"
                        onClick={() => {
                          setCouponInput(offer.code);
                          mutateCart({
                            action: "coupon",
                            couponCode: offer.code,
                          });
                        }}
                        className="rounded border px-2 py-0.5 text-[11px] font-mono text-primary hover:border-primary"
                      >
                        {offer.code}
                      </button>
                    )
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* Individual Shares & Reconciliation */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                Individual Bill Split & Reconciliation
              </CardTitle>
              <CardDescription>
                Fees split equally; discounts & 5% GST split proportionately.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {bill.individualShares.map((sh) => (
                <div
                  key={sh.participantId}
                  className="rounded-md border p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-sm">
                    <span>{sh.participantName}</span>
                    <span>{formatINR(sh.totalPayable)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>
                      Food {formatINR(sh.foodSubtotal)} − Disc{" "}
                      {formatINR(sh.discountShare)} + Tax{" "}
                      {formatINR(sh.taxShare)} + Fees {formatINR(sh.feeShare)}
                    </span>
                    <Badge
                      variant={
                        sh.paymentStatus === "PAID"
                          ? "success"
                          : sh.paymentStatus === "FAILED"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {sh.paymentStatus}
                    </Badge>
                  </div>
                </div>
              ))}

              <Separator />

              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Group Subtotal</span>
                  <span>{formatINR(bill.groupSubtotal)}</span>
                </div>
                {bill.groupDiscount > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon ({bill.couponCode})</span>
                    <span>−{formatINR(bill.groupDiscount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Delivery + Platform Fee
                  </span>
                  <span>
                    {formatINR(bill.groupDeliveryFee + bill.groupPlatformFee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Taxes (5% GST)</span>
                  <span>{formatINR(bill.groupTax)}</span>
                </div>
                <div className="flex justify-between font-bold text-base pt-1">
                  <span>Group Total</span>
                  <span>{formatINR(bill.groupTotal)}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Sum of individual shares: {formatINR(bill.sumOfIndividualTotals)}{" "}
                  • {bill.reconciled ? "Reconciled Exact Match" : "Mismatch"}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Separate Demo Payment for Current Participant */}
          {room.status === "OPEN" && currentParticipant && myShare && myShare.itemCount > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Pay Your Share ({formatINR(myShare.totalPayable)})
                </CardTitle>
                <CardDescription>
                  Simulated payment for {currentParticipant.name} only.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {myShare.paymentStatus === "PAID" ? (
                  <div className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-900 space-y-1">
                    <p className="font-semibold">
                      Your share is Paid (Demo) via {myShare.paymentMethod}!
                    </p>
                    <p>{rewardPreview.label}</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["UPI", "CARD", "COD"] as const).map((m) => (
                        <Button
                          key={m}
                          type="button"
                          size="sm"
                          variant={paymentMethod === m ? "default" : "outline"}
                          onClick={() => setPaymentMethod(m)}
                        >
                          {m}
                        </Button>
                      ))}
                    </div>
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() => handlePay("PAID")}
                    >
                      Pay {formatINR(myShare.totalPayable)} (Demo)
                    </Button>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={() => handlePay("FAILED")}
                      >
                        Simulate Failure
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={() => handlePay("CANCELLED")}
                      >
                        Cancel Payment
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ) : null}

          {/* Owner Group Checkout */}
          {room.status === "OPEN" && isOwner ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  Host Group Checkout (Simulated)
                </CardTitle>
                <CardDescription>
                  {unpaidPayingCount > 0
                    ? `Waiting on ${unpaidPayingCount} participant(s) to pay their share.`
                    : bill.groupSubtotal === 0
                    ? "Add items before submitting."
                    : "All participants with items have paid! Ready to submit."}
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Button
                  type="button"
                  className="w-full"
                  disabled={
                    submittingOrder ||
                    unpaidPayingCount > 0 ||
                    bill.groupSubtotal === 0
                  }
                  onClick={handleGroupCheckout}
                >
                  {submittingOrder
                    ? "Submitting Group Order..."
                    : `Submit Group Order (${formatINR(bill.groupTotal)})`}
                </Button>
              </CardFooter>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
