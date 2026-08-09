import { relations, sql } from "drizzle-orm";
import { pgEnum, pgTable, unique } from "drizzle-orm/pg-core";

import { Provider } from "./providers";

export type DayOfWeek = (typeof dayOfWeekEnum.enumValues)[number];
export const dayOfWeekEnum = pgEnum("day_of_week", [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]);

/**
 * Recurring weekly schedule slots.
 * A provider can have multiple slots per day (e.g., 9am-12pm and 2pm-6pm).
 */
export const ProviderSchedule = pgTable(
  "provider_schedule",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),

    providerId: t
      .uuid()
      .notNull()
      .references(() => Provider.id, { onDelete: "cascade" }),

    dayOfWeek: dayOfWeekEnum("day_of_week").notNull(),

    startTime: t.time().notNull(),
    endTime: t.time().notNull(),

    createdAt: t.timestamp().defaultNow().notNull(),
    updatedAt: t.timestamp({ mode: "date", withTimezone: true }).$onUpdateFn(() => sql`now()`),
  }),
  (t) => [unique().on(t.providerId, t.dayOfWeek, t.startTime)],
);

export const providerScheduleRelations = relations(ProviderSchedule, ({ one }) => ({
  provider: one(Provider, {
    fields: [ProviderSchedule.providerId],
    references: [Provider.id],
  }),
}));

/**
 * Date-specific overrides for the weekly schedule.
 * Can mark a date as unavailable (day off) or provide custom hours.
 */
export const ProviderScheduleOverride = pgTable(
  "provider_schedule_override",
  (t) => ({
    id: t.uuid().notNull().primaryKey().defaultRandom(),

    providerId: t
      .uuid()
      .notNull()
      .references(() => Provider.id, { onDelete: "cascade" }),

    date: t.date({ mode: "string" }).notNull(),

    isAvailable: t.boolean().notNull().default(false),

    startTime: t.time(),
    endTime: t.time(),

    reason: t.text(),

    createdAt: t.timestamp().defaultNow().notNull(),
    updatedAt: t.timestamp({ mode: "date", withTimezone: true }).$onUpdateFn(() => sql`now()`),
  }),
  (t) => [unique().on(t.providerId, t.date, t.startTime)],
);

export const providerScheduleOverrideRelations = relations(ProviderScheduleOverride, ({ one }) => ({
  provider: one(Provider, {
    fields: [ProviderScheduleOverride.providerId],
    references: [Provider.id],
  }),
}));
