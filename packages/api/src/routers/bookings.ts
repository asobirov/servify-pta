import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod/v4";

import { db } from "@servify/db";
import {
  Booking,
  Provider,
  ProviderSchedule,
  ProviderScheduleOverride,
  Service,
  bookingStatusEnum,
} from "@servify/db/schema";

import { protectedProcedure, router } from "../trpc";

const bookingStatusSchema = z.enum(bookingStatusEnum.enumValues);
const timeSchema = z.string().regex(/^\d{2}:\d{2}$/, "Time must be HH:MM format");
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD format");

const DAYS_OF_WEEK = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

function getDayOfWeek(dateStr: string): (typeof DAYS_OF_WEEK)[number] {
  const date = new Date(dateStr + "T00:00:00Z");
  const jsDay = date.getUTCDay();
  const idx = jsDay === 0 ? 6 : jsDay - 1;
  return DAYS_OF_WEEK[idx] as (typeof DAYS_OF_WEEK)[number];
}

const bookingOutputSchema = z.object({
  id: z.string(),
  serviceId: z.string(),
  serviceTitle: z.string(),
  providerId: z.string(),
  providerName: z.string(),
  customerId: z.string(),
  scheduledDate: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  status: bookingStatusSchema,
  customerNote: z.string().nullable(),
  providerNote: z.string().nullable(),
  cancelledAt: z.date().nullable(),
  createdAt: z.date(),
});

