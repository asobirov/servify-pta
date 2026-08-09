import { sql } from "drizzle-orm";
import { pgTable } from "drizzle-orm/pg-core";

import { Agency } from "./agencies";
import { user } from "./auth";
import { verificationStatusEnum } from "./verification-status";
import { legalStatusEnum } from "./legal-status";

export const Provider = pgTable("provider", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),

  userId: t
    .text()
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  agencyId: t.uuid().references(() => Agency.id, { onDelete: "set null" }),

  displayName: t.text().notNull(),

  bio: t.text(),

  avatarUrl: t.text(),

  phone: t.text(),

  legalStatus: legalStatusEnum("legal_status").notNull().default("unknown"),
  verificationStatus: verificationStatusEnum("verification_status").notNull().default("unverified"),

  isActive: t.boolean().notNull().default(true),

  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t.timestamp({ mode: "date", withTimezone: true }).$onUpdateFn(() => sql`now()`),
}));

// Relations defined in _relations.ts to avoid circular imports
