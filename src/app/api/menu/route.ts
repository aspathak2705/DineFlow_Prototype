import { NextRequest, NextResponse } from "next/server";
import { mutateStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type: "item" | "category";
      id: string;
      available?: boolean;
      pricePaise?: number;
      visible?: boolean;
    };

    if (!body.id || (body.type !== "item" && body.type !== "category")) {
      return NextResponse.json({ error: "Invalid menu update payload." }, { status: 400 });
    }

    const { result } = await mutateStore((store) => {
      if (body.type === "item") {
        const item = store.menuItems.find((m) => m.id === body.id);
        if (!item) {
          return { ok: false as const, status: 404, error: "Menu item not found." };
        }
        if (typeof body.available === "boolean") {
          item.available = body.available;
        }
        if (typeof body.pricePaise === "number") {
          if (!Number.isInteger(body.pricePaise) || body.pricePaise < 0 || body.pricePaise > 10_000_000) {
            return { ok: false as const, status: 400, error: "Invalid price value." };
          }
          item.pricePaise = body.pricePaise;
        }
        return { ok: true as const, item };
      } else {
        const cat = store.categories.find((c) => c.id === body.id);
        if (!cat) {
          return { ok: false as const, status: 404, error: "Category not found." };
        }
        if (typeof body.visible === "boolean") {
          cat.visible = body.visible;
        }
        return { ok: true as const, category: cat };
      }
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("PATCH /api/menu failed:", err);
    return NextResponse.json({ error: "Failed to update menu." }, { status: 500 });
  }
}
