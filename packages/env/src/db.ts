import { createEnv } from "@t3-oss/env-core";
import { z } from "zod/v4";

import { nodeEnvSchema, shouldSkipEnvValidation } from "./shared";

export const dbEnvSchema = {
  DATABASE_URL: z.string().min(1),
  NODE_ENV: nodeEnvSchema,
} as const;

export const buildDbEnv = (runtimeEnv: Record<string, string | undefined> = process.env) =>
  createEnv({
    server: dbEnvSchema,
    runtimeEnv,
    emptyStringAsUndefined: true,
    skipValidation: shouldSkipEnvValidation,
  });

export const env = buildDbEnv();
