import type { Action, PaymentStatus, Preorder, PreorderStatus } from "./types";

/**
 * Data access layer.
 *
 * When a Neon connection string is present (DATABASE_URL / NEON_DATABASE_URL)
 * we read/write the `public.preorders` table directly using the Neon serverless
 * driver (great for Vercel serverless functions — no pooled connections needed).
 *
 * When it is NOT present we fall back to an in-memory demo store so the UI is
 * fully usable before the database is wired up.
 */

const DATABASE_URL =
  process.env.DATABASE_URL || process.env.NEON_DATABASE_URL || "";

export const isDbConfigured = Boolean(DATABASE_URL);

// ---------------------------------------------------------------------------
// Demo store (only used when no DB is configured)
// ---------------------------------------------------------------------------

function ago(min: number): string {
  return new Date(Date.now() - min * 60_000).toISOString();
}

type DemoRow = Preorder;

let demoData: DemoRow[] = [];
function seedDemo() {
  demoData = [
    {
      id: "demo-1007",
      created_at: ago(1),
      updated_at: ago(1),
      customer_name: "Aarav Sharma",
      customer_email: "aarav.sharma@example.com",
      phone: "+91 98250 11223",
      product_name: "Xumi Smart Floor Lamp",
      variant: "Matte Black",
      quantity: 1,
      unit_price: 2499,
      amount: 2499,
      currency: "INR",
      payment_id: "pay_demo_7f3a",
      payment_status: "paid",
      status: "pending",
      admin_note: null,
      decided_at: null,
      decided_by: null,
    },
    {
      id: "demo-1006",
      created_at: ago(4),
      updated_at: ago(4),
      customer_name: "Meera Nair",
      customer_email: "meera.nair@example.com",
      phone: "+91 98401 55667",
      product_name: "Xumi Air Purifier Mini",
      variant: "White",
      quantity: 2,
      unit_price: 3999,
      amount: 7998,
      currency: "INR",
      payment_id: "pay_demo_2b9c",
      payment_status: "paid",
      status: "pending",
      admin_note: null,
      decided_at: null,
      decided_by: null,
    },
    {
      id: "demo-1005",
      created_at: ago(11),
      updated_at: ago(11),
      customer_name: "Rohan Mehta",
      customer_email: "rohan.mehta@example.com",
      phone: null,
      product_name: "Xumi Smart Plug (4-pack)",
      variant: "Walnut",
      quantity: 1,
      unit_price: 1499,
      amount: 1499,
      currency: "INR",
      payment_id: "pay_demo_88de",
      payment_status: "paid",
      status: "pending",
      admin_note: null,
      decided_at: null,
      decided_by: null,
    },
    {
      id: "demo-1004",
      created_at: ago(26),
      updated_at: ago(20),
      customer_name: "Sara Kapoor",
      customer_email: "sara.kapoor@example.com",
      phone: "+91 99000 12345",
      product_name: "Xumi Robot Vacuum",
      variant: "Graphite",
      quantity: 1,
      unit_price: 18999,
      amount: 18999,
      currency: "INR",
      payment_id: "pay_demo_11ab",
      payment_status: "paid",
      status: "approved",
      admin_note: "Stock confirmed, ships in 3 days.",
      decided_at: ago(20),
      decided_by: "admin",
    },
    {
      id: "demo-1003",
      created_at: ago(48),
      updated_at: ago(40),
      customer_name: "Kabir Singh",
      customer_email: "kabir.singh@example.com",
      phone: "+91 98110 44556",
      product_name: "Xumi Smart Bulb (10-pack)",
      variant: "RGB",
      quantity: 1,
      unit_price: 2999,
      amount: 2999,
      currency: "INR",
      payment_id: "pay_demo_55cd",
      payment_status: "paid",
      status: "declined",
      admin_note: "Out of stock until next batch.",
      decided_at: ago(40),
      decided_by: "admin",
    },
  ];
}
seedDemo();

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

export async function listPreorders(filter: ListFilter = {}): Promise<Preorder[]> {
  if (isDbConfigured) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(DATABASE_URL);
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

  // Demo fallback
  let items = [...demoData];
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
  const status: PreorderStatus = action === "approve" ? "approved" : "declined";

  if (isDbConfigured) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(DATABASE_URL);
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

  // Demo fallback
  const idx = demoData.findIndex((d) => d.id === id);
  if (idx === -1) throw new Error("Preorder not found");
  demoData[idx] = {
    ...demoData[idx],
    status,
    decided_at: new Date().toISOString(),
    decided_by: decidedBy,
    admin_note: note ?? null,
  };
  return demoData[idx];
}
