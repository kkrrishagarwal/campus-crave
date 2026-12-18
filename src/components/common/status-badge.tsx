import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/types";

const STATUS_CONFIG: Record<
  OrderStatus,
  {
    label: string;
    variant: "default" | "secondary" | "success" | "warning" | "destructive";
  }
> = {
  PLACED: { label: "Order Placed", variant: "secondary" },
  ACCEPTED: { label: "Restaurant Accepted", variant: "default" },
  PREPARING: { label: "Preparing Food", variant: "warning" },
  PARTNER_ASSIGNED: { label: "Partner Assigned", variant: "default" },
  TRAVELLING_TO_RESTAURANT: {
    label: "Partner Heading to Kitchen",
    variant: "default",
  },
  PICKED_UP: { label: "Food Picked Up", variant: "default" },
  TRAVELLING_TO_CUSTOMER: {
    label: "Out for Delivery",
    variant: "default",
  },
  ARRIVED: { label: "Arrived at Location", variant: "warning" },
  DELIVERED: { label: "Delivered", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    variant: "secondary" as const,
  };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
