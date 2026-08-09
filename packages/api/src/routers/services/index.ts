import type { ServiceCategoryTranslations } from "@servify/db/schema";

import { db } from "@servify/db";
import {
  Booking,
  Provider,
  ProviderSchedule,
  Service,
  ServiceCategory,
  ServiceCategoryLegalStatus,
  legalStatusEnum,
  verificationStatusEnum,
  serviceLocationTypeEnum,
} from "@servify/db/schema";
import { priceSchema } from "@servify/validators/price";
import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod/v4";

import { protectedProcedure, publicProcedure, router } from "../../trpc";

import { categoriesRouter } from "./categories";

const legalStatusSchema = z.enum(legalStatusEnum.enumValues);
const verificationStatusSchema = z.enum(verificationStatusEnum.enumValues);
const locationTypeSchema = z.enum(serviceLocationTypeEnum.enumValues);
const locationTypeInputSchema = z.literal("customer_location").optional();

const DEFAULT_ALLOWED_LEGAL_STATUSES: (typeof legalStatusEnum.enumValues)[number][] = [
  "individual_entrepreneur",
  "legal_entity",
];

const resolveAllowedLegalStatuses = (
  rows: { legalStatus: (typeof legalStatusEnum.enumValues)[number] }[],
) => {
  if (rows.length === 0) {
    return DEFAULT_ALLOWED_LEGAL_STATUSES;
  }

  return rows.map((row) => row.legalStatus);
};

const isLegalStatusAllowed = (
  legalStatus: (typeof legalStatusEnum.enumValues)[number],
  allowedLegalStatuses: (typeof legalStatusEnum.enumValues)[number][],
) => legalStatus !== "unknown" && allowedLegalStatuses.includes(legalStatus);

/**
 * Check which providers have at least one schedule slot.
 * Returns a Set of provider IDs that have availability configured.
 */
async function getProvidersWithSchedule(providerIds: string[]): Promise<Set<string>> {
  if (providerIds.length === 0) return new Set();

  const rows = await db
    .selectDistinct({ providerId: ProviderSchedule.providerId })
    .from(ProviderSchedule)
    .where(inArray(ProviderSchedule.providerId, providerIds));

  return new Set(rows.map((r) => r.providerId));
}

