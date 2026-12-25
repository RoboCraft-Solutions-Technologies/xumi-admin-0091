import { NextRequest, NextResponse } from "next/server";
import { decidePreorder, isDbConfigured } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action !== "approve" && action !== "decline") {
      return NextResponse.json(
        { error: "action must be 'approve' or 'decline'" },
        { status: 400 }
      );
    }

    const updated = await decidePreorder(
      params.id,
      action,
      typeof body?.note === "string" ? body.note : undefined,
      typeof body?.decidedBy === "string" ? body.decidedBy : undefined
    );

    return NextResponse.json({ item: updated, source: isDbConfigured ? "neon" : "demo" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to update pre-order";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
