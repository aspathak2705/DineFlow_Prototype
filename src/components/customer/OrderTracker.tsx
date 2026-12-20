"use client";

import React from "react";
import { Check, Clock, AlertTriangle, UtensilsCrossed } from "lucide-react";
import {
  formatINR,
  formatTime,
  ORDER_PROGRESS_STEPS,
  ORDER_STATUS_META,
} from "@/lib/format";
import type { Order } from "@/lib/types";
import { StatusBadge } from "@/components/ui/Badge";

interface OrderTrackerProps {
  order: Order;
}

export function OrderTracker({ order }: OrderTrackerProps) {
  const meta = ORDER_STATUS_META[order.status];
  const isRejected = order.status === "rejected";

  return (
    <div className="space-y-4">
      <div className="rounded-[4px] border-[3px] border-cocoa bg-oat p-4 shadow-brutal-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-cocoa/70">
              {order.tableLabel} · {formatTime(order.createdAt)}
            </p>
            <p className="font-display text-4xl text-cocoa">
              {order.orderNumber}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        {isRejected ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-[3px] border-2 border-cocoa bg-cocoa-dark p-3 text-oat">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-orange">
                Order Rejected
              </p>
              <p className="mt-1 text-sm">
                {order.rejectionReason || "Unable to fulfill this order right now."}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <div className="grid grid-cols-5 gap-1.5">
              {ORDER_PROGRESS_STEPS.map((step, idx) => {
                const done = meta.stepIndex >= idx;
                const current = meta.stepIndex === idx;
                return (
                  <div key={step.status} className="flex flex-col items-center">
                    <div
                      className={[
                        "flex h-9 w-9 items-center justify-center rounded-[3px] border-2 border-cocoa text-xs font-bold transition-colors",
                        current
                          ? "bg-orange text-oat-light shadow-[2px_2px_0_#42302D]"
                          : done
                          ? "bg-green text-oat"
                          : "bg-oat-light text-cocoa/40",
                      ].join(" ")}
                    >
                      {done && !current ? (
                        <Check className="h-4 w-4 stroke-[3]" />
                      ) : current ? (
                        <Clock className="h-4 w-4" />
                      ) : (
                        idx + 1
                      )}
                    </div>
                    <span
                      className={[
                        "mt-1.5 text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-tight leading-tight",
                        current
                          ? "text-orange"
                          : done
                          ? "text-green"
                          : "text-cocoa/45",
                      ].join(" ")}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-[3px] border-2 border-cocoa bg-oat-light px-3 py-2.5 text-xs font-semibold text-cocoa">
              {order.status === "received" &&
                "Sent to the counter & kitchen. Waiting for confirmation."}
              {order.status === "accepted" &&
                "Confirmed! Our kitchen has your ticket queued."}
              {order.status === "preparing" &&
                "Freshly cooking right now. Hang tight."}
              {order.status === "ready" &&
                "Your food is ready! Our team is bringing it to your table."}
              {order.status === "served" &&
                "Served at your table. Enjoy your meal at The Daily Roast!"}
            </div>
          </div>
        )}
      </div>

      {/* Item summary */}
      <div className="rounded-[4px] border-2 border-cocoa bg-oat-light p-4">
        <div className="mb-3 flex items-center gap-2 border-b-2 border-cocoa/15 pb-2">
          <UtensilsCrossed className="h-4 w-4 text-orange" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-cocoa">
            Order Summary
          </h3>
        </div>
        <ul className="space-y-2.5 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-cocoa">
                  <span className="mr-1.5 inline-block rounded-[2px] border border-cocoa bg-oat-deep px-1.5 text-xs tabular-nums">
                    {item.quantity}x
                  </span>
                  {item.name}
                </p>
                {item.modifiers.length > 0 && (
                  <p className="mt-0.5 text-xs text-cocoa/70">
                    + {item.modifiers.map((m) => m.name).join(", ")}
                  </p>
                )}
                {item.notes && (
                  <p className="mt-0.5 text-xs italic text-orange">
                    Note: {item.notes}
                  </p>
                )}
              </div>
              <span className="shrink-0 font-bold tabular-nums text-cocoa">
                {formatINR(item.lineTotalPaise)}
              </span>
            </li>
          ))}
        </ul>

        {order.specialInstructions && (
          <div className="mt-3 rounded-[2px] border border-cocoa/30 bg-oat px-2.5 py-2 text-xs text-cocoa">
            <span className="font-bold uppercase">Kitchen note:</span>{" "}
            {order.specialInstructions}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t-2 border-cocoa pt-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-cocoa/70">
              Total (Demo · Unpaid)
            </p>
          </div>
          <p className="font-display text-2xl tabular-nums text-cocoa">
            {formatINR(order.totalPaise)}
          </p>
        </div>
      </div>

      <p className="text-center text-[11px] font-semibold uppercase tracking-wider text-cocoa/60">
        Updates automatically from live kitchen actions
      </p>
    </div>
  );
}
