"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChefHat,
  ClipboardList,
  Coffee,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutGrid,
  RefreshCw,
  Settings,
  Table2,
  XCircle,
} from "lucide-react";
import { useTableFlow } from "@/hooks/useTableFlow";
import { formatElapsed, formatINR, formatTime } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { DietaryMark, StatusBadge, TagPill } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

type ManagerTab = "overview" | "orders" | "tables" | "settings";
type OrderFilter = "active" | "received" | "preparing" | "ready" | "history";

export default function ManagerDashboardPage() {
  const { data, loading, error, lastSyncedAt, refresh } = useTableFlow(2500);

  const [tab, setTab] = useState<ManagerTab>("orders");
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("active");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Reject modal
  const [rejectTarget, setRejectTarget] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);

  // Settings form
  const [restName, setRestName] = useState("");
  const [restDesc, setRestDesc] = useState("");
  const [restPhone, setRestPhone] = useState("");
  const [restAddress, setRestAddress] = useState("");
  const [restHours, setRestHours] = useState("");
  const [savingRest, setSavingRest] = useState(false);

  // Inline price edits keyed by menuItemId (in rupees string)
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!data?.restaurant) return;
    setRestName((prev) => prev || data.restaurant.name);
    setRestDesc((prev) => prev || data.restaurant.description);
    setRestPhone((prev) => prev || data.restaurant.phone);
    setRestAddress((prev) => prev || data.restaurant.address);
    setRestHours((prev) => prev || data.restaurant.hours);
  }, [data?.restaurant]);

  useEffect(() => {
    if (!data?.menuItems) return;
    setPriceDrafts((prev) => {
      const next = { ...prev };
      for (const item of data.menuItems) {
        if (next[item.id] === undefined) {
          next[item.id] = String(Math.round(item.pricePaise / 100));
        }
      }
      return next;
    });
  }, [data?.menuItems]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  }

  async function updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    rejectionReason?: string
  ) {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, role: "manager", rejectionReason }),
      });
      const json = (await res.json()) as { error?: string; order?: Order };
      if (!res.ok) {
        showToast(json.error || "Status update failed.");
        return false;
      }
      await refresh();
      showToast(`${json.order?.orderNumber ?? "Order"} → ${status.toUpperCase()}`);
      return true;
    } catch {
      showToast("Network error while updating order.");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmReject() {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      setRejectError("Please provide a short reason for rejecting.");
      return;
    }
    setRejectError(null);
    const ok = await updateOrderStatus(
      rejectTarget.id,
      "rejected",
      rejectReason.trim()
    );
    if (ok) {
      setRejectTarget(null);
      setRejectReason("");
    }
  }

  async function handleSaveRestaurant(e: React.FormEvent) {
    e.preventDefault();
    setSavingRest(true);
    try {
      const res = await fetch("/api/restaurant", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: restName,
          description: restDesc,
          phone: restPhone,
          address: restAddress,
          hours: restHours,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      await refresh();
      showToast("Restaurant profile updated.");
    } catch {
      showToast("Failed to save restaurant profile.");
    } finally {
      setSavingRest(false);
    }
  }

  async function toggleItemAvailability(id: string, nextAvailable: boolean) {
    setBusyId(id);
    try {
      const res = await fetch("/api/menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "item", id, available: nextAvailable }),
      });
      if (!res.ok) throw new Error("Failed");
      await refresh();
      showToast(nextAvailable ? "Item marked Available." : "Item marked Sold Out.");
    } catch {
      showToast("Failed to update availability.");
    } finally {
      setBusyId(null);
    }
  }

  async function saveItemPrice(id: string) {
    const raw = priceDrafts[id] ?? "";
    const rupees = Number(raw);
    if (!Number.isFinite(rupees) || rupees < 0 || rupees > 100000) {
      showToast("Enter a valid INR price.");
      return;
    }
    const pricePaise = Math.round(rupees * 100);
    setBusyId(id);
    try {
      const res = await fetch("/api/menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "item", id, pricePaise }),
      });
      if (!res.ok) throw new Error("Failed");
      await refresh();
      showToast(`Price updated to ${formatINR(pricePaise)}.`);
    } catch {
      showToast("Failed to update price.");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleCategoryVisibility(id: string, visible: boolean) {
    setBusyId(id);
    try {
      const res = await fetch("/api/menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "category", id, visible }),
      });
      if (!res.ok) throw new Error("Failed");
      await refresh();
      showToast(visible ? "Category visible on menu." : "Category hidden.");
    } catch {
      showToast("Failed to update category.");
    } finally {
      setBusyId(null);
    }
  }

  const orders = data?.orders ?? [];
  const tables = data?.tables ?? [];
  const categories = data?.categories ?? [];
  const menuItems = data?.menuItems ?? [];
  const slug = data?.restaurant.slug ?? "the-daily-roast";

  const metrics = useMemo(() => {
    const active = orders.filter(
      (o) => o.status !== "served" && o.status !== "rejected"
    );
    const received = orders.filter((o) => o.status === "received");
    const preparing = orders.filter(
      (o) => o.status === "preparing" || o.status === "accepted"
    );
    const ready = orders.filter((o) => o.status === "ready");
    const occupiedCodes = new Set(active.map((o) => o.tableCode));
    const unpaidDemoPaise = active.reduce((s, o) => s + o.totalPaise, 0);

    return {
      activeCount: active.length,
      newCount: received.length,
      preparingCount: preparing.length,
      readyCount: ready.length,
      occupiedTables: occupiedCodes.size,
      unpaidDemoPaise,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    switch (orderFilter) {
      case "active":
        return orders.filter(
          (o) => o.status !== "served" && o.status !== "rejected"
        );
      case "received":
        return orders.filter((o) => o.status === "received");
      case "preparing":
        return orders.filter(
          (o) => o.status === "preparing" || o.status === "accepted"
        );
      case "ready":
        return orders.filter((o) => o.status === "ready");
      case "history":
        return orders.filter(
          (o) => o.status === "served" || o.status === "rejected"
        );
    }
  }, [orders, orderFilter]);

  const navItems: { id: ManagerTab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <LayoutGrid className="h-4 w-4" /> },
    { id: "orders", label: "Orders", icon: <ClipboardList className="h-4 w-4" /> },
    { id: "tables", label: "Tables", icon: <Table2 className="h-4 w-4" /> },
    { id: "settings", label: "Menu & Config", icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-oat text-cocoa lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r-[3px] lg:border-cocoa lg:bg-green lg:text-oat">
        <div className="border-b-2 border-oat/20 p-5">
          <Link href="/demo" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[3px] border-2 border-oat bg-orange text-oat-light">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-2xl leading-none text-oat">
                TableFlow
              </p>
              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-oat-deep">
                Manager Console
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-2 p-4">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={[
                  "flex min-h-[46px] w-full items-center gap-3 rounded-[3px] border-2 px-3.5 text-left text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors",
                  active
                    ? "border-cocoa bg-orange text-oat-light shadow-brutal-sm"
                    : "border-transparent bg-transparent text-oat hover:border-oat/40 hover:bg-green-dark",
                ].join(" ")}
              >
                {item.icon}
                {item.label}
                {item.id === "orders" && metrics.newCount > 0 && (
                  <span className="ml-auto rounded-[2px] border border-cocoa bg-oat px-1.5 py-0.5 text-[11px] font-bold text-cocoa">
                    {metrics.newCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t-2 border-oat/20 p-4">
          <p className="text-[10px] font-bold uppercase tracking-widest text-oat-deep">
            Quick Jump
          </p>
          <Link
            href="/kitchen"
            className="flex min-h-[42px] items-center justify-between rounded-[3px] border-2 border-oat/60 px-3 text-xs font-bold uppercase text-oat hover:bg-oat hover:text-green"
          >
            <span className="flex items-center gap-2">
              <ChefHat className="h-4 w-4" /> Kitchen KDS
            </span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={`/menu/${slug}/table/T04`}
            className="flex min-h-[42px] items-center justify-between rounded-[3px] border-2 border-oat/60 px-3 text-xs font-bold uppercase text-oat hover:bg-oat hover:text-green"
          >
            <span>Table 04 Menu</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/demo"
            className="flex min-h-[42px] items-center justify-center rounded-[3px] border-2 border-oat/30 px-3 text-xs font-bold uppercase text-oat-deep hover:border-oat hover:text-oat"
          >
            ← Demo Hub
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Demo Banner + Mobile Nav */}
        <header className="sticky top-0 z-30 border-b-[3px] border-cocoa bg-oat-light">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <TagPill tone="cocoa">Demo Access · Manager</TagPill>
              <span className="hidden text-xs font-bold text-cocoa/75 sm:inline">
                {data?.restaurant.name ?? "The Daily Roast"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {lastSyncedAt && (
                <span className="hidden text-[11px] font-semibold uppercase tracking-wider text-green sm:inline">
                  ● Live Sync
                </span>
              )}
              <Button variant="outline" size="sm" onClick={refresh}>
                <RefreshCw className="h-4 w-4" />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
              <Link href="/kitchen" className="lg:hidden">
                <Button variant="secondary" size="sm">
                  <ChefHat className="h-4 w-4" /> KDS
                </Button>
              </Link>
            </div>
          </div>

          {/* Mobile Tabs */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t-2 border-cocoa/15 px-4 py-2 lg:hidden">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={[
                    "flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[2px] border-2 px-3 text-xs font-bold uppercase tracking-wider cursor-pointer",
                    active
                      ? "border-cocoa bg-orange text-oat-light"
                      : "border-cocoa bg-oat text-cocoa",
                  ].join(" ")}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {toast && (
            <div className="mb-4 rounded-[3px] border-2 border-cocoa bg-green px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-oat shadow-brutal-sm">
              {toast}
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-[3px] border-2 border-cocoa bg-cocoa-dark px-4 py-2.5 text-xs font-bold text-orange">
              Sync issue: {error}
            </div>
          )}

          {loading && !data ? (
            <p className="font-display py-12 text-center text-3xl text-cocoa">
              Loading Dashboard...
            </p>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {tab === "overview" && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-4xl text-cocoa sm:text-5xl">
                      Operations Overview
                    </h1>
                    <p className="mt-1 text-sm text-cocoa/75">
                      Real-time snapshot of orders, occupied tables, and unpaid
                      demo value.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                    <MetricCard
                      label="Active Orders"
                      value={String(metrics.activeCount)}
                      tone="oat"
                    />
                    <MetricCard
                      label="New / Unaccepted"
                      value={String(metrics.newCount)}
                      tone="orange"
                    />
                    <MetricCard
                      label="Preparing"
                      value={String(metrics.preparingCount)}
                      tone="cocoa"
                    />
                    <MetricCard
                      label="Ready to Serve"
                      value={String(metrics.readyCount)}
                      tone="green"
                    />
                    <MetricCard
                      label="Tables Occupied"
                      value={`${metrics.occupiedTables}/${tables.length}`}
                      tone="oat"
                    />
                    <MetricCard
                      label="Open Demo Value"
                      value={formatINR(metrics.unpaidDemoPaise)}
                      sub="Demo · Unpaid"
                      tone="oat"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Button variant="primary" onClick={() => setTab("orders")}>
                      Manage Orders
                    </Button>
                    <Button variant="secondary" onClick={() => setTab("settings")}>
                      Edit Menu & Hours
                    </Button>
                    <Link href="/demo">
                      <Button variant="outline">Back to Demo Hub</Button>
                    </Link>
                  </div>
                </div>
              )}

              {/* ORDERS TAB */}
              {tab === "orders" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h1 className="font-display text-4xl text-cocoa sm:text-5xl">
                        Order Queue
                      </h1>
                      <p className="mt-1 text-sm text-cocoa/75">
                        Changes sync directly to Kitchen KDS and Customer tracking.
                      </p>
                    </div>
                  </div>

                  {/* Filter Rail */}
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    {(
                      [
                        { id: "active", label: `Active (${metrics.activeCount})` },
                        { id: "received", label: `New (${metrics.newCount})` },
                        {
                          id: "preparing",
                          label: `Preparing (${metrics.preparingCount})`,
                        },
                        { id: "ready", label: `Ready (${metrics.readyCount})` },
                        { id: "history", label: "History" },
                      ] as { id: OrderFilter; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOrderFilter(f.id)}
                        className={[
                          "min-h-[44px] shrink-0 rounded-[2px] border-2 px-3.5 text-xs font-bold uppercase tracking-wider cursor-pointer",
                          orderFilter === f.id
                            ? "border-cocoa bg-orange text-oat-light shadow-brutal-sm"
                            : "border-cocoa bg-oat-light text-cocoa hover:bg-oat-deep",
                        ].join(" ")}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="rounded-[4px] border-[3px] border-cocoa bg-oat-light p-10 text-center shadow-brutal-sm">
                      <p className="font-display text-3xl text-cocoa">
                        No Orders Here
                      </p>
                      <p className="mt-1 text-sm text-cocoa/70">
                        Place a sample order from the Customer QR menu to watch it
                        land live.
                      </p>
                      <Link
                        href={`/menu/${slug}/table/T04`}
                        className="mt-4 inline-block"
                      >
                        <Button variant="primary" size="sm">
                          Open Table 04 Menu
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                      {filteredOrders.map((order) => (
                        <article
                          key={order.id}
                          className={[
                            "flex flex-col justify-between rounded-[4px] border-[3px] border-cocoa bg-oat-light p-4 shadow-brutal",
                            order.status === "received" ? "animate-ticket-new" : "",
                          ].join(" ")}
                        >
                          <div>
                            <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-cocoa/15 pb-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-display text-3xl text-cocoa">
                                    {order.orderNumber}
                                  </span>
                                  <TagPill tone="green">
                                    {order.tableCode}
                                  </TagPill>
                                  <TagPill tone="oat">Demo · Unpaid</TagPill>
                                </div>
                                <p className="mt-1 text-xs font-semibold text-cocoa/70">
                                  {formatTime(order.createdAt)} ·{" "}
                                  {formatElapsed(order.createdAt)} ago
                                  {order.customerName
                                    ? ` · ${order.customerName}`
                                    : ""}
                                </p>
                              </div>
                              <StatusBadge status={order.status} />
                            </div>

                            <ul className="mt-3 space-y-2 text-sm">
                              {order.items.map((item) => (
                                <li
                                  key={item.id}
                                  className="flex items-start justify-between gap-2"
                                >
                                  <div>
                                    <span className="mr-1.5 inline-block rounded-[2px] border border-cocoa bg-oat px-1.5 text-xs font-bold tabular-nums">
                                      {item.quantity}x
                                    </span>
                                    <span className="font-bold text-cocoa">
                                      {item.name}
                                    </span>
                                    {item.modifiers.length > 0 && (
                                      <p className="ml-8 text-xs text-cocoa/70">
                                        +{" "}
                                        {item.modifiers
                                          .map((m) => m.name)
                                          .join(", ")}
                                      </p>
                                    )}
                                    {item.notes && (
                                      <p className="ml-8 text-xs font-semibold italic text-orange">
                                        {item.notes}
                                      </p>
                                    )}
                                  </div>
                                  <span className="shrink-0 font-bold tabular-nums text-cocoa/85">
                                    {formatINR(item.lineTotalPaise)}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            {order.specialInstructions && (
                              <div className="mt-3 rounded-[3px] border-2 border-cocoa/30 bg-oat px-3 py-2 text-xs text-cocoa">
                                <span className="font-bold uppercase">
                                  Note:
                                </span>{" "}
                                {order.specialInstructions}
                              </div>
                            )}

                            {order.rejectionReason && (
                              <div className="mt-3 rounded-[3px] border-2 border-cocoa bg-cocoa-dark px-3 py-2 text-xs text-orange">
                                <span className="font-bold uppercase">
                                  Rejected:
                                </span>{" "}
                                {order.rejectionReason}
                              </div>
                            )}
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-cocoa pt-3">
                            <span className="font-display text-2xl tabular-nums text-green">
                              {formatINR(order.totalPaise)}
                            </span>

                            <div className="flex flex-wrap gap-2">
                              {order.status === "received" && (
                                <>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    disabled={busyId === order.id}
                                    onClick={() =>
                                      updateOrderStatus(order.id, "accepted")
                                    }
                                  >
                                    <Check className="h-4 w-4" /> Accept
                                  </Button>
                                  <Button
                                    variant="danger"
                                    size="sm"
                                    disabled={busyId === order.id}
                                    onClick={() => {
                                      setRejectTarget(order);
                                      setRejectReason("");
                                      setRejectError(null);
                                    }}
                                  >
                                    <XCircle className="h-4 w-4" /> Reject
                                  </Button>
                                </>
                              )}

                              {order.status === "accepted" && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  disabled={busyId === order.id}
                                  onClick={() =>
                                    updateOrderStatus(order.id, "preparing")
                                  }
                                >
                                  Start Prep
                                </Button>
                              )}

                              {order.status === "preparing" && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  disabled={busyId === order.id}
                                  onClick={() =>
                                    updateOrderStatus(order.id, "ready")
                                  }
                                >
                                  Mark Ready
                                </Button>
                              )}

                              {order.status === "ready" && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  disabled={busyId === order.id}
                                  onClick={() =>
                                    updateOrderStatus(order.id, "served")
                                  }
                                >
                                  Mark Served
                                </Button>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TABLES TAB */}
              {tab === "tables" && (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-display text-4xl text-cocoa sm:text-5xl">
                      Table Status
                    </h1>
                    <p className="mt-1 text-sm text-cocoa/75">
                      Live occupancy derived from active dine-in orders.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {tables.map((tbl) => {
                      const activeForTable = orders.filter(
                        (o) =>
                          o.tableCode.toUpperCase() === tbl.code.toUpperCase() &&
                          o.status !== "served" &&
                          o.status !== "rejected"
                      );
                      const occupied = activeForTable.length > 0;
                      const sessionTotal = activeForTable.reduce(
                        (s, o) => s + o.totalPaise,
                        0
                      );

                      return (
                        <article
                          key={tbl.id}
                          className={[
                            "rounded-[4px] border-[3px] border-cocoa p-5 shadow-brutal",
                            occupied
                              ? "bg-oat-light"
                              : "bg-oat-deep/60",
                          ].join(" ")}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-display text-3xl text-cocoa">
                                {tbl.label}
                              </p>
                              <p className="text-xs font-bold uppercase tracking-wider text-cocoa/70">
                                {tbl.zone} · {tbl.seats} Seats
                              </p>
                            </div>
                            <TagPill tone={occupied ? "orange" : "green"}>
                              {occupied ? "Occupied" : "Available"}
                            </TagPill>
                          </div>

                          <div className="mt-4 space-y-1 border-t-2 border-cocoa/15 pt-3 text-sm font-semibold text-cocoa">
                            <p>
                              Active Orders:{" "}
                              <span className="tabular-nums font-bold">
                                {activeForTable.length}
                              </span>
                            </p>
                            <p>
                              Current Tab:{" "}
                              <span className="tabular-nums font-bold text-green">
                                {formatINR(sessionTotal)}
                              </span>
                            </p>
                          </div>

                          <Link
                            href={`/menu/${slug}/table/${tbl.code}`}
                            className="mt-4 block"
                          >
                            <Button variant="outline" size="sm" fullWidth>
                              Open {tbl.code} Menu{" "}
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SETTINGS & MENU TAB */}
              {tab === "settings" && (
                <div className="space-y-8">
                  <div>
                    <h1 className="font-display text-4xl text-cocoa sm:text-5xl">
                      Menu & Restaurant Config
                    </h1>
                    <p className="mt-1 text-sm text-cocoa/75">
                      Changes reflect on the customer QR menu on next sync (~2.5s).
                    </p>
                  </div>

                  {/* Restaurant Profile Form */}
                  <form
                    onSubmit={handleSaveRestaurant}
                    className="rounded-[4px] border-[3px] border-cocoa bg-oat-light p-5 shadow-brutal"
                  >
                    <h2 className="font-display mb-4 text-2xl text-cocoa">
                      Restaurant Profile
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-cocoa">
                          Name
                        </label>
                        <input
                          type="text"
                          value={restName}
                          onChange={(e) => setRestName(e.target.value)}
                          className="min-h-[44px] w-full rounded-[3px] border-2 border-cocoa bg-oat px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-cocoa">
                          Contact Number
                        </label>
                        <input
                          type="text"
                          value={restPhone}
                          onChange={(e) => setRestPhone(e.target.value)}
                          className="min-h-[44px] w-full rounded-[3px] border-2 border-cocoa bg-oat px-3 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-cocoa">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          value={restDesc}
                          onChange={(e) => setRestDesc(e.target.value)}
                          className="w-full rounded-[3px] border-2 border-cocoa bg-oat p-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-cocoa">
                          Address
                        </label>
                        <input
                          type="text"
                          value={restAddress}
                          onChange={(e) => setRestAddress(e.target.value)}
                          className="min-h-[44px] w-full rounded-[3px] border-2 border-cocoa bg-oat px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-cocoa">
                          Opening Hours
                        </label>
                        <input
                          type="text"
                          value={restHours}
                          onChange={(e) => setRestHours(e.target.value)}
                          className="min-h-[44px] w-full rounded-[3px] border-2 border-cocoa bg-oat px-3 text-sm"
                        />
                      </div>
                    </div>
                    <Button
                      type="submit"
                      variant="primary"
                      className="mt-4"
                      disabled={savingRest}
                    >
                      {savingRest ? "Saving..." : "Save Profile"}
                    </Button>
                  </form>

                  {/* Category Visibility */}
                  <section className="rounded-[4px] border-[3px] border-cocoa bg-oat-light p-5 shadow-brutal">
                    <h2 className="font-display mb-4 text-2xl text-cocoa">
                      Category Visibility
                    </h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {categories.map((cat) => (
                        <div
                          key={cat.id}
                          className="flex items-center justify-between gap-2 rounded-[3px] border-2 border-cocoa bg-oat p-3"
                        >
                          <span className="text-sm font-bold text-cocoa">
                            {cat.name}
                          </span>
                          <Button
                            size="sm"
                            variant={cat.visible ? "secondary" : "outline"}
                            disabled={busyId === cat.id}
                            onClick={() =>
                              toggleCategoryVisibility(cat.id, !cat.visible)
                            }
                          >
                            {cat.visible ? (
                              <>
                                <Eye className="h-3.5 w-3.5" /> Shown
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3.5 w-3.5" /> Hidden
                              </>
                            )}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Menu Item Availability & Pricing */}
                  <section className="rounded-[4px] border-[3px] border-cocoa bg-oat-light p-5 shadow-brutal">
                    <h2 className="font-display mb-4 text-2xl text-cocoa">
                      Menu Availability & Pricing
                    </h2>
                    <div className="space-y-3">
                      {menuItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-[3px] border-2 border-cocoa bg-oat p-3"
                        >
                          <div className="flex min-w-[200px] items-center gap-2.5">
                            <DietaryMark type={item.dietary} />
                            <div>
                              <p className="font-bold text-cocoa">{item.name}</p>
                              <p className="text-[11px] font-semibold uppercase text-cocoa/65">
                                {item.available ? "In Stock" : "Sold Out"}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold">₹</span>
                              <input
                                type="number"
                                min={0}
                                step={5}
                                value={priceDrafts[item.id] ?? ""}
                                onChange={(e) =>
                                  setPriceDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                aria-label={`Price in INR for ${item.name}`}
                                className="min-h-[44px] w-24 rounded-[3px] border-2 border-cocoa bg-oat-light px-2 text-sm font-bold tabular-nums"
                              />
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === item.id}
                                onClick={() => saveItemPrice(item.id)}
                              >
                                Save
                              </Button>
                            </div>

                            <Button
                              size="sm"
                              variant={item.available ? "secondary" : "danger"}
                              disabled={busyId === item.id}
                              onClick={() =>
                                toggleItemAvailability(item.id, !item.available)
                              }
                            >
                              {item.available ? "Available" : "Sold Out"}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject ${rejectTarget?.orderNumber ?? ""}`}
        subtitle="Customer will see this reason on their tracking screen"
        variant="dialog"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmReject}>
              Confirm Reject
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {rejectError && (
            <p className="text-xs font-bold text-orange">{rejectError}</p>
          )}
          <label
            htmlFor="reject-reason"
            className="block text-xs font-bold uppercase tracking-wider text-cocoa"
          >
            Reason
          </label>
          <textarea
            id="reject-reason"
            rows={3}
            placeholder="e.g. Ingredient out of stock for Paneer Tikka"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full rounded-[3px] border-2 border-cocoa bg-oat p-3 text-sm"
          />
        </div>
      </Modal>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone: "oat" | "orange" | "green" | "cocoa";
}) {
  const styles = {
    oat: "bg-oat-light text-cocoa",
    orange: "bg-orange text-oat-light",
    green: "bg-green text-oat",
    cocoa: "bg-cocoa text-oat",
  }[tone];

  return (
    <div
      className={`rounded-[4px] border-[3px] border-cocoa p-4 shadow-brutal-sm ${styles}`}
    >
      <p className="text-[11px] font-bold uppercase tracking-widest opacity-80">
        {label}
      </p>
      <p className="font-display mt-2 text-4xl tabular-nums sm:text-5xl">
        {value}
      </p>
      {sub && (
        <p className="mt-1 text-[10px] font-bold uppercase tracking-wider opacity-75">
          {sub}
        </p>
      )}
    </div>
  );
}
