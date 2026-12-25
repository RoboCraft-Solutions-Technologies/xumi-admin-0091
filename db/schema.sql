-- ===========================================================================
-- Xumi pre-orders schema  (run this in your Neon SQL editor / via migration)
-- ---------------------------------------------------------------------------
-- Flow:
--   1. The main Xumi website inserts a row here AFTER a successful payment
--      (payment_status = 'paid', status = 'pending').
--   2. This admin app polls the table and shows new pre-orders instantly.
--   3. Admin clicks Approve / Decline -> status flips to 'approved'/'declined'.
--   4. The main Xumi website reads the SAME row to reflect the decision to the
--      customer ("Your pre-order was approved / declined").
-- ===========================================================================

create table if not exists public.preorders (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  -- Customer / order details (filled by the main website)
  customer_name   text not null default 'Guest',
  customer_email  text,
  phone           text,
  product_name    text not null,
  variant         text,
  quantity        integer not null default 1,
  unit_price      numeric(12,2) not null default 0,
  amount          numeric(12,2) not null default 0,
  currency        text not null default 'USD',

  -- Payment (set to 'paid' by the website only after payment succeeds)
  payment_id      text,
  payment_status  text not null default 'paid'
                  check (payment_status in ('pending','paid','failed','refunded')),

  -- Admin decision
  status          text not null default 'pending'
                  check (status in ('pending','approved','declined')),
  admin_note      text,
  decided_at      timestamptz,
  decided_by      text
);

create index if not exists preorders_status_idx on public.preorders (status);
create index if not exists preorders_created_at_idx on public.preorders (created_at desc);

-- Keep updated_at fresh on every write
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists preorders_updated_at on public.preorders;
create trigger preorders_updated_at
  before update on public.preorders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security is NOT required here because the admin app and the main
-- website connect with the Neon connection string (server-side only). Keep the
-- anon/web keys out of the browser. If you later expose this table to the
-- browser via Supabase, add RLS policies before doing so.
-- ---------------------------------------------------------------------------
