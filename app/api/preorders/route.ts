import { NextRequest, NextResponse } from "next/server";
import { isDbConfigured, listPreorders } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const status = req.nextUrl.searchParams.get("status") || "all";
  try {
    const items = await listPreorders({ status: status as never });
    return NextResponse.json({
      items,
      source: isDbConfigured ? "neon" : "demo",
      serverTime: new Date().toISOString(),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load pre-orders";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
