import { sql } from "drizzle-orm";
import { pgTable, primaryKey } from "drizzle-orm/pg-core";

import { legalStatusEnum } from "./legal-status";

export type ServiceCategoryTranslations = {
  en: string;
  uz: string;
  ru: string;
};

export const ServiceCategory = pgTable("service_category", (t) => ({
  id: t.uuid().notNull().primaryKey().defaultRandom(),

  nameTranslations: t.jsonb("name_translations").$type<ServiceCategoryTranslations>().notNull(),
  slug: t.text().notNull().unique(),

  isActive: t.boolean().notNull().default(true),

  createdAt: t.timestamp().defaultNow().notNull(),
  updatedAt: t.timestamp({ mode: "date", withTimezone: true }).$onUpdateFn(() => sql`now()`),
}));

export const ServiceCategoryLegalStatus = pgTable(
  "service_category_legal_status",
  (t) => ({
    categoryId: t
      .uuid()
      .notNull()
      .references(() => ServiceCategory.id, { onDelete: "cascade" }),
    legalStatus: legalStatusEnum("legal_status").notNull(),

    createdAt: t.timestamp().defaultNow().notNull(),
    updatedAt: t.timestamp({ mode: "date", withTimezone: true }).$onUpdateFn(() => sql`now()`),
  }),
  (t) => [primaryKey({ columns: [t.categoryId, t.legalStatus] })],
);
