/**
 * Environment variable validation.
 * 
 * This module validates required environment variables at startup.
 * It throws an error with a helpful message if any required variables are missing.
 */

interface EnvConfig {
  databaseUrl: string;
  clerkPublishableKey: string;
  clerkSecretKey: string;
  adminName: string;
  logLevel: string;
}

const requiredVars: Record<keyof EnvConfig, string> = {
  databaseUrl: "DATABASE_URL",
  clerkPublishableKey: "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  clerkSecretKey: "CLERK_SECRET_KEY",
  adminName: "ADMIN_NAME",
  logLevel: "LOG_LEVEL",
};

export function validateEnv(): EnvConfig {
  const errors: string[] = [];
  const config: Partial<EnvConfig> = {};

  // Required variables
  if (!process.env.DATABASE_URL) {
    errors.push("DATABASE_URL is required");
  } else {
    config.databaseUrl = process.env.DATABASE_URL;
  }

  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    errors.push("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is required");
  } else {
    config.clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  }

  if (!process.env.CLERK_SECRET_KEY) {
    errors.push("CLERK_SECRET_KEY is required");
  } else {
    config.clerkSecretKey = process.env.CLERK_SECRET_KEY;
  }

  // Optional variables with defaults
  config.adminName = process.env.ADMIN_NAME || "admin";
  config.logLevel = process.env.LOG_LEVEL || "info";

  if (errors.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${errors.map((e) => `  - ${e}`).join("\n")}\n\n` +
        "Please add these to your .env.local file (see .env.example for reference)."
    );
  }

  return config as EnvConfig;
}

// Validate on import (only in non-test environments)
if (process.env.NODE_ENV !== "test") {
  try {
    validateEnv();
  } catch (e) {
    // In development, show a warning but don't crash
    if (process.env.NODE_ENV === "development") {
      console.warn("⚠️", (e as Error).message);
    } else {
      throw e;
    }
  }
}
