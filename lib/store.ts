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

  const rows = await sql`
    select * from public.preorders
    order by created_at desc
    limit 200
  `;
  let items = (rows as Record<string, unknown>[]).map(mapRow);
  if (filter.status && filter.status !== "all") {
    items = items.filter((i) => i.status === filter.status);
  }
  return items;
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
    returning *
  `;
  if (!rows.length) throw new Error("Preorder not found");
  return mapRow(rows[0] as Record<string, unknown>);
}
