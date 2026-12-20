import type { OrderStatus } from "./types";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return inrFormatter.format(rupees);
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatElapsed(iso: string, nowMs: number = Date.now()): string {
  const start = new Date(iso).getTime();
  if (Number.isNaN(start)) return "0:00";
  const diffSec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    shortLabel: string;
    bg: string;
    text: string;
    border: string;
    stepIndex: number;
  }
> = {
  received: {
    label: "Order Received",
    shortLabel: "New",
    bg: "bg-orange",
    text: "text-oat-light",
    border: "border-cocoa",
    stepIndex: 0,
  },
  accepted: {
    label: "Accepted",
    shortLabel: "Accepted",
    bg: "bg-oat-deep",
    text: "text-cocoa",
    border: "border-cocoa",
    stepIndex: 1,
  },
  preparing: {
    label: "Preparing",
    shortLabel: "Preparing",
    bg: "bg-cocoa",
    text: "text-oat",
    border: "border-cocoa",
    stepIndex: 2,
  },
  ready: {
    label: "Ready to Serve",
    shortLabel: "Ready",
    bg: "bg-green",
    text: "text-oat",
    border: "border-cocoa",
    stepIndex: 3,
  },
  served: {
    label: "Served",
    shortLabel: "Served",
    bg: "bg-oat-light",
    text: "text-green",
    border: "border-green",
    stepIndex: 4,
  },
  rejected: {
    label: "Rejected",
    shortLabel: "Rejected",
    bg: "bg-cocoa-dark",
    text: "text-orange",
    border: "border-cocoa",
    stepIndex: -1,
  },
};

export const ORDER_PROGRESS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "received", label: "Received" },
  { status: "accepted", label: "Accepted" },
  { status: "preparing", label: "Preparing" },
  { status: "ready", label: "Ready" },
  { status: "served", label: "Served" },
];

export function formatOrderNumber(seq: number): string {
  return `#TF-${seq}`;
}
