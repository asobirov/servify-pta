import { createEnv } from "@t3-oss/env-core";
import { z } from "zod/v4";

import { authEnvSchema } from "./auth";
import { nodeEnvSchema, shouldSkipEnvValidation } from "./shared";

export const serverEnvSchema = {
  ...authEnvSchema,
  CORS_ORIGIN: z.string().min(1),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1).optional(),
  NODE_ENV: nodeEnvSchema,
  POSTHOG_API_KEY: z.string().min(1).optional(),
  POSTHOG_HOST: z.string().url().default("https://eu.i.posthog.com"),
} as const;

export const buildServerEnv = (runtimeEnv: Record<string, string | undefined> = process.env) =>
  createEnv({
    server: serverEnvSchema,
    runtimeEnv,
    emptyStringAsUndefined: true,
    skipValidation: shouldSkipEnvValidation,
  });

export const env = buildServerEnv();
