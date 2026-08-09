import type { ServiceCategoryTranslations } from "@servify/db/schema";

import { db } from "@servify/db";
import {
  Provider,
  ProviderSchedule,
  Service,
  verificationStatusEnum,
} from "@servify/db/schema";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod/v4";

import { publicProcedure, router } from "../trpc";

import { listServicesInternal } from "./services";

const verificationStatusSchema = z.enum(verificationStatusEnum.enumValues);

const serviceSectionItemSchema = z.object({
  id: z.string(),
  providerId: z.string(),
  providerName: z.string(),
  providerAvatarUrl: z.string().nullable(),
  providerVerificationStatus: verificationStatusSchema,
  title: z.string(),
  description: z.string().nullable(),
  priceAmount: z.string(),
  currency: z.string(),
  categoryName: z.string(),
  isBookable: z.boolean(),
});

const providerSectionItemSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  verificationStatus: verificationStatusSchema,
  serviceCount: z.number(),
  hasSchedule: z.boolean(),
});

const categorySectionItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
});

const homeSectionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("services"),
    id: z.string(),
    title: z.string(),
    subtitle: z.string().optional(),
    data: z.array(serviceSectionItemSchema),
  }),
  z.object({
    type: z.literal("providers"),
    id: z.string(),
    title: z.string(),
    subtitle: z.string().optional(),
    data: z.array(providerSectionItemSchema),
  }),
  z.object({
    type: z.literal("categories"),
    id: z.string(),
    title: z.string(),
    subtitle: z.string().optional(),
    data: z.array(categorySectionItemSchema),
  }),
]);

export const discoveryRouter = router({
  getHomeSections: publicProcedure
    .output(z.array(homeSectionSchema))
    .query(async ({ ctx }) => {
      // Run all section queries in parallel
      const [recentServices, topProviders, categories] = await Promise.all([
        // Recently Added Services
        listServicesInternal({
          ctx,
          input: { sortBy: "newest", limit: 10 },
        }),

        // Top Providers (verified, active, with service count)
        db
          .select({
            id: Provider.id,
            displayName: Provider.displayName,
            avatarUrl: Provider.avatarUrl,
            verificationStatus: Provider.verificationStatus,
            serviceCount: count(Service.id),
          })
          .from(Provider)
          .leftJoin(
            Service,
            and(eq(Service.providerId, Provider.id), eq(Service.isActive, true)),
          )
          .where(
            and(
              eq(Provider.isActive, true),
              eq(Provider.verificationStatus, "verified"),
            ),
          )
          .groupBy(Provider.id)
          .orderBy(desc(count(Service.id)))
          .limit(10),

        // Categories
        db.query.ServiceCategory.findMany({
          columns: {
            id: true,
            nameTranslations: true,
            slug: true,
            isActive: true,
          },
          where: (c, { eq }) => eq(c.isActive, true),
          orderBy: (c, { asc }) => [asc(c.slug)],
          limit: 20,
        }),
      ]);

      // Assemble sections - only include sections that have data
      const sections: z.infer<typeof homeSectionSchema>[] = [];

      if (categories.length > 0) {
        const localizedCategories = categories.map((cat) => {
          const nameTranslations = cat.nameTranslations as ServiceCategoryTranslations;
          const name =
            nameTranslations[ctx.locale as keyof ServiceCategoryTranslations] ??
            nameTranslations.en;
          return { id: cat.id, name, slug: cat.slug };
        });

        sections.push({
          type: "categories",
          id: "browse-categories",
          title: "Browse Categories",
          data: localizedCategories,
        });
      }

      if (recentServices.length > 0) {
        sections.push({
          type: "services",
          id: "recently-added",
          title: "Recently Added",
          subtitle: "New services from providers",
          data: recentServices.map((s) => ({
            id: s.id,
            providerId: s.providerId,
            providerName: s.providerName,
            providerAvatarUrl: s.providerAvatarUrl,
            providerVerificationStatus: s.providerVerificationStatus,
            title: s.title,
            description: s.description,
            priceAmount: s.priceAmount,
            currency: s.currency,
            categoryName: s.categoryName,
            isBookable: s.isBookable,
          })),
        });
      }

      if (topProviders.length > 0) {
        // Check which top providers have schedules configured
        const topProviderIds = topProviders.map((p) => p.id);
        const scheduleRows = topProviderIds.length
          ? await db
              .selectDistinct({ providerId: ProviderSchedule.providerId })
              .from(ProviderSchedule)
              .where(inArray(ProviderSchedule.providerId, topProviderIds))
          : [];
        const providersWithSchedule = new Set(scheduleRows.map((r) => r.providerId));

        sections.push({
          type: "providers",
          id: "top-providers",
          title: "Top Providers",
          subtitle: "Verified professionals",
          data: topProviders.map((p) => ({
            id: p.id,
            displayName: p.displayName,
            avatarUrl: p.avatarUrl,
            verificationStatus: p.verificationStatus,
            serviceCount: p.serviceCount,
            hasSchedule: providersWithSchedule.has(p.id),
          })),
        });
      }

      return sections;
    }),
});
