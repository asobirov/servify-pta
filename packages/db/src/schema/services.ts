import { sql } from "drizzle-orm";
import { pgEnum, pgTable } from "drizzle-orm/pg-core";

import { Provider } from "./providers";
import { ServiceCategory } from "./service-category";

export type ServiceLocationType = (typeof serviceLocationTypeEnum.enumValues)[number];
export const serviceLocationTypeEnum = pgEnum("service_location_type", [
  "customer_location",
  "provider_location",
  "remote",
]);

export const Service = pgTable("service", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),

  providerId: t
    .uuid("provider_id")
    .notNull()
    .references(() => Provider.id, { onDelete: "cascade" }),
  categoryId: t
    .uuid("category_id")
    .notNull()
    .references(() => ServiceCategory.id, { onDelete: "restrict" }),

  title: t.text("title").notNull(),
  description: t.text("description"),

  locationType: serviceLocationTypeEnum("location_type").notNull().default("customer_location"),

  priceAmount: t.numeric("price_amount", { precision: 12, scale: 2 }).notNull(),
  currency: t.text("currency").notNull(),

  isActive: t.boolean().notNull().default(true),

  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t.timestamp({ mode: "date", withTimezone: true }).$onUpdateFn(() => sql`now()`),
}));

// Relations defined in _relations.ts to avoid circular imports