export const bookingsRouter = router({
  /**
   * Customer creates a booking for a service.
   */
  create: protectedProcedure
    .input(
      z.object({
        serviceId: z.string().uuid(),
        scheduledDate: dateSchema,
        startTime: timeSchema,
        endTime: timeSchema,
        note: z.string().max(1000).optional().nullable(),
      }),
    )
    .output(
      z.object({
        id: z.string(),
        status: bookingStatusSchema,
        scheduledDate: z.string(),
        startTime: z.string(),
        endTime: z.string(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (input.endTime <= input.startTime) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "End time must be after start time",
        });
      }

      // Look up the service and its provider
      const service = await db.query.Service.findFirst({
        where: (table, { eq }) => eq(table.id, input.serviceId),
      });

      if (!service || !service.isActive) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Service not found or inactive",
        });
      }

      const provider = await db.query.Provider.findFirst({
        where: (table, { eq }) => eq(table.id, service.providerId),
      });

      if (!provider || !provider.isActive) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Provider not found or inactive",
        });
      }

      // Prevent provider from booking their own service
      if (provider.userId === ctx.session.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot book your own service",
        });
      }

      // Verify the requested slot falls within the provider's availability
      await verifySlotAvailable(
        provider.id,
        input.scheduledDate,
        input.startTime,
        input.endTime,
      );

      // Check for conflicting bookings
      const conflicts = await db.query.Booking.findMany({
        where: (table, { and, eq }) =>
          and(
            eq(table.providerId, provider.id),
            eq(table.scheduledDate, input.scheduledDate),
          ),
      });

      const hasConflict = conflicts
        .filter((b) => b.status === "pending" || b.status === "confirmed")
        .some(
          (b) => input.startTime < b.endTime && input.endTime > b.startTime,
        );

      if (hasConflict) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This time slot is already booked",
        });
      }

      const [booking] = await db
        .insert(Booking)
        .values({
          serviceId: service.id,
          providerId: provider.id,
          customerId: ctx.session.user.id,
          scheduledDate: input.scheduledDate,
          startTime: input.startTime,
          endTime: input.endTime,
          customerNote: input.note ?? null,
        })
        .returning();

      if (!booking) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create booking",
        });
      }

      return {
        id: booking.id,
        status: booking.status,
        scheduledDate: booking.scheduledDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
      };
    }),

  /**
   * Get a booking by ID. Accessible by both customer and provider.
   */
  getById: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(bookingOutputSchema.nullable())
    .query(async ({ ctx, input }) => {
      const booking = await db.query.Booking.findFirst({
        where: (table, { eq }) => eq(table.id, input.id),
      });

      if (!booking) {
        return null;
      }

      // Verify user is either the customer or the provider
      const provider = await db.query.Provider.findFirst({
        where: (table, { eq }) => eq(table.id, booking.providerId),
      });

      if (
        booking.customerId !== ctx.session.user.id &&
        provider?.userId !== ctx.session.user.id
      ) {
        return null;
      }

      const service = await db.query.Service.findFirst({
        where: (table, { eq }) => eq(table.id, booking.serviceId),
      });

      return {
        id: booking.id,
        serviceId: booking.serviceId,
        serviceTitle: service?.title ?? "Unknown Service",
        providerId: booking.providerId,
        providerName: provider?.displayName ?? "Unknown Provider",
        customerId: booking.customerId,
        scheduledDate: booking.scheduledDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
        status: booking.status,
        customerNote: booking.customerNote,
        providerNote: booking.providerNote,
        cancelledAt: booking.cancelledAt,
        createdAt: booking.createdAt,
      };
    }),

  /**
   * List bookings for the current user as a customer.
   */
  listAsCustomer: protectedProcedure
    .input(
      z.object({
        status: bookingStatusSchema.optional(),
        page: z.number().int().min(1).optional().default(1),
        limit: z.number().int().min(1).max(50).optional().default(20),
      }),
    )
    .output(z.array(bookingOutputSchema))
    .query(async ({ ctx, input }) => {
      const conditions = [eq(Booking.customerId, ctx.session.user.id)];

      if (input.status) {
        conditions.push(eq(Booking.status, input.status));
      }

      const bookings = await db
        .select()
        .from(Booking)
        .where(and(...conditions))
        .orderBy(desc(Booking.createdAt))
        .limit(input.limit)
        .offset((input.page - 1) * input.limit);

      return enrichBookings(bookings);
    }),

  /**
   * List bookings for the current user as a provider.
   */
  listAsProvider: protectedProcedure
    .input(
      z.object({
        status: bookingStatusSchema.optional(),
        page: z.number().int().min(1).optional().default(1),
        limit: z.number().int().min(1).max(50).optional().default(20),
      }),
    )
    .output(z.array(bookingOutputSchema))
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

      const conditions = [eq(Booking.providerId, provider.id)];

      if (input.status) {
        conditions.push(eq(Booking.status, input.status));
      }

      const bookings = await db
        .select()
        .from(Booking)
        .where(and(...conditions))
        .orderBy(desc(Booking.createdAt))
        .limit(input.limit)
        .offset((input.page - 1) * input.limit);

      return enrichBookings(bookings);
    }),

  /**
   * Provider confirms a pending booking.
   */
  confirm: protectedProcedure
    .input(z.object({ id: z.string().uuid(), note: z.string().max(1000).optional().nullable() }))
    .output(z.object({ id: z.string(), status: bookingStatusSchema }))
    .mutation(async ({ ctx, input }) => {
      const { booking, provider } = await requireProviderBooking(ctx.session.user.id, input.id);

      if (booking.status !== "pending") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Cannot confirm a booking with status "${booking.status}"`,
        });
      }

      const [updated] = await db
        .update(Booking)
        .set({
          status: "confirmed",
          providerNote: input.note ?? booking.providerNote,
        })
        .where(eq(Booking.id, input.id))
        .returning();

      return { id: updated!.id, status: updated!.status };
    }),

  /**
   * Provider cancels a booking.
   */
  cancelAsProvider: protectedProcedure
    .input(z.object({ id: z.string().uuid(), note: z.string().max(1000).optional().nullable() }))
    .output(z.object({ id: z.string(), status: bookingStatusSchema }))
    .mutation(async ({ ctx, input }) => {
      const { booking } = await requireProviderBooking(ctx.session.user.id, input.id);

      if (booking.status === "cancelled_by_customer" || booking.status === "cancelled_by_provider") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Booking is already cancelled",
        });
      }

      if (booking.status === "completed") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot cancel a completed booking",
        });
      }

      const [updated] = await db
        .update(Booking)
        .set({
          status: "cancelled_by_provider",
          providerNote: input.note ?? booking.providerNote,
          cancelledAt: new Date(),
        })
        .where(eq(Booking.id, input.id))
        .returning();

      return { id: updated!.id, status: updated!.status };
    }),

  /**
   * Customer cancels their own booking.
   */
  cancelAsCustomer: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ id: z.string(), status: bookingStatusSchema }))
    .mutation(async ({ ctx, input }) => {
      const booking = await db.query.Booking.findFirst({
        where: (table, { and, eq }) =>
          and(eq(table.id, input.id), eq(table.customerId, ctx.session.user.id)),
      });

      if (!booking) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Booking not found",
        });
      }

      if (booking.status === "cancelled_by_customer" || booking.status === "cancelled_by_provider") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Booking is already cancelled",
        });
      }

      if (booking.status === "completed") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot cancel a completed booking",
        });
      }

      const [updated] = await db
        .update(Booking)
        .set({
          status: "cancelled_by_customer",
          cancelledAt: new Date(),
        })
        .where(eq(Booking.id, input.id))
        .returning();

      return { id: updated!.id, status: updated!.status };
    }),

  /**
   * Provider marks a booking as completed.
   */
  complete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ id: z.string(), status: bookingStatusSchema }))
    .mutation(async ({ ctx, input }) => {
      const { booking } = await requireProviderBooking(ctx.session.user.id, input.id);

      if (booking.status !== "confirmed") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Cannot complete a booking with status "${booking.status}"`,
        });
      }

      const [updated] = await db
        .update(Booking)
        .set({ status: "completed" })
        .where(eq(Booking.id, input.id))
        .returning();

      return { id: updated!.id, status: updated!.status };
    }),

  /**
   * Provider marks a booking as no-show.
   */
  markNoShow: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ id: z.string(), status: bookingStatusSchema }))
    .mutation(async ({ ctx, input }) => {
      const { booking } = await requireProviderBooking(ctx.session.user.id, input.id);

      if (booking.status !== "confirmed") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Cannot mark no-show for a booking with status "${booking.status}"`,
        });
      }

      const [updated] = await db
        .update(Booking)
        .set({ status: "no_show" })
        .where(eq(Booking.id, input.id))
        .returning();

      return { id: updated!.id, status: updated!.status };
    }),
});

// ---------- Helpers ----------

async function requireProviderBooking(userId: string, bookingId: string) {
  const provider = await db.query.Provider.findFirst({
    where: (table, { eq }) => eq(table.userId, userId),
  });

  if (!provider) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Provider profile required",
    });
  }

  const booking = await db.query.Booking.findFirst({
    where: (table, { and, eq }) =>
      and(eq(table.id, bookingId), eq(table.providerId, provider.id)),
  });

  if (!booking) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Booking not found",
    });
  }

  return { booking, provider };
}

async function enrichBookings(bookings: (typeof Booking.$inferSelect)[]) {
  if (bookings.length === 0) return [];

  // Batch-fetch services and providers
  const serviceIds = [...new Set(bookings.map((b) => b.serviceId))];
  const providerIds = [...new Set(bookings.map((b) => b.providerId))];

  const [services, providers] = await Promise.all([
    db.query.Service.findMany({
      where: (table, { inArray }) => inArray(table.id, serviceIds),
    }),
    db.query.Provider.findMany({
      where: (table, { inArray }) => inArray(table.id, providerIds),
    }),
  ]);

  const serviceMap = new Map(services.map((s) => [s.id, s]));
  const providerMap = new Map(providers.map((p) => [p.id, p]));

  return bookings.map((booking) => ({
    id: booking.id,
    serviceId: booking.serviceId,
    serviceTitle: serviceMap.get(booking.serviceId)?.title ?? "Unknown Service",
    providerId: booking.providerId,
    providerName: providerMap.get(booking.providerId)?.displayName ?? "Unknown Provider",
    customerId: booking.customerId,
    scheduledDate: booking.scheduledDate,
    startTime: booking.startTime,
    endTime: booking.endTime,
    status: booking.status,
    customerNote: booking.customerNote,
    providerNote: booking.providerNote,
    cancelledAt: booking.cancelledAt,
    createdAt: booking.createdAt,
  }));
}

/**
 * Verify a requested time slot is within the provider's availability
 * (weekly schedule or override) and not already booked.
 */
async function verifySlotAvailable(
  providerId: string,
  date: string,
  startTime: string,
  endTime: string,
) {
  const dayOfWeek = getDayOfWeek(date);

  // Check overrides first
  const overrides = await db
    .select()
    .from(ProviderScheduleOverride)
    .where(
      and(
        eq(ProviderScheduleOverride.providerId, providerId),
        eq(ProviderScheduleOverride.date, date),
      ),
    );

  let availableSlots: { startTime: string; endTime: string }[];

  const override = overrides[0];
  if (override) {
    if (!override.isAvailable) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Provider is not available on this date",
      });
    }
    if (override.startTime && override.endTime) {
      availableSlots = [{ startTime: override.startTime, endTime: override.endTime }];
    } else {
      availableSlots = await getWeeklySlots(providerId, dayOfWeek);
    }
  } else {
    availableSlots = await getWeeklySlots(providerId, dayOfWeek);
  }

  if (availableSlots.length === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Provider has no availability on this day",
    });
  }

  // Verify the requested time falls within at least one available slot
  const fitsInSlot = availableSlots.some(
    (slot) => startTime >= slot.startTime && endTime <= slot.endTime,
  );

  if (!fitsInSlot) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Requested time is outside the provider's available hours",
    });
  }
}

async function getWeeklySlots(
  providerId: string,
  dayOfWeek: (typeof DAYS_OF_WEEK)[number],
) {
  const slots = await db
    .select({
      startTime: ProviderSchedule.startTime,
      endTime: ProviderSchedule.endTime,
    })
    .from(ProviderSchedule)
    .where(
      and(
        eq(ProviderSchedule.providerId, providerId),
        eq(ProviderSchedule.dayOfWeek, dayOfWeek),
      ),
    );

  return slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
}
