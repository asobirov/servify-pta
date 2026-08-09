import { createEnv } from "@t3-oss/env-core";
import { z } from "zod/v4";

import { nodeEnvSchema, shouldSkipEnvValidation } from "./shared";

export const authEnvSchema = {
  BETTER_AUTH_SECRET: z.string().min(1),
  BETTER_AUTH_URL: z.string().min(1),
  AUTH_SECRET:
    process.env.NODE_ENV === "production" ? z.string().min(1) : z.string().min(1).optional(),
  CORS_ORIGIN: z.string().min(1),
  AUTH_GOOGLE_CLIENT_ID: z.string().min(1),
  AUTH_GOOGLE_CLIENT_SECRET: z.string().min(1),
  AUTH_TELEGRAM_BOT_TOKEN: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  NODE_ENV: nodeEnvSchema,
} as const;

export const buildAuthEnv = (runtimeEnv: Record<string, string | undefined> = process.env) =>
  createEnv({
    server: authEnvSchema,
    runtimeEnv,
    emptyStringAsUndefined: true,
    skipValidation: shouldSkipEnvValidation,
  });

export const env = buildAuthEnv();
