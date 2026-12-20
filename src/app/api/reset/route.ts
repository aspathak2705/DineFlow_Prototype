import { NextResponse } from "next/server";
import { resetDemoStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const store = await resetDemoStore();
    return NextResponse.json(store);
  } catch (err) {
    console.error("POST /api/reset failed:", err);
    return NextResponse.json({ error: "Failed to reset demo data." }, { status: 500 });
  }
}
