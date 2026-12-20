import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { formatOrderNumber } from "@/lib/format";
import { mutateStore, readStore } from "@/lib/store";
import type { Order, OrderItem, OrderItemModifier } from "@/lib/types";

export const dynamic = "force-dynamic";

interface IncomingOrderItem {
  menuItemId: string;
  quantity: number;
  modifierIds?: string[];
  notes?: string;
}

interface CreateOrderBody {
  restaurantSlug: string;
  tableCode: string;
  customerName?: string;
  specialInstructions?: string;
  clientRequestId: string;
  items: IncomingOrderItem[];
}

export async function GET(req: NextRequest) {
  try {
    const store = await readStore();
    const id = req.nextUrl.searchParams.get("id");
    const tableCode = req.nextUrl.searchParams.get("tableCode");

    let orders = store.orders;
    if (id) {
      orders = orders.filter((o) => o.id === id);
    }
    if (tableCode) {
      const normalized = tableCode.toUpperCase();
      orders = orders.filter((o) => o.tableCode.toUpperCase() === normalized);
    }

    return NextResponse.json(
      { orders, revision: store.revision },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/orders failed:", err);
    return NextResponse.json({ error: "Failed to load orders." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<CreateOrderBody>;

    if (!body.clientRequestId || typeof body.clientRequestId !== "string") {
      return NextResponse.json(
        { error: "Missing clientRequestId." },
        { status: 400 }
      );
    }
    if (!body.tableCode || typeof body.tableCode !== "string") {
      return NextResponse.json(
        { error: "Missing tableCode." },
        { status: 400 }
      );
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Cart is empty. Add at least one item." },
        { status: 400 }
      );
    }

    const { result } = await mutateStore((store) => {
      // Idempotency check to prevent duplicate submissions
      const existing = store.orders.find(
        (o) => o.clientRequestId === body.clientRequestId
      );
      if (existing) {
        return { ok: true as const, order: existing, deduplicated: true };
      }

      if (
        body.restaurantSlug &&
        body.restaurantSlug !== store.restaurant.slug
      ) {
        return {
          ok: false as const,
          status: 404,
          error: `Restaurant "${body.restaurantSlug}" not found.`,
        };
      }

      const normalizedCode = body.tableCode!.trim().toUpperCase();
      const table = store.tables.find(
        (t) => t.code.toUpperCase() === normalizedCode
      );
      if (!table) {
        return {
          ok: false as const,
          status: 404,
          error: `Table ${normalizedCode} not found.`,
        };
      }

      const orderItems: OrderItem[] = [];
      let subtotalPaise = 0;

      for (const line of body.items!) {
        const qty = Number(line.quantity);
        if (!line.menuItemId || !Number.isInteger(qty) || qty < 1 || qty > 50) {
          return {
            ok: false as const,
            status: 400,
            error: "Invalid item or quantity.",
          };
        }

        const menuItem = store.menuItems.find((m) => m.id === line.menuItemId);
        if (!menuItem) {
          return {
            ok: false as const,
            status: 404,
            error: "One of the items in your cart no longer exists.",
          };
        }
        if (!menuItem.available) {
          return {
            ok: false as const,
            status: 409,
            error: `${menuItem.name} is currently unavailable. Please remove it from your cart.`,
          };
        }

        const selectedMods: OrderItemModifier[] = [];
        let modSum = 0;
        if (Array.isArray(line.modifierIds)) {
          const uniqueModIds = [...new Set(line.modifierIds)];
          for (const modId of uniqueModIds) {
            const mod = menuItem.modifiers.find((m) => m.id === modId);
            if (mod) {
              selectedMods.push({
                id: mod.id,
                name: mod.name,
                pricePaise: mod.pricePaise,
              });
              modSum += mod.pricePaise;
            }
          }
        }

        const lineTotalPaise = (menuItem.pricePaise + modSum) * qty;
        subtotalPaise += lineTotalPaise;

        orderItems.push({
          id: `oi-${randomUUID().slice(0, 8)}`,
          menuItemId: menuItem.id,
          name: menuItem.name,
          unitPricePaise: menuItem.pricePaise,
          quantity: qty,
          modifiers: selectedMods,
          lineTotalPaise,
          notes: line.notes?.trim().slice(0, 200) || undefined,
        });
      }

      const nowIso = new Date().toISOString();
      const orderNumber = formatOrderNumber(store.nextOrderSeq);
      store.nextOrderSeq += 1;

      const order: Order = {
        id: `ord-${randomUUID().slice(0, 8)}`,
        orderNumber,
        restaurantSlug: store.restaurant.slug,
        tableCode: table.code,
        tableLabel: table.label,
        customerName: body.customerName?.trim().slice(0, 60) || undefined,
        items: orderItems,
        subtotalPaise,
        totalPaise: subtotalPaise,
        status: "received",
        paymentStatus: "demo_unpaid",
        specialInstructions:
          body.specialInstructions?.trim().slice(0, 300) || undefined,
        clientRequestId: body.clientRequestId!,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      store.orders.unshift(order);
      return { ok: true as const, order, deduplicated: false };
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      { order: result.order, deduplicated: result.deduplicated },
      { status: result.deduplicated ? 200 : 201 }
    );
  } catch (err) {
    console.error("POST /api/orders failed:", err);
    return NextResponse.json(
      { error: "Failed to place order." },
      { status: 500 }
    );
  }
}
