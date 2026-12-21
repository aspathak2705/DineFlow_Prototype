"use client";

import { createSeedStore } from "./seed";
import { formatOrderNumber } from "./format";
import type {
  ActorRole,
  MenuItem,
  Order,
  OrderItem,
  OrderItemModifier,
  OrderStatus,
  Restaurant,
  TableFlowStore,
} from "./types";

export const IS_STATIC_DEMO =
  process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

const LOCAL_STORE_KEY = "tableflow_static_store_v1";
const CHANNEL_NAME = "tableflow_static_sync_v1";

function readLocalStore(): TableFlowStore {
  if (typeof window === "undefined") return createSeedStore();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) {
      const seed = createSeedStore();
      window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as TableFlowStore;
    if (!parsed || typeof parsed.version !== "number" || !Array.isArray(parsed.orders)) {
      throw new Error("Invalid local store");
    }
    return parsed;
  } catch {
    const seed = createSeedStore();
    try {
      window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(seed));
    } catch {
      // ignore quota errors
    }
    return seed;
  }
}

function broadcastLocalUpdate() {
  if (typeof window === "undefined") return;
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: "updated", ts: Date.now() });
      ch.close();
    }
  } catch {
    // ignore
  }
}

function writeLocalStore(store: TableFlowStore) {
  store.revision += 1;
  window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(store));
  broadcastLocalUpdate();
}

export function subscribeStaticUpdates(onUpdate: () => void): () => void {
  if (typeof window === "undefined" || !IS_STATIC_DEMO) {
    return () => {};
  }

  let ch: BroadcastChannel | null = null;
  if ("BroadcastChannel" in window) {
    try {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = () => onUpdate();
    } catch {
      ch = null;
    }
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === LOCAL_STORE_KEY) onUpdate();
  };
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener("storage", onStorage);
    ch?.close();
  };
}

export async function fetchStoreSnapshot(): Promise<TableFlowStore> {
  if (IS_STATIC_DEMO) {
    return readLocalStore();
  }
  const res = await fetch("/api/state", { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as TableFlowStore;
}

export interface CreateOrderInput {
  restaurantSlug: string;
  tableCode: string;
  customerName?: string;
  specialInstructions?: string;
  clientRequestId: string;
  items: {
    menuItemId: string;
    quantity: number;
    modifierIds?: string[];
    notes?: string;
  }[];
}

export async function submitOrder(
  input: CreateOrderInput
): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = (await res.json()) as { order?: Order; error?: string };
    if (!res.ok || !json.order) {
      return {
        ok: false,
        error: json.error || "Could not place order. Please try again.",
      };
    }
    return { ok: true, order: json.order };
  }

  // Static browser-local mode
  const store = readLocalStore();
  const existing = store.orders.find(
    (o) => o.clientRequestId === input.clientRequestId
  );
  if (existing) return { ok: true, order: existing };

  if (input.restaurantSlug && input.restaurantSlug !== store.restaurant.slug) {
    return { ok: false, error: `Restaurant "${input.restaurantSlug}" not found.` };
  }

  const normalizedCode = input.tableCode.trim().toUpperCase();
  const table = store.tables.find(
    (t) => t.code.toUpperCase() === normalizedCode
  );
  if (!table) {
    return { ok: false, error: `Table ${normalizedCode} not found.` };
  }
  if (!input.items.length) {
    return { ok: false, error: "Cart is empty. Add at least one item." };
  }

  const orderItems: OrderItem[] = [];
  let subtotalPaise = 0;

  for (const line of input.items) {
    const menuItem = store.menuItems.find((m) => m.id === line.menuItemId);
    if (!menuItem) {
      return { ok: false, error: "One of the items no longer exists." };
    }
    if (!menuItem.available) {
      return {
        ok: false,
        error: `${menuItem.name} is currently unavailable. Please remove it from your cart.`,
      };
    }
    const uniqueMods = [...new Set(line.modifierIds ?? [])];
    const selectedMods: OrderItemModifier[] = [];
    let modSum = 0;
    for (const modId of uniqueMods) {
      const mod = menuItem.modifiers.find((m) => m.id === modId);
      if (mod) {
        selectedMods.push({ id: mod.id, name: mod.name, pricePaise: mod.pricePaise });
        modSum += mod.pricePaise;
      }
    }
    const lineTotalPaise = (menuItem.pricePaise + modSum) * line.quantity;
    subtotalPaise += lineTotalPaise;
    orderItems.push({
      id: `oi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      menuItemId: menuItem.id,
      name: menuItem.name,
      unitPricePaise: menuItem.pricePaise,
      quantity: line.quantity,
      modifiers: selectedMods,
      lineTotalPaise,
      notes: line.notes?.trim().slice(0, 200) || undefined,
    });
  }

  const nowIso = new Date().toISOString();
  const order: Order = {
    id: `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    orderNumber: formatOrderNumber(store.nextOrderSeq),
    restaurantSlug: store.restaurant.slug,
    tableCode: table.code,
    tableLabel: table.label,
    customerName: input.customerName?.trim().slice(0, 60) || undefined,
    items: orderItems,
    subtotalPaise,
    totalPaise: subtotalPaise,
    status: "received",
    paymentStatus: "demo_unpaid",
    specialInstructions: input.specialInstructions?.trim().slice(0, 300) || undefined,
    clientRequestId: input.clientRequestId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.nextOrderSeq += 1;
  store.orders.unshift(order);
  writeLocalStore(store);
  return { ok: true, order };
}

const KITCHEN_ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  received: ["accepted", "preparing"],
  accepted: ["preparing"],
  preparing: ["ready"],
  ready: [],
  served: [],
  rejected: [],
};

const MANAGER_ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  received: ["accepted", "preparing", "rejected"],
  accepted: ["preparing", "ready", "rejected"],
  preparing: ["ready", "served", "rejected"],
  ready: ["served"],
  served: [],
  rejected: [],
};

export async function patchOrderStatus(
  orderId: string,
  status: OrderStatus,
  role: ActorRole,
  rejectionReason?: string
): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, role, rejectionReason }),
    });
    const json = (await res.json()) as { order?: Order; error?: string };
    if (!res.ok || !json.order) {
      return { ok: false, error: json.error || "Status update failed." };
    }
    return { ok: true, order: json.order };
  }

  const store = readLocalStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status === status) return { ok: true, order };

  const allowed =
    role === "kitchen"
      ? KITCHEN_ALLOWED[order.status] ?? []
      : MANAGER_ALLOWED[order.status] ?? [];
  if (!allowed.includes(status)) {
    return {
      ok: false,
      error: `Role "${role}" cannot change order from ${order.status} to ${status}.`,
    };
  }
  if (status === "rejected" && !rejectionReason?.trim()) {
    return { ok: false, error: "Rejection reason is required." };
  }

  const nowIso = new Date().toISOString();
  order.status = status;
  order.updatedAt = nowIso;
  if (status === "rejected") {
    order.rejectionReason = rejectionReason!.trim().slice(0, 240);
    order.rejectedAt = nowIso;
  }
  if (status === "accepted") order.acceptedAt = nowIso;
  if (status === "preparing") {
    if (!order.acceptedAt) order.acceptedAt = nowIso;
    order.preparingAt = nowIso;
  }
  if (status === "ready") order.readyAt = nowIso;
  if (status === "served") order.servedAt = nowIso;

  writeLocalStore(store);
  return { ok: true, order };
}

