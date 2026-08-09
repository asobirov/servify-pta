import { pgEnum } from "drizzle-orm/pg-core";

export const verificationStatusEnum = pgEnum("verification_status", [
  "unverified",
  "pending",
  "verified",
  "rejected",
  "suspended",
]);

export type VerificationStatus = (typeof verificationStatusEnum.enumValues)[number];
