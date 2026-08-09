import { relations, sql } from "drizzle-orm";
import { pgTable } from "drizzle-orm/pg-core";

import { user } from "./auth";

export const Agency = pgTable("agency", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),

  ownerUserId: t
    .text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),

  name: t.text().notNull(),
  slug: t.text().notNull().unique(),

  avatarUrl: t.text(),

  description: t.text(),

  isActive: t.boolean().notNull().default(true),

  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t.timestamp({ mode: "date", withTimezone: true }).$onUpdateFn(() => sql`now()`),
}));

export const agencyRelations = relations(Agency, ({ one }) => ({
  owner: one(user, {
    fields: [Agency.ownerUserId],
    references: [user.id],
  }),
}));

export const AgencyStaff = pgTable("agency_staff", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),

  agencyId: t
    .uuid()
    .notNull()
    .references(() => Agency.id, { onDelete: "cascade" }),
  userId: t
    .text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),

  role: t.text().notNull(),

  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t.timestamp({ mode: "date", withTimezone: true }).$onUpdateFn(() => sql`now()`),
}));

export const agencyStaffRelations = relations(AgencyStaff, ({ one }) => ({
  agency: one(Agency, {
    fields: [AgencyStaff.agencyId],
    references: [Agency.id],
  }),
  user: one(user, {
    fields: [AgencyStaff.userId],
    references: [user.id],
  }),
}));
