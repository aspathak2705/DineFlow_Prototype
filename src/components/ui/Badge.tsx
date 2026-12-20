import React from "react";
import { ORDER_STATUS_META } from "@/lib/format";
import type { DietaryType, OrderStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-[2px] border-2 px-2.5 py-1 text-xs font-bold uppercase tracking-wider whitespace-nowrap",
        meta.bg,
        meta.text,
        meta.border,
      ].join(" ")}
    >
      <span className="inline-block h-2 w-2 rounded-full bg-current opacity-85" />
      {meta.shortLabel}
    </span>
  );
}

export function DietaryMark({ type }: { type: DietaryType }) {
  const isVeg = type === "veg";
  const label = isVeg ? "Vegetarian" : "Non-Vegetarian";
  return (
    <span
      aria-label={label}
      title={label}
      className={[
        "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border-2 bg-oat-light",
        isVeg ? "border-green" : "border-orange",
      ].join(" ")}
    >
      <span
        className={[
          "h-2.5 w-2.5 rounded-full",
          isVeg ? "bg-green" : "bg-orange",
        ].join(" ")}
      />
    </span>
  );
}

export function TagPill({
  children,
  tone = "oat",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "oat" | "orange" | "green" | "cocoa";
  className?: string;
}) {
  const toneClasses = {
    oat: "bg-oat-deep text-cocoa border-cocoa",
    orange: "bg-orange text-oat-light border-cocoa",
    green: "bg-green text-oat border-cocoa",
    cocoa: "bg-cocoa text-oat border-cocoa",
  }[tone];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[2px] border-2 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider whitespace-nowrap ${toneClasses} ${className}`}
    >
      {children}
    </span>
  );
}