export const servicesRouter = router({
  categories: categoriesRouter,

  getById: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(
      z
        .object({
          id: z.string(),
          providerId: z.string(),
          providerName: z.string(),
          providerAvatarUrl: z.string().nullable(),
          providerBio: z.string().nullable(),
          providerVerificationStatus: verificationStatusSchema,
          categoryId: z.string(),
          categoryName: z.string(),
          categorySlug: z.string(),
          title: z.string(),
          description: z.string().nullable(),
          priceAmount: z.string(),
          currency: z.string(),
          locationType: locationTypeSchema,
          isBookable: z.boolean(),
          isActive: z.boolean(),
          createdAt: z.date(),
        })
        .nullable(),
    )
    .query(async ({ ctx, input }) => {
      const rows = await db
        .select({
          id: Service.id,
          providerId: Provider.id,
          providerName: Provider.displayName,
          providerAvatarUrl: Provider.avatarUrl,
          providerBio: Provider.bio,
          providerLegalStatus: Provider.legalStatus,
          providerVerificationStatus: Provider.verificationStatus,
          categoryId: ServiceCategory.id,
          categorySlug: ServiceCategory.slug,
          categoryNameTranslations: ServiceCategory.nameTranslations,
          title: Service.title,
          description: Service.description,
          priceAmount: Service.priceAmount,
          currency: Service.currency,
          locationType: Service.locationType,
          isActive: Service.isActive,
          createdAt: Service.createdAt,
        })
        .from(Service)
        .innerJoin(Provider, eq(Service.providerId, Provider.id))
        .innerJoin(ServiceCategory, eq(Service.categoryId, ServiceCategory.id))
        .where(
          and(
            eq(Service.id, input.id),
            eq(Service.isActive, true),
            eq(Provider.isActive, true),
            eq(ServiceCategory.isActive, true),
          ),
        )
        .limit(1);

      const row = rows[0];
      if (!row) {
        return null;
      }

      const [allowedStatusRows, providersWithSchedule] = await Promise.all([
        db
          .select({ legalStatus: ServiceCategoryLegalStatus.legalStatus })
          .from(ServiceCategoryLegalStatus)
          .where(eq(ServiceCategoryLegalStatus.categoryId, row.categoryId)),
        getProvidersWithSchedule([row.providerId]),
      ]);
      const allowedLegalStatuses = resolveAllowedLegalStatuses(allowedStatusRows);

      const nameTranslations = row.categoryNameTranslations as ServiceCategoryTranslations;
      const categoryName =
        nameTranslations[ctx.locale as keyof ServiceCategoryTranslations] ?? nameTranslations.en;

      const isBookable =
        row.providerVerificationStatus === "verified" &&
        isLegalStatusAllowed(row.providerLegalStatus, allowedLegalStatuses) &&
        providersWithSchedule.has(row.providerId);

      return {
        id: row.id,
        providerId: row.providerId,
        providerName: row.providerName,
        providerAvatarUrl: row.providerAvatarUrl ?? null,
        providerBio: row.providerBio ?? null,
        providerVerificationStatus: row.providerVerificationStatus,
        categoryId: row.categoryId,
        categoryName,
        categorySlug: row.categorySlug,
        title: row.title,
        description: row.description ?? null,
        priceAmount: row.priceAmount,
        currency: row.currency,
        locationType: row.locationType,
        isBookable,
        isActive: row.isActive,
        createdAt: row.createdAt,
      };
    }),

  create: protectedProcedure
    .input(
      z.object({
        categoryId: z.string(),

        title: z.string().min(1).max(120),
        description: z.string().max(2000).optional().nullable(),

        price: priceSchema,

        locationType: locationTypeInputSchema,
      }),
    )
    .output(
      z.object({
        id: z.string(),

        categoryId: z.string(),

        title: z.string(),
        description: z.string().nullable(),

        price: priceSchema,

        locationType: locationTypeSchema,

        isBookable: z.boolean(),
        isActive: z.boolean(),

        createdAt: z.date(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const provider = await db.query.Provider.findFirst({
        where: (table, { eq }) => eq(table.userId, ctx.session.user.id),
      });

      if (!provider) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Provider profile required",
        });
      }

      const category = await db.query.ServiceCategory.findFirst({
        where: (table, { eq }) => eq(table.id, input.categoryId),
      });

      if (!category || !category.isActive) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Service category not found",
        });
      }

      const allowedStatusRows = await db
        .select({ legalStatus: ServiceCategoryLegalStatus.legalStatus })
        .from(ServiceCategoryLegalStatus)
        .where(eq(ServiceCategoryLegalStatus.categoryId, input.categoryId));

      const allowedLegalStatuses = resolveAllowedLegalStatuses(allowedStatusRows);

      const [service] = await db
        .insert(Service)
        .values({
          providerId: provider.id,
          categoryId: input.categoryId,

          title: input.title,
          description: input.description ?? null,

          priceAmount: input.price.amount,
          currency: input.price.currency,
          locationType: input.locationType ?? "customer_location",
        })
        .returning();

      if (!service) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create service",
        });
      }

      const providerHasSchedule = await getProvidersWithSchedule([provider.id]);
      const isBookable =
        provider.verificationStatus === "verified" &&
        isLegalStatusAllowed(provider.legalStatus, allowedLegalStatuses) &&
        providerHasSchedule.has(provider.id);

      return {
        id: service.id,
        categoryId: service.categoryId,
        title: service.title,
        description: service.description ?? null,
        price: {
          amount: service.priceAmount.toString(),
          currency: service.currency,
        },
        locationType: service.locationType,
        isBookable,
        isActive: service.isActive,
        createdAt: service.createdAt,
      };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        categoryId: z.string().uuid().optional(),
        title: z.string().min(1).max(120).optional(),
        description: z.string().max(2000).optional().nullable(),
        price: priceSchema.optional(),
      }),
    )
    .output(
      z.object({
        id: z.string(),
        categoryId: z.string(),
        title: z.string(),
        description: z.string().nullable(),
        price: priceSchema,
        locationType: locationTypeSchema,
        isBookable: z.boolean(),
        isActive: z.boolean(),
        updatedAt: z.date().nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const provider = await db.query.Provider.findFirst({
        where: (table, { eq }) => eq(table.userId, ctx.session.user.id),
      });

      if (!provider) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Provider profile required",
        });
      }

      // Verify service belongs to provider
      const existingService = await db.query.Service.findFirst({
        where: (table, { and, eq }) =>
          and(eq(table.id, input.id), eq(table.providerId, provider.id)),
      });

      if (!existingService) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Service not found",
        });
      }

      // If changing category, verify it exists and is active
      const newCategoryId = input.categoryId;
      if (newCategoryId && newCategoryId !== existingService.categoryId) {
        const category = await db.query.ServiceCategory.findFirst({
          where: (table, { eq }) => eq(table.id, newCategoryId),
        });

        if (!category || !category.isActive) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Service category not found",
          });
        }
      }

      const updateData: Partial<typeof existingService> = {};
      if (input.categoryId !== undefined) updateData.categoryId = input.categoryId;
      if (input.title !== undefined) updateData.title = input.title;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.price !== undefined) {
        updateData.priceAmount = input.price.amount;
        updateData.currency = input.price.currency;
      }

      const [updatedService] = await db
        .update(Service)
        .set(updateData)
        .where(eq(Service.id, input.id))
        .returning();

      if (!updatedService) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update service",
        });
      }

      const [allowedStatusRows, providerHasSchedule] = await Promise.all([
        db
          .select({ legalStatus: ServiceCategoryLegalStatus.legalStatus })
          .from(ServiceCategoryLegalStatus)
          .where(eq(ServiceCategoryLegalStatus.categoryId, updatedService.categoryId)),
        getProvidersWithSchedule([provider.id]),
      ]);

      const allowedLegalStatuses = resolveAllowedLegalStatuses(allowedStatusRows);
      const isBookable =
        provider.verificationStatus === "verified" &&
        isLegalStatusAllowed(provider.legalStatus, allowedLegalStatuses) &&
        providerHasSchedule.has(provider.id);

      return {
        id: updatedService.id,
        categoryId: updatedService.categoryId,
        title: updatedService.title,
        description: updatedService.description ?? null,
        price: {
          amount: updatedService.priceAmount,
          currency: updatedService.currency,
        },
        locationType: updatedService.locationType,
        isBookable,
        isActive: updatedService.isActive,
        updatedAt: updatedService.updatedAt,
      };
    }),

  toggleActive: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ id: z.string(), isActive: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const provider = await db.query.Provider.findFirst({
        where: (table, { eq }) => eq(table.userId, ctx.session.user.id),
      });

      if (!provider) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Provider profile required",
        });
      }

      // Verify service belongs to provider
      const existingService = await db.query.Service.findFirst({
        where: (table, { and, eq }) =>
          and(eq(table.id, input.id), eq(table.providerId, provider.id)),
      });

      if (!existingService) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Service not found",
        });
      }

      // Prevent deactivating a service with active bookings
      if (existingService.isActive) {
        const activeBookings = await db.query.Booking.findMany({
          where: (table, { eq }) => eq(table.serviceId, input.id),
        });

        const hasActiveBookings = activeBookings.some(
          (b) => b.status === "pending" || b.status === "confirmed",
        );

        if (hasActiveBookings) {
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Cannot deactivate a service with active bookings. Cancel or complete them first.",
          });
        }
      }

      const [updatedService] = await db
        .update(Service)
        .set({ isActive: !existingService.isActive })
        .where(eq(Service.id, input.id))
        .returning();

      if (!updatedService) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to toggle service status",
        });
      }

      return {
        id: updatedService.id,
        isActive: updatedService.isActive,
      };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const provider = await db.query.Provider.findFirst({
        where: (table, { eq }) => eq(table.userId, ctx.session.user.id),
      });

      if (!provider) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Provider profile required",
        });
      }

      // Verify service belongs to provider
      const existingService = await db.query.Service.findFirst({
        where: (table, { and, eq }) =>
          and(eq(table.id, input.id), eq(table.providerId, provider.id)),
      });

      if (!existingService) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Service not found",
        });
      }

      // Check for active bookings before allowing delete
      const activeBookings = await db.query.Booking.findMany({
        where: (table, { and, eq }) =>
          and(eq(table.serviceId, input.id)),
      });

      const hasActiveBookings = activeBookings.some(
        (b) => b.status === "pending" || b.status === "confirmed",
      );

      if (hasActiveBookings) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Cannot delete a service with active bookings. Cancel or complete them first.",
        });
      }

      await db.delete(Service).where(eq(Service.id, input.id));

      return { success: true };
    }),

  getMineById: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(
      z
        .object({
          id: z.string(),
          categoryId: z.string(),
          categoryName: z.string(),
          categorySlug: z.string(),
          title: z.string(),
          description: z.string().nullable(),
          price: priceSchema,
          locationType: locationTypeSchema,
          isActive: z.boolean(),
          isBookable: z.boolean(),
          createdAt: z.date(),
          updatedAt: z.date().nullable(),
        })
        .nullable(),
    )
    .query(async ({ ctx, input }) => {
      const provider = await db.query.Provider.findFirst({
        where: (table, { eq }) => eq(table.userId, ctx.session.user.id),
      });

      if (!provider) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Provider profile required",
        });
      }

      const rows = await db
        .select({
          id: Service.id,
          categoryId: ServiceCategory.id,
          categorySlug: ServiceCategory.slug,
          categoryNameTranslations: ServiceCategory.nameTranslations,
          title: Service.title,
          description: Service.description,
          priceAmount: Service.priceAmount,
          currency: Service.currency,
          locationType: Service.locationType,
          isActive: Service.isActive,
          createdAt: Service.createdAt,
          updatedAt: Service.updatedAt,
        })
        .from(Service)
        .innerJoin(ServiceCategory, eq(Service.categoryId, ServiceCategory.id))
        .where(and(eq(Service.id, input.id), eq(Service.providerId, provider.id)))
        .limit(1);

      const row = rows[0];
      if (!row) {
        return null;
      }

      const [allowedStatusRows, providerHasSchedule] = await Promise.all([
        db
          .select({ legalStatus: ServiceCategoryLegalStatus.legalStatus })
          .from(ServiceCategoryLegalStatus)
          .where(eq(ServiceCategoryLegalStatus.categoryId, row.categoryId)),
        getProvidersWithSchedule([provider.id]),
      ]);

      const allowedLegalStatuses = resolveAllowedLegalStatuses(allowedStatusRows);
      const nameTranslations = row.categoryNameTranslations as ServiceCategoryTranslations;
      const categoryName =
        nameTranslations[ctx.locale as keyof ServiceCategoryTranslations] ?? nameTranslations.en;

      const isBookable =
        provider.verificationStatus === "verified" &&
        isLegalStatusAllowed(provider.legalStatus, allowedLegalStatuses) &&
        providerHasSchedule.has(provider.id);

      return {
        id: row.id,
        categoryId: row.categoryId,
        categoryName,
        categorySlug: row.categorySlug,
        title: row.title,
        description: row.description ?? null,
        price: {
          amount: row.priceAmount,
          currency: row.currency,
        },
        locationType: row.locationType,
        isActive: row.isActive,
        isBookable,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    }),

  listMine: protectedProcedure
    .output(
      z.array(
        z.object({
          id: z.string(),
          categoryId: z.string(),
          categoryName: z.string(),
          categorySlug: z.string(),
          title: z.string(),
          description: z.string().nullable(),
          price: priceSchema,
          locationType: locationTypeSchema,
          isActive: z.boolean(),
          isBookable: z.boolean(),
          createdAt: z.date(),
          updatedAt: z.date().nullable(),
        }),
      ),
    )
    .query(async ({ ctx }) => {
      const provider = await db.query.Provider.findFirst({
        where: (table, { eq }) => eq(table.userId, ctx.session.user.id),
      });

      if (!provider) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Provider profile required",
        });
      }

      const rows = await db
        .select({
          id: Service.id,
          categoryId: ServiceCategory.id,
          categorySlug: ServiceCategory.slug,
          categoryNameTranslations: ServiceCategory.nameTranslations,
          title: Service.title,
          description: Service.description,
          priceAmount: Service.priceAmount,
          currency: Service.currency,
          locationType: Service.locationType,
          isActive: Service.isActive,
          createdAt: Service.createdAt,
          updatedAt: Service.updatedAt,
        })
        .from(Service)
        .innerJoin(ServiceCategory, eq(Service.categoryId, ServiceCategory.id))
        .where(eq(Service.providerId, provider.id))
        .orderBy(desc(Service.isActive), asc(Service.title));

      const categoryIds = Array.from(new Set(rows.map((row) => row.categoryId)));
      const [allowedStatusRows, providerHasSchedule] = await Promise.all([
        categoryIds.length
          ? db
              .select({
                categoryId: ServiceCategoryLegalStatus.categoryId,
                legalStatus: ServiceCategoryLegalStatus.legalStatus,
              })
              .from(ServiceCategoryLegalStatus)
              .where(inArray(ServiceCategoryLegalStatus.categoryId, categoryIds))
          : Promise.resolve([]),
        getProvidersWithSchedule([provider.id]),
      ]);

      const allowedByCategory = new Map<string, (typeof legalStatusEnum.enumValues)[number][]>();

      for (const row of allowedStatusRows) {
        const existing = allowedByCategory.get(row.categoryId) ?? [];
        existing.push(row.legalStatus);
        allowedByCategory.set(row.categoryId, existing);
      }

      const hasSchedule = providerHasSchedule.has(provider.id);

      return rows.map((row) => {
        const nameTranslations = row.categoryNameTranslations as ServiceCategoryTranslations;
        const categoryName =
          nameTranslations[ctx.locale as keyof ServiceCategoryTranslations] ?? nameTranslations.en;
        const allowedLegalStatuses =
          allowedByCategory.get(row.categoryId) ?? DEFAULT_ALLOWED_LEGAL_STATUSES;

        const isBookable =
          provider.verificationStatus === "verified" &&
          isLegalStatusAllowed(provider.legalStatus, allowedLegalStatuses) &&
          hasSchedule;

        return {
          id: row.id,
          categoryId: row.categoryId,
          categoryName,
          categorySlug: row.categorySlug,
          title: row.title,
          description: row.description ?? null,
          price: {
            amount: row.priceAmount,
            currency: row.currency,
          },
          currency: row.currency,
          locationType: row.locationType,
          isActive: row.isActive,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
          isBookable,
        };
      });
    }),

  list: publicProcedure
    .input(
      z.object({
        categoryId: z.string().uuid().optional(),
        sortBy: z.enum(["title", "newest", "price_asc", "price_desc"]).optional().default("title"),
        page: z.number().int().min(1).optional().default(1),
        limit: z.number().int().min(1).max(50).optional().default(20),
      }),
    )
    .output(
      z.array(
        z.object({
          id: z.string(),
          providerId: z.string(),
          providerName: z.string(),
          providerAvatarUrl: z.string().nullable(),
          providerPhone: z.string().nullable(),
          providerLegalStatus: legalStatusSchema,
          providerVerificationStatus: verificationStatusSchema,
          categoryId: z.string(),
          categoryName: z.string(),
          categorySlug: z.string(),
          title: z.string(),
          description: z.string().nullable(),
          priceAmount: z.string(),
          currency: z.string(),
          locationType: locationTypeSchema,
          isBookable: z.boolean(),
          createdAt: z.date(),
        }),
      ),
    )
    .query(async ({ ctx, input }) => {
      return listServicesInternal({ ctx, input });
    }),
});

