# xumi-admin-0091

Simple Next.js (App Router) admin dashboard for Xumi pre-orders.

- **Listens** for incoming pre-orders (polls the DB every 4s, no websockets needed)
- Shows payment-paid pre-orders to the admin with **Approve / Decline**
- Writes the decision back to the same `preorders` row; the main Xumi website reads that row to reflect the status to the customer after payment

## Stack

- Next.js 14 (App Router, route handlers)
- **Neon Postgres** via `@neondatabase/serverless` (serverless-friendly for Vercel)
- Demo mode: runs with seed data when no DB is configured

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
```

### Connect Neon

1. Run `db/schema.sql` in your Neon project's SQL editor (creates `public.preorders`).
2. Copy `.env.example` to `.env.local` and fill in your connection string:
   ```
   DATABASE_URL=postgresql://<user>:<password>@<host>.neon.tech/<db>?sslmode=require
   ```
3. Done — the dashboard badge flips from "Demo mode" to "Live · Neon".

## How the loop closes

1. Main Xumi website inserts a row into `public.preorders` after payment success (`status='pending'`).
2. This admin polls `GET /api/preorders` and shows new rows instantly.
3. Admin taps **Approve** / **Decline** → `POST /api/preorders/:id` → `UPDATE`s `status`, `decided_at`, `decided_by`.
4. The main website reads the same row and shows the customer "approved / declined".

## API

- `GET /api/preorders?status=pending|approved|declined|all`
- `POST /api/preorders/:id` with `{ "action": "approve" | "decline", "note": "optional" }`

## Structure

```
app/            layout, page, admin dashboard (client), API routes
lib/            types + data access layer (Neon, with demo fallback)
db/schema.sql   Neon table definition — run once in your Neon project
```
