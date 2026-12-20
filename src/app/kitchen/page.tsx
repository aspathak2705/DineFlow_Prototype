"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChefHat,
  CheckCircle2,
  ClipboardList,
  Clock,
  Flame,
  RefreshCw,
} from "lucide-react";
import { useTableFlow } from "@/hooks/useTableFlow";
import { formatElapsed, formatTime } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { TagPill } from "@/components/ui/Badge";

type KitchenColumn = "new" | "preparing" | "ready";

export default function KitchenDisplayPage() {
  const { data, loading, error, lastSyncedAt, refresh } = useTableFlow(2500);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [mobileCol, setMobileCol] = useState<KitchenColumn>("new");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Live 1s clock for elapsed prep timers
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setNowMs(Date.now());
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  async function updateKitchenStatus(orderId: string, status: OrderStatus) {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, role: "kitchen" }),
      });
      const json = (await res.json()) as { error?: string; order?: Order };
      if (!res.ok) {
        showToast(json.error || "Could not update ticket.");
        return;
      }
      await refresh();
      showToast(`${json.order?.orderNumber ?? "Ticket"} → ${status.toUpperCase()}`);
    } catch {
      showToast("Network error. Retry.");
    } finally {
      setBusyId(null);
    }
  }

  const columns = useMemo(() => {
    const all = data?.orders ?? [];
    const sorted = [...all].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    return {
      new: sorted.filter((o) => o.status === "received"),
      preparing: sorted.filter(
        (o) => o.status === "accepted" || o.status === "preparing"
      ),
      ready: sorted.filter((o) => o.status === "ready"),
    };
  }, [data?.orders]);

  return (
    <div className="min-h-screen bg-cocoa-dark text-oat">
      {/* KDS Header */}
      <header className="sticky top-0 z-30 border-b-[3px] border-oat bg-green px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[3px] border-2 border-oat bg-orange text-oat-light">
              <ChefHat className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl leading-none text-oat sm:text-3xl">
                  Kitchen Display
                </h1>
                <TagPill tone="cocoa">Demo Access · KDS</TagPill>
              </div>
              <p className="mt-0.5 text-[11px] font-bold uppercase tracking-widest text-oat-deep">
                {data?.restaurant.name ?? "The Daily Roast"} · Visual Ticket
                Board
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lastSyncedAt && (
              <span className="hidden rounded-[2px] border border-oat/40 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-oat-deep sm:inline">
                ● Live 2.5s Sync
              </span>
            )}
            <Button variant="outline" size="sm" onClick={refresh}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
            <Link href="/manager">
              <Button variant="dark" size="sm">
                <ClipboardList className="h-4 w-4" /> Manager
              </Button>
            </Link>
            <Link href="/demo">
              <Button variant="ghost" size="sm" className="text-oat hover:bg-green-dark">
                Demo Hub
              </Button>
            </Link>
          </div>
        </div>

        {/* Mobile Column Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-2 lg:hidden">
          {(
            [
              { id: "new", label: `New (${columns.new.length})` },
              {
                id: "preparing",
                label: `Prep (${columns.preparing.length})`,
              },
              { id: "ready", label: `Ready (${columns.ready.length})` },
            ] as { id: KitchenColumn; label: string }[]
          ).map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => setMobileCol(col.id)}
              className={[
                "min-h-[44px] rounded-[2px] border-2 px-2 text-xs font-bold uppercase tracking-wider cursor-pointer",
                mobileCol === col.id
                  ? "border-cocoa bg-orange text-oat-light"
                  : "border-oat/50 bg-green-dark text-oat",
              ].join(" ")}
            >
              {col.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] p-4 sm:p-6">
        {toast && (
          <div className="mb-4 rounded-[3px] border-2 border-oat bg-orange px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-oat-light">
            {toast}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-[3px] border-2 border-orange bg-cocoa px-4 py-2.5 text-xs font-bold text-orange">
            Sync warning: {error}
          </div>
        )}

        {loading && !data ? (
          <p className="font-display py-16 text-center text-4xl text-oat">
            Loading Kitchen Tickets...
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* NEW COLUMN */}
            <section
              className={[
                "space-y-4",
                mobileCol !== "new" ? "hidden lg:block" : "",
              ].join(" ")}
            >
              <div className="flex items-center justify-between rounded-[3px] border-[3px] border-cocoa bg-orange px-4 py-3 text-oat-light shadow-[4px_4px_0_#FEF3C4]">
                <h2 className="font-display text-3xl">New Tickets</h2>
                <span className="rounded-[2px] border-2 border-cocoa bg-oat-light px-2.5 py-0.5 font-display text-2xl tabular-nums text-cocoa">
                  {columns.new.length}
                </span>
              </div>

              {columns.new.length === 0 ? (
                <EmptyColumn text="All new tickets acknowledged." />
              ) : (
                columns.new.map((order) => (
                  <KitchenTicket
                    key={order.id}
                    order={order}
                    nowMs={nowMs}
                    busy={busyId === order.id}
                    onAction={updateKitchenStatus}
                    variant="new"
                  />
                ))
              )}
            </section>

            {/* PREPARING COLUMN */}
            <section
              className={[
                "space-y-4",
                mobileCol !== "preparing" ? "hidden lg:block" : "",
              ].join(" ")}
            >
              <div className="flex items-center justify-between rounded-[3px] border-[3px] border-cocoa bg-oat px-4 py-3 text-cocoa shadow-[4px_4px_0_#EA662C]">
                <h2 className="font-display flex items-center gap-2 text-3xl">
                  <Flame className="h-6 w-6 text-orange" /> Preparing
                </h2>
                <span className="rounded-[2px] border-2 border-cocoa bg-cocoa px-2.5 py-0.5 font-display text-2xl tabular-nums text-oat">
                  {columns.preparing.length}
                </span>
              </div>

              {columns.preparing.length === 0 ? (
                <EmptyColumn text="Nothing on the pass right now." />
              ) : (
                columns.preparing.map((order) => (
                  <KitchenTicket
                    key={order.id}
                    order={order}
                    nowMs={nowMs}
                    busy={busyId === order.id}
                    onAction={updateKitchenStatus}
                    variant="preparing"
                  />
                ))
              )}
            </section>

            {/* READY COLUMN */}
            <section
              className={[
                "space-y-4",
                mobileCol !== "ready" ? "hidden lg:block" : "",
              ].join(" ")}
            >
              <div className="flex items-center justify-between rounded-[3px] border-[3px] border-cocoa bg-green px-4 py-3 text-oat shadow-[4px_4px_0_#FEF3C4]">
                <h2 className="font-display flex items-center gap-2 text-3xl">
                  <CheckCircle2 className="h-6 w-6 text-oat-deep" /> Ready
                </h2>
                <span className="rounded-[2px] border-2 border-oat bg-oat-light px-2.5 py-0.5 font-display text-2xl tabular-nums text-green">
                  {columns.ready.length}
                </span>
              </div>

              {columns.ready.length === 0 ? (
                <EmptyColumn text="No tickets waiting for pickup." />
              ) : (
                columns.ready.map((order) => (
                  <KitchenTicket
                    key={order.id}
                    order={order}
                    nowMs={nowMs}
                    busy={busyId === order.id}
                    onAction={updateKitchenStatus}
                    variant="ready"
                  />
                ))
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function EmptyColumn({ text }: { text: string }) {
  return (
    <div className="rounded-[4px] border-2 border-dashed border-oat/35 p-8 text-center text-sm font-semibold text-oat/60">
      {text}
    </div>
  );
}

function KitchenTicket({
  order,
  nowMs,
  busy,
  onAction,
  variant,
}: {
  order: Order;
  nowMs: number;
  busy: boolean;
  onAction: (id: string, status: OrderStatus) => void;
  variant: KitchenColumn;
}) {
  const isUrgent = nowMs - new Date(order.createdAt).getTime() > 10 * 60_000;

  return (
    <article
      className={[
        "rounded-[4px] border-[3px] bg-oat-light p-4 text-cocoa",
        variant === "new"
          ? "border-orange animate-ticket-new"
          : "border-cocoa shadow-[5px_5px_0_#FEF3C4]",
      ].join(" ")}
    >
      {/* Ticket Header */}
      <div className="flex items-start justify-between gap-2 border-b-[3px] border-cocoa pb-3">
        <div>
          <p className="font-display text-4xl leading-none text-cocoa sm:text-5xl">
            {order.orderNumber}
          </p>
          <p className="mt-1 text-xs font-bold uppercase tracking-wider text-cocoa/70">
            In at {formatTime(order.createdAt)}
            {order.customerName ? ` · ${order.customerName}` : ""}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <span className="rounded-[2px] border-2 border-cocoa bg-green px-3 py-1 font-display text-2xl leading-none text-oat">
            {order.tableCode}
          </span>
          <span
            className={[
              "inline-flex items-center gap-1 rounded-[2px] border border-cocoa px-2 py-0.5 text-xs font-bold tabular-nums",
              isUrgent && variant !== "ready"
                ? "bg-orange text-oat-light"
                : "bg-oat-deep text-cocoa",
            ].join(" ")}
          >
            <Clock className="h-3 w-3" />
            {formatElapsed(order.createdAt, nowMs)}
          </span>
        </div>
      </div>

      {/* Items */}
      <ul className="my-4 space-y-3">
        {order.items.map((item) => (
          <li
            key={item.id}
            className="flex items-start gap-3 border-b border-cocoa/15 pb-2.5 last:border-b-0 last:pb-0"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border-2 border-cocoa bg-oat font-display text-2xl tabular-nums text-cocoa">
              {item.quantity}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold leading-tight text-cocoa">
                {item.name}
              </p>
              {item.modifiers.length > 0 && (
                <p className="mt-0.5 text-xs font-bold uppercase tracking-wide text-green">
                  + {item.modifiers.map((m) => m.name).join(" · ")}
                </p>
              )}
              {item.notes && (
                <p className="mt-1 inline-block rounded-[2px] border border-orange bg-orange/15 px-2 py-0.5 text-xs font-bold text-orange">
                  NOTE: {item.notes}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      {order.specialInstructions && (
        <div className="mb-4 rounded-[3px] border-2 border-cocoa bg-oat p-2.5 text-xs font-bold text-cocoa">
          <span className="uppercase text-orange">Special:</span>{" "}
          {order.specialInstructions}
        </div>
      )}

      {/* Actions (Role-scoped: kitchen cannot edit payment or restaurant config) */}
      {variant === "new" && (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="lg"
            disabled={busy}
            onClick={() => onAction(order.id, "accepted")}
          >
            Accept
          </Button>
          <Button
            variant="primary"
            size="lg"
            disabled={busy}
            onClick={() => onAction(order.id, "preparing")}
          >
            Start Prep
          </Button>
        </div>
      )}

      {variant === "preparing" && order.status === "accepted" && (
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={busy}
          onClick={() => onAction(order.id, "preparing")}
        >
          Start Preparing
        </Button>
      )}

      {variant === "preparing" && order.status === "preparing" && (
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          disabled={busy}
          onClick={() => onAction(order.id, "ready")}
        >
          Mark Ready
        </Button>
      )}

      {variant === "ready" && (
        <div className="rounded-[3px] border-2 border-green bg-oat px-3 py-2.5 text-center text-xs font-bold uppercase tracking-widest text-green">
          Ready · Awaiting Server Pickup
        </div>
      )}
    </article>
  );
}
