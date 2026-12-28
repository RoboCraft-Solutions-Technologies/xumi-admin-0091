import { NextRequest, NextResponse } from "next/server";
import { listPreorders } from "@/lib/store";
import { requireAdmin } from "@/lib/auth";
import type { PreorderStatus } from "@/lib/types";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const statuses = new Set(["pending", "approved", "declined", "all"]);

export async function GET(req: NextRequest) {
  // Rate limiting
  const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
  const rateLimitResult = await checkRateLimit(`preorders:${ip}`);
  
  if (!rateLimitResult.success) {
    logger.warn({ ip }, "Rate limit exceeded for preorders API");
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "X-RateLimit-Limit": String(rateLimitResult.limit), "X-RateLimit-Remaining": String(rateLimitResult.remaining), "X-RateLimit-Reset": String(rateLimitResult.reset) } }
    );
  }

  try {
    await requireAdmin();
  } catch (e) {
    logger.warn("Unauthorized access attempt to preorders API");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = req.nextUrl.searchParams.get("status") || "all";
  if (!statuses.has(status)) {
    return NextResponse.json(
      { error: "status must be pending, approved, declined, or all" },
      { status: 400 }
    );
  }

  try {
    const items = await listPreorders({
      status: status as PreorderStatus | "all",
    });
    logger.info({ count: items.length, status }, "Preorders fetched");
    return NextResponse.json({
      items,
      source: "neon",
      serverTime: new Date().toISOString(),
    }, { headers: { "X-RateLimit-Limit": String(rateLimitResult.limit), "X-RateLimit-Remaining": String(rateLimitResult.remaining), "X-RateLimit-Reset": String(rateLimitResult.reset) } });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load pre-orders";
    logger.error({ error: message }, "Failed to load pre-orders");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
