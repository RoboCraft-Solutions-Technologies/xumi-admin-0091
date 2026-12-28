import type { Action, PaymentStatus, Preorder, PreorderStatus } from "./types";

/**
 * Data access layer.
 *
 * Reads/writes `public.preorders` in Neon Postgres via the serverless driver
 * (serverless-friendly for Vercel — no pooled connections needed).
 *
 * Requires DATABASE_URL (see .env.example). Throws if it is not configured.
 */

const DATABASE_URL =
  process.env.DATABASE_URL || process.env.NEON_DATABASE_URL || "";

export const isDbConfigured = Boolean(DATABASE_URL);

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface ListFilter {
  status?: PreorderStatus | "all";
}

export class PreorderDecisionError extends Error {
  constructor(
    message: string,
    readonly statusCode: 404 | 409
  ) {
    super(message);
    this.name = "PreorderDecisionError";
  }
}

function mapRow(r: Record<string, unknown>): Preorder {
  return {
    id: String(r.id),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    customer_name: (r.customer_name as string) ?? "Guest",
    customer_email: (r.customer_email as string) ?? null,
    phone: (r.phone as string) ?? null,
    product_name: (r.product_name as string) ?? "",
    variant: (r.variant as string) ?? null,
    quantity: Number(r.quantity ?? 1),
    unit_price: Number(r.unit_price ?? 0),
    amount: Number(r.amount ?? 0),
    currency: (r.currency as string) ?? "USD",
    payment_id: (r.payment_id as string) ?? null,
    payment_status: ((r.payment_status as PaymentStatus) ?? "paid"),
    status: ((r.status as PreorderStatus) ?? "pending"),
    admin_note: (r.admin_note as string) ?? null,
    decided_at: r.decided_at ? String(r.decided_at) : null,
    decided_by: (r.decided_by as string) ?? null,
  };
}

function db() {
  if (!DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string to .env.local (see .env.example)."
    );
  }
  return DATABASE_URL;
}

export async function listPreorders(filter: ListFilter = {}): Promise<Preorder[]> {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(db());
  const status =
    filter.status && filter.status !== "all" ? filter.status : null;

  const rows = await sql`
    select * from public.preorders
    where payment_status = 'paid'
      and (${status}::text is null or status = ${status})
    order by created_at desc
    limit 200
  `;
  return (rows as Record<string, unknown>[]).map(mapRow);
}

export async function decidePreorder(
  id: string,
  action: Action,
  note?: string,
  decidedBy = process.env.ADMIN_NAME || "admin"
): Promise<Preorder> {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(db());
  const status: PreorderStatus = action === "approve" ? "approved" : "declined";

  const rows = await sql`
    update public.preorders
    set status = ${status},
        decided_at = now(),
        decided_by = ${decidedBy},
        admin_note = ${note ?? null}
    where id = ${id}
      and status = 'pending'
      and payment_status = 'paid'
    returning *
  `;
  if (!rows.length) {
    const existing = await sql`
      select status, payment_status
      from public.preorders
      where id = ${id}
      limit 1
    `;
    if (!existing.length) {
      throw new PreorderDecisionError("Preorder not found", 404);
    }
    if (existing[0].payment_status !== "paid") {
      throw new PreorderDecisionError(
        "Only paid pre-orders can be decided",
        409
      );
    }
    throw new PreorderDecisionError(
      "Pre-order has already been decided",
      409
    );
  }
  return mapRow(rows[0] as Record<string, unknown>);
}
