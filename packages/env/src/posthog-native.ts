import { createEnv } from "@t3-oss/env-core";
import { z } from "zod/v4";

export const posthogNativeEnvSchema = {
  EXPO_PUBLIC_POSTHOG_API_KEY: z.string().min(1),
} as const;

export const buildPosthogNativeEnv = (
  runtimeEnv: Record<string, string | undefined> = process.env,
) =>
  createEnv({
    clientPrefix: "EXPO_PUBLIC_",
    client: posthogNativeEnvSchema,
    runtimeEnv: {
      EXPO_PUBLIC_POSTHOG_API_KEY: runtimeEnv.EXPO_PUBLIC_POSTHOG_API_KEY,
    },
    emptyStringAsUndefined: true,
  });

export const env = createEnv({
  clientPrefix: "EXPO_PUBLIC_",
  client: posthogNativeEnvSchema,
  runtimeEnv: {
    EXPO_PUBLIC_POSTHOG_API_KEY: process.env.EXPO_PUBLIC_POSTHOG_API_KEY,
  },
  emptyStringAsUndefined: true,
});