/**
 * Reusable internal function for listing services.
 * Used by both `services.list` and `discovery.getHomeSections`.
 */
export async function listServicesInternal({
  ctx,
  input,
}: {
  ctx: { locale: string };
  input: {
    categoryId?: string;
    sortBy?: "title" | "newest" | "price_asc" | "price_desc";
    page?: number;
    limit?: number;
  };
}) {
  const page = input.page ?? 1;
  const limit = input.limit ?? 20;
  const sortBy = input.sortBy ?? "title";

  // Build where conditions
  const conditions = [
    eq(Service.isActive, true),
    eq(Provider.isActive, true),
    eq(ServiceCategory.isActive, true),
  ];

  if (input.categoryId) {
    conditions.push(eq(Service.categoryId, input.categoryId));
  }

  // Build order by
  const orderByClause = (() => {
    switch (sortBy) {
      case "newest":
        return [desc(Service.createdAt)];
      case "price_asc":
        return [asc(Service.priceAmount)];
      case "price_desc":
        return [desc(Service.priceAmount)];
      case "title":
      default:
        return [desc(Service.isActive), asc(Service.title)];
    }
  })();

  const rows = await db
    .select({
      id: Service.id,
      providerId: Provider.id,
      providerName: Provider.displayName,
      providerAvatarUrl: Provider.avatarUrl,
      providerPhone: Provider.phone,
      providerLegalStatus: Provider.legalStatus,
      providerVerificationStatus: Provider.verificationStatus,
      categoryId: ServiceCategory.id,
      categorySlug: ServiceCategory.slug,
      categoryNameTranslations: ServiceCategory.nameTranslations,
      title: Service.title,
      description: Service.description,
      priceAmount: Service.priceAmount,
      currency: Service.currency,
      locationType: Service.locationType,
      isActive: Service.isActive,
      createdAt: Service.createdAt,
    })
    .from(Service)
    .innerJoin(Provider, eq(Service.providerId, Provider.id))
    .innerJoin(ServiceCategory, eq(Service.categoryId, ServiceCategory.id))
    .where(and(...conditions))
    .orderBy(...orderByClause)
    .limit(limit)
    .offset((page - 1) * limit);

  // Get allowed legal statuses and schedule existence for providers in result
  const categoryIds = [...new Set(rows.map((row) => row.categoryId))];
  const providerIds = [...new Set(rows.map((row) => row.providerId))];

  const [allowedStatusRows, providersWithSchedule] = await Promise.all([
    categoryIds.length
      ? db
          .select({
            categoryId: ServiceCategoryLegalStatus.categoryId,
            legalStatus: ServiceCategoryLegalStatus.legalStatus,
          })
          .from(ServiceCategoryLegalStatus)
          .where(inArray(ServiceCategoryLegalStatus.categoryId, categoryIds))
      : Promise.resolve([]),
    getProvidersWithSchedule(providerIds),
  ]);

  const allowedByCategory = new Map<string, (typeof legalStatusEnum.enumValues)[number][]>();
  for (const row of allowedStatusRows) {
    const existing = allowedByCategory.get(row.categoryId) ?? [];
    existing.push(row.legalStatus);
    allowedByCategory.set(row.categoryId, existing);
  }

  return rows.map((row) => {
    const nameTranslations = row.categoryNameTranslations as ServiceCategoryTranslations;
    const categoryName =
      nameTranslations[ctx.locale as keyof ServiceCategoryTranslations] ?? nameTranslations.en;

    const allowedLegalStatuses =
      allowedByCategory.get(row.categoryId) ?? DEFAULT_ALLOWED_LEGAL_STATUSES;
    const isBookable =
      row.providerVerificationStatus === "verified" &&
      isLegalStatusAllowed(row.providerLegalStatus, allowedLegalStatuses) &&
      providersWithSchedule.has(row.providerId);

    return {
      id: row.id,
      providerId: row.providerId,
      providerName: row.providerName,
      providerAvatarUrl: row.providerAvatarUrl ?? null,
      providerPhone: row.providerPhone ?? null,
      providerLegalStatus: row.providerLegalStatus,
      providerVerificationStatus: row.providerVerificationStatus,
      categoryId: row.categoryId,
      categoryName,
      categorySlug: row.categorySlug,
      title: row.title,
      description: row.description ?? null,
      priceAmount: row.priceAmount,
      currency: row.currency,
      locationType: row.locationType,
      isBookable,
      createdAt: row.createdAt,
    };
  });
}
