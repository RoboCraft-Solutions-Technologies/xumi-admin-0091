import { NextRequest, NextResponse } from "next/server";
import { decidePreorder, PreorderDecisionError } from "@/lib/store";
import { requireAdmin, getCurrentUser } from "@/lib/auth";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch (e) {
    logger.warn("Unauthorized access attempt to preorder decision API");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON" },
      { status: 400 }
    );
  }

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object" },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const action = payload.action;
  if (action !== "approve" && action !== "decline") {
    return NextResponse.json(
      { error: "action must be 'approve' or 'decline'" },
      { status: 400 }
    );
  }
  if (payload.note !== undefined && typeof payload.note !== "string") {
    return NextResponse.json(
      { error: "note must be a string" },
      { status: 400 }
    );
  }

  try {
    const { id } = await params;
    const user = await getCurrentUser();
    const decidedBy = user?.name || process.env.ADMIN_NAME || "admin";
    
    const updated = await decidePreorder(
      id,
      action,
      payload.note as string | undefined,
      decidedBy
    );

    logger.info(
      { id, action, decidedBy, updatedStatus: updated.status },
      "Preorder decision recorded"
    );
    
    return NextResponse.json({ item: updated, source: "neon" });
  } catch (e) {
    if (e instanceof PreorderDecisionError) {
      logger.warn({ error: e.message, statusCode: e.statusCode }, "Preorder decision error");
      return NextResponse.json({ error: e.message }, { status: e.statusCode });
    }
    const message = e instanceof Error ? e.message : "Failed to update pre-order";
    logger.error({ error: message }, "Failed to update pre-order");
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
