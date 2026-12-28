import pino from "pino";

/**
 * Structured logging using Pino.
 * 
 * In production, logs are written to stdout in JSON format for easy parsing by log aggregators.
 * In development, logs are pretty-printed for readability.
 */

const isDevelopment = process.env.NODE_ENV === "development";

export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  ...(isDevelopment
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "HH:MM:ss Z",
            ignore: "pid,hostname",
          },
        },
      }
    : {}),
  base: {
    env: process.env.NODE_ENV || "development",
    app: "xumi-admin",
  },
});
