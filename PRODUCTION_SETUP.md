# Production Setup Guide

This guide walks you through setting up the Xumi Admin Dashboard for production deployment.

## Prerequisites

Before deploying to production, you need to set up the following services:

1. **Neon Postgres** - Database
2. **Clerk** - Authentication (required)
3. **Upstash Redis** - Rate limiting (optional but recommended)
4. **Vercel** - Hosting (recommended)

## Step 1: Set up Neon Postgres

1. Go to [Neon Console](https://console.neon.tech)
2. Create a new project or use an existing one
3. Run the SQL schema from `db/schema.sql` in the Neon SQL editor:
   ```sql
   CREATE TABLE IF NOT EXISTS public.preorders (
     id TEXT PRIMARY KEY,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     customer_name TEXT NOT NULL,
     customer_email TEXT,
     phone TEXT,
     product_name TEXT NOT NULL,
     variant TEXT,
     quantity INTEGER NOT NULL DEFAULT 1,
     unit_price NUMERIC NOT NULL DEFAULT 0,
     amount NUMERIC NOT NULL DEFAULT 0,
     currency TEXT NOT NULL DEFAULT 'USD',
     payment_id TEXT,
     payment_status TEXT NOT NULL DEFAULT 'pending',
     status TEXT NOT NULL DEFAULT 'pending',
     admin_note TEXT,
     decided_at TIMESTAMPTZ,
     decided_by TEXT
   );
   ```
4. Copy your connection string from the Neon dashboard

## Step 2: Set up Clerk Authentication

1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Create a new application
3. Navigate to **API Keys** and copy:
   - Publishable Key (NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)
   - Secret Key (CLERK_SECRET_KEY)
4. Configure your allowed users:
   - **Option A (Organizations)**: Create an organization called "Xumi Admins" and add admin users
   - **Option B (Metadata)**: Add custom metadata to users with `role: "admin"`
5. Update `lib/auth.ts` to implement proper admin checks:
   ```typescript
   // Uncomment and modify the code in requireAdmin() function
   const client = await clerkClient();
   const user = await client.users.getUser(userId);
   const isAdmin = user.publicMetadata?.role === "admin";
   if (!isAdmin) {
     throw new Error("Unauthorized: Admin access required");
   }
   ```

## Step 3: Set up Upstash Redis (Optional but Recommended)

1. Go to [Upstash Console](https://console.upstash.com)
2. Create a new Redis database
3. Copy the REST URL and token from the dashboard
4. Add to your environment variables

## Step 4: Deploy to Vercel

### Option A: Using Vercel CLI

```bash
npm install -g vercel
vercel login
vercel
```

Follow the prompts and add environment variables when asked.

### Option B: Using Vercel Dashboard

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "Add New Project"
3. Import your GitHub repository
4. Add environment variables in the project settings:
   - `DATABASE_URL` - Your Neon connection string
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk publishable key
   - `CLERK_SECRET_KEY` - Clerk secret key
   - `ADMIN_NAME` - (optional) Admin name for audit logs
   - `UPSTASH_REDIS_REST_URL` - (optional) Upstash Redis URL
   - `UPSTASH_REDIS_REST_TOKEN` - (optional) Upstash Redis token
   - `LOG_LEVEL` - (optional) Log level (default: "info")
5. Deploy

## Step 5: Configure Custom Domain (Optional)

1. In Vercel project settings, go to **Domains**
2. Add your custom domain
3. Update DNS records as instructed

## Step 6: Monitor and Maintain

### Health Check

Use the health check endpoint to monitor your application:
```
GET https://your-domain.com/api/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "services": {
    "database": "connected",
    "app": "running"
  }
}
```

### Logs

Logs are output in JSON format in production. Configure your log aggregator (e.g., Datadog, LogRocket, Sentry) to parse these logs.

### Rate Limiting

If using Upstash Redis, rate limiting is set to 100 requests per minute per IP. You can adjust this in `lib/rate-limit.ts`.

## Security Checklist

Before going live, ensure:

- [ ] Clerk authentication is properly configured
- [ ] Admin role checks are implemented in `lib/auth.ts`
- [ ] All required environment variables are set
- [ ] HTTPS is enabled (automatic on Vercel)
- [ ] Database connection uses SSL (automatic with Neon)
- [ ] Rate limiting is configured (recommended)
- [ ] Error monitoring is set up (e.g., Sentry)
- [ ] Allowed users are configured in Clerk

## Troubleshooting

### "Unauthorized" errors

- Check that Clerk keys are correctly set
- Verify the user is signed in
- Check that admin role checks are properly implemented

### Database connection errors

- Verify `DATABASE_URL` is correctly set
- Check that the database schema is applied
- Ensure SSL mode is enabled in the connection string

### Build errors

- Ensure Node.js version >= 20.9.0
- Run `npm install` to update dependencies
- Check TypeScript errors with `npx tsc --noEmit`

## Post-Deployment

1. Test the sign-in flow
2. Verify the health check endpoint
3. Test approving/declining a pre-order
4. Check logs for any errors
5. Set up monitoring and alerts

## Additional Recommendations

- **Error Monitoring**: Integrate Sentry or similar for error tracking
- **Analytics**: Add analytics (e.g., Vercel Analytics, Plausible)
- **Testing**: Add unit and integration tests
- **Database Backups**: Enable automatic backups in Neon
- **CI/CD**: The GitHub Actions workflow is already configured
