import { createEnv } from "@t3-oss/env-core";
import { z } from "zod/v4";

import { posthogNativeEnvSchema } from "./posthog-native";

export const nativeEnvSchema = {
  EXPO_PUBLIC_SERVER_URL: z.string().min(1),
  EXPO_PUBLIC_TELEGRAM_BOT_ID: z.coerce.number(),
  EXPO_PUBLIC_TELEGRAM_CALLBACK_URL: z.string().min(1),
  ...posthogNativeEnvSchema,
} as const;

export const buildNativeEnv = (runtimeEnv: Record<string, string | undefined> = process.env) =>
  createEnv({
    clientPrefix: "EXPO_PUBLIC_",
    client: nativeEnvSchema,
    runtimeEnv: {
      EXPO_PUBLIC_SERVER_URL: runtimeEnv.EXPO_PUBLIC_SERVER_URL,
      EXPO_PUBLIC_TELEGRAM_BOT_ID: runtimeEnv.EXPO_PUBLIC_TELEGRAM_BOT_ID,
      EXPO_PUBLIC_TELEGRAM_CALLBACK_URL: runtimeEnv.EXPO_PUBLIC_TELEGRAM_CALLBACK_URL,
      EXPO_PUBLIC_POSTHOG_API_KEY: runtimeEnv.EXPO_PUBLIC_POSTHOG_API_KEY,
    },
    emptyStringAsUndefined: true,
  });

export const env = createEnv({
  clientPrefix: "EXPO_PUBLIC_",
  client: nativeEnvSchema,
  runtimeEnv: {
    EXPO_PUBLIC_SERVER_URL: process.env.EXPO_PUBLIC_SERVER_URL,
    EXPO_PUBLIC_TELEGRAM_BOT_ID: process.env.EXPO_PUBLIC_TELEGRAM_BOT_ID,
    EXPO_PUBLIC_TELEGRAM_CALLBACK_URL: process.env.EXPO_PUBLIC_TELEGRAM_CALLBACK_URL,
    EXPO_PUBLIC_POSTHOG_API_KEY: process.env.EXPO_PUBLIC_POSTHOG_API_KEY,
  },
  emptyStringAsUndefined: true,
});
