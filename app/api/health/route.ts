import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/store";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const health = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    services: {
      database: isDbConfigured ? "connected" : "disconnected",
      app: "running",
    },
  };

  logger.info(health, "Health check");

  return NextResponse.json(health, {
    status: isDbConfigured ? 200 : 503,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
