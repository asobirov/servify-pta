/**
 * Consolidated relations for tables that need many-side references
 * to avoid circular imports between schema files.
 *
 * Drizzle ORM only allows one `relations()` call per table, so tables
 * whose relations span multiple schema files are defined here.
 */
import { relations } from "drizzle-orm";

import { Agency } from "./agencies";
import { user, session, account } from "./auth";
import { ProviderSchedule, ProviderScheduleOverride } from "./availability";
import { Booking } from "./bookings";
import { Provider } from "./providers";
import { ServiceCategory } from "./service-category";
import { Service } from "./services";

// --- Provider relations (moved from providers.ts) ---
export const providerRelations = relations(Provider, ({ one, many }) => ({
  user: one(user, {
    fields: [Provider.userId],
    references: [user.id],
  }),
  agency: one(Agency, {
    fields: [Provider.agencyId],
    references: [Agency.id],
  }),
  services: many(Service),
  schedules: many(ProviderSchedule),
  scheduleOverrides: many(ProviderScheduleOverride),
  bookings: many(Booking),
}));

// --- Service relations (moved from services.ts) ---
export const serviceRelations = relations(Service, ({ one, many }) => ({
  provider: one(Provider, {
    fields: [Service.providerId],
    references: [Provider.id],
  }),
  category: one(ServiceCategory, {
    fields: [Service.categoryId],
    references: [ServiceCategory.id],
  }),
  bookings: many(Booking),
}));

// --- User relations (moved from auth.ts) ---
export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  bookings: many(Booking),
}));
