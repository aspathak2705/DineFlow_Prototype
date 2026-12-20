import { NextRequest, NextResponse } from "next/server";
import { mutateStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      tagline?: string;
      description?: string;
      phone?: string;
      address?: string;
      hours?: string;
    };

    const { result } = await mutateStore((store) => {
      if (typeof body.name === "string" && body.name.trim()) {
        store.restaurant.name = body.name.trim().slice(0, 80);
      }
      if (typeof body.tagline === "string") {
        store.restaurant.tagline = body.tagline.trim().slice(0, 120);
      }
      if (typeof body.description === "string") {
        store.restaurant.description = body.description.trim().slice(0, 320);
      }
      if (typeof body.phone === "string") {
        store.restaurant.phone = body.phone.trim().slice(0, 40);
      }
      if (typeof body.address === "string") {
        store.restaurant.address = body.address.trim().slice(0, 180);
      }
      if (typeof body.hours === "string") {
        store.restaurant.hours = body.hours.trim().slice(0, 100);
      }
      return store.restaurant;
    });

    return NextResponse.json({ restaurant: result });
  } catch (err) {
    console.error("PATCH /api/restaurant failed:", err);
    return NextResponse.json(
      { error: "Failed to update restaurant settings." },
      { status: 500 }
    );
  }
}
