# xumi-admin-0091

Production-ready Next.js (App Router) admin dashboard for Xumi pre-orders.

- **Listens** for incoming pre-orders (polls the DB every 4s, no websockets needed)
- Shows payment-paid pre-orders to the admin with **Approve / Decline**
- Writes the decision back to the same `preorders` row; the main Xumi website reads that row to reflect the status to the customer after payment
- **Rate limiting** via Upstash Redis (optional)
- **Structured logging** via Pino
- **Security headers** configured
- **Health check** endpoint for monitoring

> **Security:** Authentication is not implemented. This dashboard should be protected by network-level access control (e.g., Vercel password protection, VPN, or IP allowlist) before production deployment.

## Stack

- Next.js 16 (App Router, route handlers)
- **Neon Postgres** via `@neondatabase/serverless` (serverless-friendly for Vercel)
- **Upstash Redis** for rate limiting (optional)
- **Pino** for structured logging
- Requires `DATABASE_URL` pointing at your Neon project

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
```

### Environment Setup

1. Copy `.env.example` to `.env.local` and fill in the required variables:
   ```
   DATABASE_URL=postgresql://<user>:<password>@<host>.neon.tech/<db>?sslmode=require
   ```

2. Optional: Add Upstash Redis for rate limiting:
   ```
   UPSTASH_REDIS_REST_URL=https://...
   UPSTASH_REDIS_REST_TOKEN=...
   ```

### Connect Neon

1. Run `db/schema.sql` in your Neon project's SQL editor (creates `public.preorders`).
2. Done — the dashboard badge shows "Live · Neon" and only real rows are displayed.

## Deployment

### Vercel (Recommended)

1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` and follow the prompts
3. Add environment variables in the Vercel dashboard
4. Deploy with `vercel --prod`

The `vercel.json` file is pre-configured for optimal deployment.

### Protecting the Dashboard

Since this dashboard has no built-in authentication, you should protect it at the network level:

**Option 1: Vercel Password Protection**
- Enable password protection in Vercel project settings
- Add a strong password that only your team knows

**Option 2: IP Allowlist**
- Configure Vercel or your firewall to only allow access from specific IP addresses
- This is the most secure option for team access

**Option 3: VPN/Private Network**
- Deploy to a private network or require VPN access
- Only accessible to users on your corporate network

### CI/CD

A GitHub Actions workflow is included in `.github/workflows/ci.yml` that:
- Runs ESLint
- Performs TypeScript type checking
- Builds the application

## How the loop closes

1. Main Xumi website inserts a row into `public.preorders` after payment success (`status='pending'`).
2. This admin polls `GET /api/preorders` and shows new rows instantly.
3. Admin taps **Approve** / **Decline** on a paid, pending order → `POST /api/preorders/:id` → `UPDATE`s `status`, `decided_at`, `decided_by`. Decisions cannot be overwritten.
4. The main website reads the same row and shows the customer "approved / declined".

## API

- `GET /api/health` - Health check endpoint
- `GET /api/preorders?status=pending|approved|declined|all` - List pre-orders
- `POST /api/preorders/:id` with `{ "action": "approve" | "decline", "note": "optional" }` - Update pre-order status

## Security Features

- **Rate Limiting**: Optional Upstash Redis-based rate limiting (100 req/min per IP)
- **Security Headers**: HSTS, X-Frame-Options, X-Content-Type-Options, etc.
- **Environment Validation**: Startup validation of required environment variables
- **Structured Logging**: JSON-formatted logs for production monitoring

## Structure

```
app/            layout, page, admin dashboard (client), API routes
lib/            types, data access layer (Neon), logging, rate limiting
db/schema.sql   Neon table definition — run once in your Neon project
```
