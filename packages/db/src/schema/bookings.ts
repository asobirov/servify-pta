import { relations, sql } from "drizzle-orm";
import { pgEnum, pgTable } from "drizzle-orm/pg-core";

import { user } from "./auth";
import { Provider } from "./providers";
import { Service } from "./services";

export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];
export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "cancelled_by_customer",
  "cancelled_by_provider",
  "completed",
  "no_show",
]);

export const Booking = pgTable("booking", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),

  serviceId: t
    .uuid()
    .notNull()
    .references(() => Service.id, { onDelete: "restrict" }),

  providerId: t
    .uuid()
    .notNull()
    .references(() => Provider.id, { onDelete: "restrict" }),

  customerId: t
    .text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),

  scheduledDate: t.date({ mode: "string" }).notNull(),
  startTime: t.time().notNull(),
  endTime: t.time().notNull(),

  status: bookingStatusEnum("status").notNull().default("pending"),

  customerNote: t.text(),
  providerNote: t.text(),

  cancelledAt: t.timestamp({ mode: "date", withTimezone: true }),

  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t.timestamp({ mode: "date", withTimezone: true }).$onUpdateFn(() => sql`now()`),
}));

export const bookingRelations = relations(Booking, ({ one }) => ({
  service: one(Service, {
    fields: [Booking.serviceId],
    references: [Service.id],
  }),
  provider: one(Provider, {
    fields: [Booking.providerId],
    references: [Provider.id],
  }),
  customer: one(user, {
    fields: [Booking.customerId],
    references: [user.id],
  }),
}));
