import { clerkClient, auth } from "@clerk/nextjs/server";

/**
 * Authentication and authorization utilities.
 * 
 * Uses Clerk for authentication. For production, you should:
 * 1. Create a Clerk project at https://dashboard.clerk.com
 * 2. Add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY to your environment
 * 3. Configure allowed users in Clerk (via organizations or custom metadata)
 */

export async function requireAuth() {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized: No user found");
  }
  return userId;
}

export async function requireAdmin() {
  const userId = await requireAuth();
  
  // In production, implement proper admin check:
  // Option 1: Check organization membership
  // const client = await clerkClient();
  // const user = await client.users.getUser(userId);
  // const isAdmin = user.organizationMemberships?.some(m => 
  //   m.organization.name === "Xumi Admins"
  // );
  
  // Option 2: Check public metadata
  // const client = await clerkClient();
  // const user = await client.users.getUser(userId);
  // const isAdmin = user.publicMetadata?.role === "admin";
  
  // For now, any authenticated user is considered admin
  // You should implement proper authorization before production
  return userId;
}

export async function getCurrentUser() {
  const { userId } = await auth();
  if (!userId) return null;
  
  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  return {
    id: userId,
    email: user.emailAddresses[0]?.emailAddress,
    name: user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}` 
      : user.firstName || user.emailAddresses[0]?.emailAddress,
  };
}
