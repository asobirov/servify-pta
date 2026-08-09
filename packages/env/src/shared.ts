import { z } from "zod/v4";

export const nodeEnvSchema = z.enum(["development", "production", "test"]).default("development");

export const shouldSkipEnvValidation =
  process.env.CI === "true" ||
  process.env.npm_lifecycle_event === "lint" ||
  process.env.npm_lifecycle_event === "check-types";
