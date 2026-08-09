import { pgEnum } from "drizzle-orm/pg-core";

export type LegalStatus = (typeof legalStatusEnum.enumValues)[number];
export const legalStatusEnum = pgEnum("legal_status", [
  "unknown",
  "self_employed",
  "individual_entrepreneur",
  "legal_entity",
]);
