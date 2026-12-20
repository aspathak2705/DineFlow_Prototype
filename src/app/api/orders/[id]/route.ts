import { NextRequest, NextResponse } from "next/server";
import { mutateStore } from "@/lib/store";
import type { ActorRole, OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES: OrderStatus[] = [
  "received",
  "accepted",
  "preparing",
  "ready",
  "served",
  "rejected",
];

const KITCHEN_ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  received: ["accepted", "preparing"],
  accepted: ["preparing"],
  preparing: ["ready"],
  ready: [],
  served: [],
  rejected: [],
};

const MANAGER_ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  received: ["accepted", "preparing", "rejected"],
  accepted: ["preparing", "ready", "rejected"],
  preparing: ["ready", "served", "rejected"],
  ready: ["served"],
  served: [],
  rejected: [],
};

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      status?: OrderStatus;
      role?: ActorRole;
      rejectionReason?: string;
    };

    if (!body.status || !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: "Invalid order status." },
        { status: 400 }
      );
    }

    const role: ActorRole = body.role === "kitchen" ? "kitchen" : "manager";

    const { result } = await mutateStore((store) => {
      const order = store.orders.find((o) => o.id === id);
      if (!order) {
        return { ok: false as const, status: 404, error: "Order not found." };
      }

      if (order.status === body.status) {
        return { ok: true as const, order };
      }

      const table =
        role === "kitchen"
          ? KITCHEN_ALLOWED_TRANSITIONS
          : MANAGER_ALLOWED_TRANSITIONS;
      const allowed = table[order.status] ?? [];
      if (!allowed.includes(body.status!)) {
        return {
          ok: false as const,
          status: 409,
          error: `Role "${role}" cannot change order from ${order.status} to ${body.status}.`,
        };
      }

      if (body.status === "rejected") {
        const reason = body.rejectionReason?.trim();
        if (!reason) {
          return {
            ok: false as const,
            status: 400,
            error: "Rejection reason is required.",
          };
        }
        order.rejectionReason = reason.slice(0, 240);
      }

      const nowIso = new Date().toISOString();
      order.status = body.status!;
      order.updatedAt = nowIso;

      if (body.status === "accepted") order.acceptedAt = nowIso;
      if (body.status === "preparing") {
        if (!order.acceptedAt) order.acceptedAt = nowIso;
        order.preparingAt = nowIso;
      }
      if (body.status === "ready") order.readyAt = nowIso;
      if (body.status === "served") order.servedAt = nowIso;
      if (body.status === "rejected") order.rejectedAt = nowIso;

      return { ok: true as const, order };
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ order: result.order });
  } catch (err) {
    console.error("PATCH /api/orders/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to update order status." },
      { status: 500 }
    );
  }
}
