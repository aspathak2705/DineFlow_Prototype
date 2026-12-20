"use client";

import React, { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  MapPin,
  Minus,
  Plus,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useTableFlow } from "@/hooks/useTableFlow";
import { formatINR } from "@/lib/format";
import type { CartEntry, MenuItem, Order } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { DietaryMark, StatusBadge, TagPill } from "@/components/ui/Badge";
import { FoodImage } from "@/components/ui/FoodImage";
import { Modal } from "@/components/ui/Modal";
import { OrderTracker } from "@/components/customer/OrderTracker";

function makeCartKey(menuItemId: string, modifierIds: string[], notes?: string) {
  const sorted = [...modifierIds].sort().join(",");
  return `${menuItemId}__${sorted}__${(notes ?? "").trim().toLowerCase()}`;
}

export default function CustomerMenuPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string; tableCode: string }>;
}) {
  const { restaurantSlug, tableCode } = use(params);
  const normalizedTable = tableCode.toUpperCase();
  const storageKey = `tableflow_orders_${restaurantSlug}_${normalizedTable}`;

  const { data, loading, error, refresh } = useTableFlow(2500);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [dietFilter, setDietFilter] = useState<"all" | "veg">("all");
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartBadgePop, setCartBadgePop] = useState(false);

  // Modals
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [selectedModIds, setSelectedModIds] = useState<string[]>([]);
  const [itemQty, setItemQty] = useState(1);
  const [itemNote, setItemNote] = useState("");

  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [orderInstructions, setOrderInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const draftRequestIdRef = useRef<string>("");

  const [trackedOrderIds, setTrackedOrderIds] = useState<string[]>([]);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [focusedOrderId, setFocusedOrderId] = useState<string | null>(null);

  // Restore saved order IDs for this table so refresh keeps tracking
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        if (Array.isArray(parsed)) setTrackedOrderIds(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const restaurant = data?.restaurant;
  const table = useMemo(
    () =>
      data?.tables.find((t) => t.code.toUpperCase() === normalizedTable) ?? null,
    [data?.tables, normalizedTable]
  );

  const visibleCategories = useMemo(
    () =>
      (data?.categories ?? [])
        .filter((c) => c.visible)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [data?.categories]
  );

  const visibleCategoryIds = useMemo(
    () => new Set(visibleCategories.map((c) => c.id)),
    [visibleCategories]
  );

  const filteredItems = useMemo(() => {
    return (data?.menuItems ?? []).filter((item) => {
      if (!visibleCategoryIds.has(item.categoryId)) return false;
      if (selectedCategoryId !== "all" && item.categoryId !== selectedCategoryId) {
        return false;
      }
      if (dietFilter === "veg" && item.dietary !== "veg") return false;
      return true;
    });
  }, [data?.menuItems, visibleCategoryIds, selectedCategoryId, dietFilter]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of visibleCategories) map.set(c.id, c.name);
    return map;
  }, [visibleCategories]);

  // Orders placed from this browser session for this table
  const myOrders: Order[] = useMemo(() => {
    if (!data?.orders) return [];
    return data.orders.filter(
      (o) =>
        o.tableCode.toUpperCase() === normalizedTable &&
        trackedOrderIds.includes(o.id)
    );
  }, [data?.orders, normalizedTable, trackedOrderIds]);

  const activeTrackedOrder = useMemo(() => {
    if (focusedOrderId) {
      return myOrders.find((o) => o.id === focusedOrderId) ?? myOrders[0] ?? null;
    }
    return myOrders[0] ?? null;
  }, [myOrders, focusedOrderId]);

  const cartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const cartSubtotalPaise = useMemo(
    () =>
      cart.reduce((sum, entry) => {
        const modsTotal = entry.modifiers.reduce((m, x) => m + x.pricePaise, 0);
        return sum + (entry.unitPricePaise + modsTotal) * entry.quantity;
      }, 0),
    [cart]
  );

  function triggerCartPop() {
    setCartBadgePop(true);
    window.setTimeout(() => setCartBadgePop(false), 260);
  }

  function openItemSheet(item: MenuItem) {
    if (!item.available) return;
    setActiveItem(item);
    setSelectedModIds([]);
    setItemQty(1);
    setItemNote("");
  }

  function toggleModifier(modId: string) {
    setSelectedModIds((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  }

  function handleAddFromSheet() {
    if (!activeItem) return;
    const chosenMods = activeItem.modifiers.filter((m) =>
      selectedModIds.includes(m.id)
    );
    const key = makeCartKey(activeItem.id, selectedModIds, itemNote);

    setCart((prev) => {
      draftRequestIdRef.current = "";
      const idx = prev.findIndex((e) => e.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + itemQty };
        return next;
      }
      return [
        ...prev,
        {
          key,
          menuItemId: activeItem.id,
          name: activeItem.name,
          unitPricePaise: activeItem.pricePaise,
          quantity: itemQty,
          modifiers: chosenMods,
          notes: itemNote.trim() || undefined,
        },
      ];
    });
    setActiveItem(null);
    triggerCartPop();
  }

  function handleQuickAdd(item: MenuItem) {
    if (!item.available) return;
    if (item.modifiers.length > 0) {
      openItemSheet(item);
      return;
    }
    const key = makeCartKey(item.id, []);
    setCart((prev) => {
      draftRequestIdRef.current = "";
      const idx = prev.findIndex((e) => e.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          key,
          menuItemId: item.id,
          name: item.name,
          unitPricePaise: item.pricePaise,
          quantity: 1,
          modifiers: [],
        },
      ];
    });
    triggerCartPop();
  }

  function updateCartQty(key: string, delta: number) {
    draftRequestIdRef.current = "";
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.key === key
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  }

  async function handlePlaceOrder() {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    if (!draftRequestIdRef.current) {
      draftRequestIdRef.current = `req-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 9)}`;
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug,
          tableCode: normalizedTable,
          customerName: customerName.trim() || undefined,
          specialInstructions: orderInstructions.trim() || undefined,
          clientRequestId: draftRequestIdRef.current,
          items: cart.map((entry) => ({
            menuItemId: entry.menuItemId,
            quantity: entry.quantity,
            modifierIds: entry.modifiers.map((m) => m.id),
            notes: entry.notes,
          })),
        }),
      });

      const json = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !json.order) {
        setSubmitError(json.error || "Could not place order. Please try again.");
        await refresh();
        return;
      }

      const newId = json.order.id;
      setTrackedOrderIds((prev) => {
        const next = [newId, ...prev.filter((id) => id !== newId)].slice(0, 10);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      setFocusedOrderId(newId);
      setCart([]);
      setCustomerName("");
      setOrderInstructions("");
      draftRequestIdRef.current = "";
      setCartOpen(false);
      setTrackerOpen(true);
      await refresh();
    } catch {
      setSubmitError("Network error. Check connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const unavailableCartIds = useMemo(() => {
    const map = new Set<string>();
    for (const m of data?.menuItems ?? []) {
      if (!m.available) map.add(m.id);
    }
    return map;
  }, [data?.menuItems]);

  const hasUnavailableInCart = useMemo(
    () => cart.some((entry) => unavailableCartIds.has(entry.menuItemId)),
    [cart, unavailableCartIds]
  );

  const activeItemTotalPaise = activeItem
    ? (activeItem.pricePaise +
        activeItem.modifiers
          .filter((m) => selectedModIds.includes(m.id))
          .reduce((s, m) => s + m.pricePaise, 0)) *
      itemQty
    : 0;

  if (loading && !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-oat p-6 text-center">
        <p className="font-display text-4xl text-cocoa">Loading Menu...</p>
        <p className="mt-2 text-xs font-bold uppercase tracking-widest text-cocoa/60">
          {normalizedTable} · The Daily Roast
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-oat p-6 text-center">
        <div className="max-w-sm rounded-[4px] border-[3px] border-cocoa bg-oat-light p-6 shadow-brutal">
          <p className="font-display text-3xl text-orange">Menu Unavailable</p>
          <p className="mt-2 text-sm text-cocoa/80">{error}</p>
          <Button variant="primary" className="mt-4" onClick={refresh}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-oat pb-28 text-cocoa">
      {/* Top Sticky Brand & Table Header */}
      <header className="sticky top-0 z-30 border-b-[3px] border-cocoa bg-green text-oat">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/demo"
              aria-label="Back to Demo Hub"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border-2 border-oat bg-green-dark text-oat hover:bg-oat hover:text-green"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <p className="font-display truncate text-xl leading-none text-oat sm:text-2xl">
                {restaurant?.name ?? "The Daily Roast"}
              </p>
              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-oat-deep">
                {table?.label ?? `Table ${normalizedTable}`} · QR Order
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-[2px] border-2 border-cocoa bg-orange px-2.5 py-1 font-display text-base text-oat-light shadow-[2px_2px_0_#FEF3C4]">
              {normalizedTable}
            </span>
            {myOrders.length > 0 && (
              <button
                type="button"
                onClick={() => setTrackerOpen(true)}
                aria-label="Track my order"
                className="flex h-10 items-center gap-1.5 rounded-[3px] border-2 border-oat bg-oat-light px-2.5 text-xs font-bold uppercase text-cocoa cursor-pointer brutal-press"
              >
                <ReceiptText className="h-4 w-4 text-orange" />
                <span className="hidden sm:inline">Track</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl">
        {/* Restaurant Hero Cover */}
        <section className="relative border-b-[3px] border-cocoa bg-cocoa">
          <div className="relative h-44 w-full overflow-hidden sm:h-56">
            <FoodImage
              src={restaurant?.coverImage ?? ""}
              alt={restaurant?.name ?? "The Daily Roast"}
              categoryName="All-Day Cafe & Kitchen"
              priority
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-cocoa/90 via-cocoa/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-oat">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h1 className="font-display text-4xl leading-none text-oat sm:text-5xl">
                    {restaurant?.name ?? "The Daily Roast"}
                  </h1>
                  <p className="mt-1 text-xs font-semibold text-oat-deep sm:text-sm">
                    {restaurant?.tagline}
                  </p>
                </div>
                <TagPill tone="orange">Dine-In · {table?.label ?? normalizedTable}</TagPill>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] font-medium text-oat/85">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-orange" />
                  {restaurant?.address}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-orange" />
                  {restaurant?.hours}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Live Active Order Banner */}
        {activeTrackedOrder && (
          <div className="px-4 pt-4">
            <button
              type="button"
              onClick={() => {
                setFocusedOrderId(activeTrackedOrder.id);
                setTrackerOpen(true);
              }}
              className="flex w-full items-center justify-between gap-3 rounded-[4px] border-[3px] border-cocoa bg-oat-light p-3.5 text-left shadow-brutal-sm cursor-pointer brutal-press"
            >
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-cocoa/70">
                  Live Order · Tap to Track
                </p>
                <p className="font-display mt-0.5 text-2xl text-cocoa">
                  {activeTrackedOrder.orderNumber}
                </p>
              </div>
              <StatusBadge status={activeTrackedOrder.status} />
            </button>
          </div>
        )}

        {/* Sticky Category & Diet Filter Rail */}
        <div className="sticky top-[63px] z-20 mt-3 border-y-2 border-cocoa bg-oat px-4 py-2.5">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() =>
                setDietFilter((d) => (d === "veg" ? "all" : "veg"))
              }
              className={[
                "min-h-[44px] shrink-0 rounded-[2px] border-2 px-3 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors",
                dietFilter === "veg"
                  ? "border-cocoa bg-green text-oat"
                  : "border-cocoa bg-oat-light text-cocoa hover:bg-oat-deep",
              ].join(" ")}
            >
              ● Veg Only
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategoryId("all")}
              className={[
                "min-h-[44px] shrink-0 rounded-[2px] border-2 px-3 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors",
                selectedCategoryId === "all"
                  ? "border-cocoa bg-orange text-oat-light"
                  : "border-cocoa bg-oat-light text-cocoa hover:bg-oat-deep",
              ].join(" ")}
            >
              All ({(data?.menuItems ?? []).filter((m) => visibleCategoryIds.has(m.categoryId)).length})
            </button>
            {visibleCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={[
                  "min-h-[44px] shrink-0 rounded-[2px] border-2 px-3 text-xs font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors",
                  selectedCategoryId === cat.id
                    ? "border-cocoa bg-orange text-oat-light"
                    : "border-cocoa bg-oat-light text-cocoa hover:bg-oat-deep",
                ].join(" ")}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu List */}
        <section className="px-4 py-5">
          {!table && (
            <div className="mb-4 rounded-[4px] border-2 border-cocoa bg-orange/15 p-3 text-xs font-bold text-cocoa">
              Note: Table code &ldquo;{normalizedTable}&rdquo; is not in the seeded list. Use T01–T06 on{" "}
              <Link href="/demo" className="underline">
                /demo
              </Link>{" "}
              to place an order.
            </div>
          )}

          {filteredItems.length === 0 ? (
            <div className="rounded-[4px] border-[3px] border-cocoa bg-oat-light p-8 text-center shadow-brutal-sm">
              <p className="font-display text-2xl text-cocoa">No Dishes Match</p>
              <p className="mt-1 text-sm text-cocoa/70">
                Try switching categories or turning off the Veg filter.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setSelectedCategoryId("all");
                  setDietFilter("all");
                }}
              >
                Show Full Menu
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredItems.map((item) => {
                const qtyInCart = cart
                  .filter((e) => e.menuItemId === item.id)
                  .reduce((sum, e) => sum + e.quantity, 0);

                return (
                  <article
                    key={item.id}
                    className={[
                      "flex flex-col overflow-hidden rounded-[4px] border-[3px] border-cocoa bg-oat-light shadow-brutal-sm transition-opacity",
                      !item.available ? "opacity-65" : "",
                    ].join(" ")}
                  >
                    <button
                      type="button"
                      disabled={!item.available}
                      onClick={() => openItemSheet(item)}
                      className="relative h-44 w-full overflow-hidden border-b-2 border-cocoa bg-oat-deep text-left cursor-pointer disabled:cursor-not-allowed"
                    >
                      <FoodImage
                        src={item.image}
                        alt={item.name}
                        categoryName={categoryNameById.get(item.categoryId)}
                        className="h-full w-full"
                      />
                      <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                        <DietaryMark type={item.dietary} />
                        {item.popular && item.available && (
                          <span className="inline-flex items-center gap-1 rounded-[2px] border-2 border-cocoa bg-orange px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-oat-light">
                            <Sparkles className="h-3 w-3" /> Popular
                          </span>
                        )}
                      </div>
                      {!item.available && (
                        <div className="absolute inset-0 flex items-center justify-center bg-cocoa/65">
                          <span className="rounded-[2px] border-2 border-oat bg-cocoa-dark px-3 py-1.5 font-display text-xl tracking-wide text-oat">
                            Sold Out
                          </span>
                        </div>
                      )}
                    </button>

                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-2xl leading-tight text-cocoa">
                            {item.name}
                          </h3>
                          <span className="shrink-0 font-display text-xl tabular-nums text-green">
                            {formatINR(item.pricePaise)}
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-cocoa/80">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-cocoa/60">
                          {item.modifiers.length > 0
                            ? `${item.modifiers.length} add-on${
                                item.modifiers.length > 1 ? "s" : ""
                              }`
                            : categoryNameById.get(item.categoryId)}
                        </span>

                        <Button
                          variant={qtyInCart > 0 ? "secondary" : "primary"}
                          size="sm"
                          disabled={!item.available}
                          onClick={() => handleQuickAdd(item)}
                        >
                          {item.available ? (
                            qtyInCart > 0 ? (
                              <>Add ({qtyInCart})</>
                            ) : (
                              <>
                                <Plus className="h-4 w-4" /> Add
                              </>
                            )
                          ) : (
                            "Unavailable"
                          )}
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Sticky Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-cocoa bg-oat p-3 sm:p-4">
          <div className="mx-auto max-w-3xl">
            <button
              type="button"
              onClick={() => {
                setSubmitError(null);
                setCartOpen(true);
              }}
              className={[
                "flex min-h-[54px] w-full items-center justify-between rounded-[4px] border-[3px] border-cocoa bg-orange px-4 py-2.5 text-oat-light shadow-brutal cursor-pointer brutal-press",
                cartBadgePop ? "animate-pop-in" : "",
              ].join(" ")}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 min-w-[32px] items-center justify-center rounded-[2px] border-2 border-cocoa bg-oat-light px-1.5 font-display text-lg text-cocoa tabular-nums">
                  {cartCount}
                </span>
                <span className="text-sm font-bold uppercase tracking-wider">
                  View Cart
                </span>
              </div>
              <span className="font-display text-2xl tabular-nums">
                {formatINR(cartSubtotalPaise)}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Item Detail Sheet */}
      <Modal
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        title={activeItem?.name ?? ""}
        subtitle={
          activeItem ? categoryNameById.get(activeItem.categoryId) : undefined
        }
        variant="sheet"
        footer={
          activeItem && (
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-[3px] border-2 border-cocoa bg-oat-light">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                  className="flex h-11 w-11 items-center justify-center text-cocoa cursor-pointer hover:bg-oat-deep"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[32px] text-center font-bold tabular-nums">
                  {itemQty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setItemQty((q) => Math.min(20, q + 1))}
                  className="flex h-11 w-11 items-center justify-center text-cocoa cursor-pointer hover:bg-oat-deep"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <Button variant="primary" fullWidth onClick={handleAddFromSheet}>
                Add · {formatINR(activeItemTotalPaise)}
              </Button>
            </div>
          )
        }
      >
        {activeItem && (
          <div className="space-y-4">
            <div className="relative h-48 overflow-hidden rounded-[4px] border-2 border-cocoa bg-oat-deep">
              <FoodImage
                src={activeItem.image}
                alt={activeItem.name}
                categoryName={categoryNameById.get(activeItem.categoryId)}
                className="h-full w-full"
              />
              <div className="absolute left-3 top-3">
                <DietaryMark type={activeItem.dietary} />
              </div>
            </div>

            <div className="flex items-start justify-between gap-3">
              <p className="text-sm leading-relaxed text-cocoa/85">
                {activeItem.description}
              </p>
              <span className="shrink-0 font-display text-2xl tabular-nums text-green">
                {formatINR(activeItem.pricePaise)}
              </span>
            </div>

            {activeItem.modifiers.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-cocoa">
                  Add-ons & Customizations
                </p>
                <div className="space-y-2">
                  {activeItem.modifiers.map((mod) => {
                    const checked = selectedModIds.includes(mod.id);
                    return (
                      <label
                        key={mod.id}
                        className={[
                          "flex min-h-[46px] cursor-pointer items-center justify-between rounded-[3px] border-2 px-3 py-2 transition-colors",
                          checked
                            ? "border-cocoa bg-oat-deep"
                            : "border-cocoa/40 bg-oat-light hover:border-cocoa",
                        ].join(" ")}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleModifier(mod.id)}
                            className="h-4 w-4 accent-orange"
                          />
                          <span className="text-sm font-semibold text-cocoa">
                            {mod.name}
                          </span>
                        </div>
                        <span className="text-xs font-bold tabular-nums text-green">
                          {mod.pricePaise > 0
                            ? `+${formatINR(mod.pricePaise)}`
                            : "Free"}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="item-note"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-cocoa"
              >
                Item Note (optional)
              </label>
              <input
                id="item-note"
                type="text"
                maxLength={160}
                placeholder="e.g. Less spicy, no onions"
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                className="min-h-[46px] w-full rounded-[3px] border-2 border-cocoa bg-oat-light px-3 text-sm text-cocoa"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Cart Drawer / Sheet */}
      <Modal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title="Your Order"
        subtitle={`${table?.label ?? normalizedTable} · Demo Order (No Payment)`}
        variant="sheet"
        footer={
          cart.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-cocoa/75">
                  Total (No payment required in pilot)
                </span>
                <span className="font-display text-3xl tabular-nums text-cocoa">
                  {formatINR(cartSubtotalPaise)}
                </span>
              </div>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={submitting || !table || hasUnavailableInCart}
                onClick={handlePlaceOrder}
              >
                <ShoppingBag className="h-5 w-5" />
                {hasUnavailableInCart
                  ? "Remove Sold Out Items"
                  : submitting
                  ? "Placing Order..."
                  : "Place Order Now"}
              </Button>
            </div>
          )
        }
      >
        {cart.length === 0 ? (
          <div className="py-8 text-center">
            <p className="font-display text-2xl text-cocoa">Cart Is Empty</p>
            <p className="mt-1 text-sm text-cocoa/70">
              Add a dish or drink from the menu to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {submitError && (
              <div className="rounded-[3px] border-2 border-cocoa bg-cocoa-dark p-3 text-xs font-bold text-orange">
                {submitError}
              </div>
            )}

            <ul className="space-y-3">
              {cart.map((entry) => {
                const modTotal = entry.modifiers.reduce(
                  (s, m) => s + m.pricePaise,
                  0
                );
                const lineTotal = (entry.unitPricePaise + modTotal) * entry.quantity;
                return (
                  <li
                    key={entry.key}
                    className={[
                      "rounded-[3px] border-2 p-3",
                      unavailableCartIds.has(entry.menuItemId)
                        ? "border-orange bg-cocoa-dark/10"
                        : "border-cocoa bg-oat-light",
                    ].join(" ")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-cocoa">
                          {entry.name}
                          {unavailableCartIds.has(entry.menuItemId) && (
                            <span className="ml-2 inline-block rounded-[2px] border border-cocoa bg-orange px-1.5 py-0.5 text-[10px] font-bold uppercase text-oat-light">
                              Sold Out
                            </span>
                          )}
                        </p>
                        {entry.modifiers.length > 0 && (
                          <p className="mt-0.5 text-xs text-cocoa/70">
                            + {entry.modifiers.map((m) => m.name).join(", ")}
                          </p>
                        )}
                        {entry.notes && (
                          <p className="mt-0.5 text-xs italic text-orange">
                            Note: {entry.notes}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-bold tabular-nums text-green">
                        {formatINR(lineTotal)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center rounded-[3px] border-2 border-cocoa bg-oat">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateCartQty(entry.key, -1)}
                          className="flex h-11 w-11 items-center justify-center text-cocoa cursor-pointer hover:bg-oat-deep"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[28px] text-center text-sm font-bold tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateCartQty(entry.key, 1)}
                          className="flex h-11 w-11 items-center justify-center text-cocoa cursor-pointer hover:bg-oat-deep"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateCartQty(entry.key, -entry.quantity)}
                        aria-label={`Remove ${entry.name}`}
                        className="flex h-11 items-center gap-1 rounded-[2px] px-2.5 text-xs font-bold uppercase text-orange cursor-pointer hover:bg-oat-deep"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="space-y-3 border-t-2 border-cocoa/15 pt-3">
              <div>
                <label
                  htmlFor="customer-name"
                  className="mb-1 block text-xs font-bold uppercase tracking-wider text-cocoa"
                >
                  Your Name (optional)
                </label>
                <input
                  id="customer-name"
                  type="text"
                  maxLength={60}
                  placeholder="e.g. Priya"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="min-h-[46px] w-full rounded-[3px] border-2 border-cocoa bg-oat-light px-3 text-sm text-cocoa"
                />
              </div>
              <div>
                <label
                  htmlFor="order-instructions"
                  className="mb-1 block text-xs font-bold uppercase tracking-wider text-cocoa"
                >
                  Special Instructions (optional)
                </label>
                <textarea
                  id="order-instructions"
                  rows={2}
                  maxLength={300}
                  placeholder="e.g. Serve drinks together, allergies..."
                  value={orderInstructions}
                  onChange={(e) => setOrderInstructions(e.target.value)}
                  className="w-full rounded-[3px] border-2 border-cocoa bg-oat-light p-3 text-sm text-cocoa"
                />
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Order Tracking Sheet */}
      <Modal
        open={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        title="Track Order"
        subtitle={`${table?.label ?? normalizedTable} · Live Kitchen Sync`}
        variant="sheet"
        footer={
          <Button
            variant="secondary"
            fullWidth
            onClick={() => setTrackerOpen(false)}
          >
            Back to Menu
          </Button>
        }
      >
        {myOrders.length > 1 && (
          <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
            {myOrders.map((ord) => {
              const selected = activeTrackedOrder?.id === ord.id;
              return (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => setFocusedOrderId(ord.id)}
                  className={[
                    "min-h-[40px] shrink-0 rounded-[2px] border-2 px-3 text-xs font-bold uppercase cursor-pointer",
                    selected
                      ? "border-cocoa bg-orange text-oat-light"
                      : "border-cocoa bg-oat-light text-cocoa",
                  ].join(" ")}
                >
                  {ord.orderNumber}
                </button>
              );
            })}
          </div>
        )}

        {activeTrackedOrder ? (
          <OrderTracker order={activeTrackedOrder} />
        ) : (
          <div className="py-8 text-center">
            <p className="font-display text-2xl text-cocoa">No Active Orders</p>
            <p className="mt-1 text-sm text-cocoa/70">
              Place an order from the menu to track preparation live.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
