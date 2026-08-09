import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod/v4";

import { db } from "@servify/db";
import {
  Provider,
  ProviderSchedule,
  Service,
  ServiceCategory,
  dayOfWeekEnum,
  legalStatusEnum,
  verificationStatusEnum,
} from "@servify/db/schema";
import type { ServiceCategoryTranslations } from "@servify/db/schema";

import { protectedProcedure, publicProcedure, router } from "../trpc";

const legalStatusSchema = z.enum(legalStatusEnum.enumValues);
const verificationStatusSchema = z.enum(verificationStatusEnum.enumValues);
const dayOfWeekSchema = z.enum(dayOfWeekEnum.enumValues);

const providerOutputSchema = z.object({
  id: z.string(),
  userId: z.string(),
  agencyId: z.string().nullable(),
  displayName: z.string(),
  bio: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  phone: z.string().nullable(),
  legalStatus: legalStatusSchema,
  verificationStatus: verificationStatusSchema,
  isActive: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date().nullable(),
  capabilities: z.object({
    canAcceptBookings: z.boolean(),
    isVerified: z.boolean(),
    hasSchedule: z.boolean(),
  }),
});

const withCapabilities = (provider: typeof Provider.$inferSelect, hasSchedule: boolean) => {
  const isVerified = provider.verificationStatus === "verified";
  const canAcceptBookings = isVerified && provider.legalStatus !== "unknown" && hasSchedule;

  return {
    ...provider,
    capabilities: {
      canAcceptBookings,
      isVerified,
      hasSchedule,
    },
  };
};

const scheduleSlotSchema = z.object({
  dayOfWeek: dayOfWeekSchema,
  startTime: z.string(),
  endTime: z.string(),
});

const publicProviderSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  bio: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  verificationStatus: verificationStatusSchema,
  isActive: z.boolean(),
  createdAt: z.date(),
  schedule: z.array(scheduleSlotSchema),
  services: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string().nullable(),
      priceAmount: z.string(),
      currency: z.string(),
      categoryId: z.string(),
      categoryName: z.string(),
      categorySlug: z.string(),
      isActive: z.boolean(),
    }),
  ),
});

export const providerRouter = router({
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .output(publicProviderSchema.nullable())
    .query(async ({ ctx, input }) => {
      const provider = await db.query.Provider.findFirst({
        where: (table, { eq, and }) => and(eq(table.id, input.id), eq(table.isActive, true)),
      });

      if (!provider) {
        return null;
      }

      // Get provider's services and schedule in parallel
      const [services, schedule] = await Promise.all([
        db
          .select({
            id: Service.id,
            title: Service.title,
            description: Service.description,
            priceAmount: Service.priceAmount,
            currency: Service.currency,
            categoryId: ServiceCategory.id,
            categorySlug: ServiceCategory.slug,
            categoryNameTranslations: ServiceCategory.nameTranslations,
            isActive: Service.isActive,
          })
          .from(Service)
          .innerJoin(ServiceCategory, eq(Service.categoryId, ServiceCategory.id))
          .where(and(eq(Service.providerId, provider.id), eq(Service.isActive, true))),

        db
          .select({
            dayOfWeek: ProviderSchedule.dayOfWeek,
            startTime: ProviderSchedule.startTime,
            endTime: ProviderSchedule.endTime,
          })
          .from(ProviderSchedule)
          .where(eq(ProviderSchedule.providerId, provider.id)),
      ]);

      const localizedServices = services.map((s) => {
        const nameTranslations = s.categoryNameTranslations as ServiceCategoryTranslations;
        const categoryName =
          nameTranslations[ctx.locale as keyof ServiceCategoryTranslations] ?? nameTranslations.en;
        return {
          id: s.id,
          title: s.title,
          description: s.description,
          priceAmount: s.priceAmount,
          currency: s.currency,
          categoryId: s.categoryId,
          categoryName,
          categorySlug: s.categorySlug,
          isActive: s.isActive,
        };
      });

      return {
        id: provider.id,
        displayName: provider.displayName,
        bio: provider.bio,
        avatarUrl: provider.avatarUrl,
        verificationStatus: provider.verificationStatus,
        isActive: provider.isActive,
        createdAt: provider.createdAt,
        schedule,
        services: localizedServices,
      };
    }),

  getMine: protectedProcedure.output(providerOutputSchema.nullable()).query(async ({ ctx }) => {
    const provider = await db.query.Provider.findFirst({
      where: (table, { eq }) => eq(table.userId, ctx.session.user.id),
    });

    if (!provider) {
      return null;
    }

    const scheduleCount = await db
      .select({ id: ProviderSchedule.id })
      .from(ProviderSchedule)
      .where(eq(ProviderSchedule.providerId, provider.id))
      .limit(1);

    return withCapabilities(provider, scheduleCount.length > 0);
  }),

  upsert: protectedProcedure
    .input(
      z.object({
        displayName: z.string().min(1).max(120),
        bio: z.string().max(2000).optional().nullable(),
        avatarUrl: z.string().url().optional().nullable(),
        phone: z.string().max(32).optional().nullable(),
        legalStatus: legalStatusSchema.optional(),
      }),
    )
    .output(providerOutputSchema)
    .mutation(async ({ ctx, input }) => {
      const now = new Date();
      const existing = await db.query.Provider.findFirst({
      where: (table, { eq }) => eq(table.userId, ctx.session.user.id),
      });

      let provider: typeof Provider.$inferSelect | undefined;

      if (!existing) {
        [provider] = await db
          .insert(Provider)
          .values({
            userId: ctx.session.user.id,
            displayName: input.displayName,
            bio: input.bio ?? null,
            avatarUrl: input.avatarUrl ?? null,
            phone: input.phone ?? null,
            legalStatus: input.legalStatus ?? "unknown",
            updatedAt: now,
          })
          .returning();
      } else {
        const updates: Partial<typeof Provider.$inferInsert> = {
          displayName: input.displayName,
          updatedAt: now,
        };

        if (Object.prototype.hasOwnProperty.call(input, "bio")) {
          updates.bio = input.bio ?? null;
        }

        if (Object.prototype.hasOwnProperty.call(input, "avatarUrl")) {
          updates.avatarUrl = input.avatarUrl ?? null;
        }

        if (Object.prototype.hasOwnProperty.call(input, "phone")) {
          updates.phone = input.phone ?? null;
        }

        if (Object.prototype.hasOwnProperty.call(input, "legalStatus")) {
          updates.legalStatus = input.legalStatus ?? "unknown";
        }

        [provider] = await db
          .update(Provider)
          .set(updates)
          .where(eq(Provider.id, existing.id))
          .returning();
      }

      if (!provider) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to upsert provider profile",
        });
      }

      const scheduleCount = await db
        .select({ id: ProviderSchedule.id })
        .from(ProviderSchedule)
        .where(eq(ProviderSchedule.providerId, provider.id))
        .limit(1);

      return withCapabilities(provider, scheduleCount.length > 0);
    }),
});