export async function patchRestaurantProfile(
  patch: Partial<Pick<Restaurant, "name" | "description" | "phone" | "address" | "hours">>
): Promise<boolean> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch("/api/restaurant", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    return res.ok;
  }

  const store = readLocalStore();
  if (patch.name?.trim()) store.restaurant.name = patch.name.trim().slice(0, 80);
  if (typeof patch.description === "string") {
    store.restaurant.description = patch.description.trim().slice(0, 320);
  }
  if (typeof patch.phone === "string") {
    store.restaurant.phone = patch.phone.trim().slice(0, 40);
  }
  if (typeof patch.address === "string") {
    store.restaurant.address = patch.address.trim().slice(0, 180);
  }
  if (typeof patch.hours === "string") {
    store.restaurant.hours = patch.hours.trim().slice(0, 100);
  }
  writeLocalStore(store);
  return true;
}

export async function patchMenuEntity(payload: {
  type: "item" | "category";
  id: string;
  available?: boolean;
  pricePaise?: number;
  visible?: boolean;
}): Promise<boolean> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch("/api/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  }

  const store = readLocalStore();
  if (payload.type === "item") {
    const item: MenuItem | undefined = store.menuItems.find(
      (m) => m.id === payload.id
    );
    if (!item) return false;
    if (typeof payload.available === "boolean") item.available = payload.available;
    if (typeof payload.pricePaise === "number") item.pricePaise = payload.pricePaise;
  } else {
    const cat = store.categories.find((c) => c.id === payload.id);
    if (!cat) return false;
    if (typeof payload.visible === "boolean") cat.visible = payload.visible;
  }
  writeLocalStore(store);
  return true;
}

export async function resetDemoState(): Promise<boolean> {
  if (!IS_STATIC_DEMO) {
    const res = await fetch("/api/reset", { method: "POST" });
    return res.ok;
  }

  const fresh = createSeedStore();
  window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(fresh));
  broadcastLocalUpdate();
  return true;
}
