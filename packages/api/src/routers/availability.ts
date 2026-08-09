import { TRPCError } from "@trpc/server";
import { and, eq, gte, lte } from "drizzle-orm";

import { z } from "zod/v4";

import { db } from "@servify/db";
import {
  Booking,
  Provider,
  ProviderSchedule,
  ProviderScheduleOverride,
  dayOfWeekEnum,
} from "@servify/db/schema";

import { protectedProcedure, publicProcedure, router } from "../trpc";

const dayOfWeekSchema = z.enum(dayOfWeekEnum.enumValues);
const timeSchema = z.string().regex(/^\d{2}:\d{2}$/, "Time must be HH:MM format");
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD format");

const scheduleSlotSchema = z.object({
  id: z.string(),
  dayOfWeek: dayOfWeekSchema,
  startTime: z.string(),
  endTime: z.string(),
});

const overrideSchema = z.object({
  id: z.string(),
  date: z.string(),
  isAvailable: z.boolean(),
  startTime: z.string().nullable(),
  endTime: z.string().nullable(),
  reason: z.string().nullable(),
});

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
  // getUTCDay: 0=Sunday, 1=Monday, ...
  const jsDay = date.getUTCDay();
  // Convert to our enum: 0=Monday, ..., 6=Sunday
  const idx = jsDay === 0 ? 6 : jsDay - 1;
  return DAYS_OF_WEEK[idx] as (typeof DAYS_OF_WEEK)[number];
}

async function requireProvider(userId: string) {
  const provider = await db.query.Provider.findFirst({
    where: (table, { eq }) => eq(table.userId, userId),
  });

  if (!provider) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Provider profile required",
    });
  }

  return provider;
}

export const availabilityRouter = router({
  /**
   * Get the current provider's full weekly schedule.
   */
  getMySchedule: protectedProcedure
    .output(z.array(scheduleSlotSchema))
    .query(async ({ ctx }) => {
      const provider = await requireProvider(ctx.session.user.id);

      const slots = await db
        .select({
          id: ProviderSchedule.id,
          dayOfWeek: ProviderSchedule.dayOfWeek,
          startTime: ProviderSchedule.startTime,
          endTime: ProviderSchedule.endTime,
        })
        .from(ProviderSchedule)
        .where(eq(ProviderSchedule.providerId, provider.id));

      return slots;
    }),

  /**
   * Set the full weekly schedule. Replaces all existing slots for the provider.
   * Accepts an array of day+time slots.
   */
  setWeeklySchedule: protectedProcedure
    .input(
      z.object({
        slots: z.array(
          z.object({
            dayOfWeek: dayOfWeekSchema,
            startTime: timeSchema,
            endTime: timeSchema,
          }),
        ),
      }),
    )
    .output(z.array(scheduleSlotSchema))
    .mutation(async ({ ctx, input }) => {
      const provider = await requireProvider(ctx.session.user.id);

      // Validate that endTime > startTime for each slot
      for (const slot of input.slots) {
        if (slot.endTime <= slot.startTime) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `End time must be after start time for ${slot.dayOfWeek}: ${slot.startTime}-${slot.endTime}`,
          });
        }
      }

      // Check for overlapping slots on the same day
      const slotsByDay = new Map<string, typeof input.slots>();
      for (const slot of input.slots) {
        const existing = slotsByDay.get(slot.dayOfWeek) ?? [];
        existing.push(slot);
        slotsByDay.set(slot.dayOfWeek, existing);
      }

      for (const [day, daySlots] of slotsByDay) {
        const sorted = daySlots.sort((a, b) => a.startTime.localeCompare(b.startTime));
        for (let i = 1; i < sorted.length; i++) {
          const cur = sorted[i]!;
          const prev = sorted[i - 1]!;
          if (cur.startTime < prev.endTime) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: `Overlapping time slots on ${day}: ${prev.startTime}-${prev.endTime} and ${cur.startTime}-${cur.endTime}`,
            });
          }
        }
      }

      // Delete all existing slots and insert new ones in a transaction
      const result = await db.transaction(async (tx) => {
        await tx
          .delete(ProviderSchedule)
          .where(eq(ProviderSchedule.providerId, provider.id));

        if (input.slots.length === 0) {
          return [];
        }

        const inserted = await tx
          .insert(ProviderSchedule)
          .values(
            input.slots.map((slot) => ({
              providerId: provider.id,
              dayOfWeek: slot.dayOfWeek,
              startTime: slot.startTime,
              endTime: slot.endTime,
            })),
          )
          .returning({
            id: ProviderSchedule.id,
            dayOfWeek: ProviderSchedule.dayOfWeek,
            startTime: ProviderSchedule.startTime,
            endTime: ProviderSchedule.endTime,
          });

        return inserted;
      });

      return result;
    }),

  /**
   * Get the current provider's schedule overrides for a date range.
   */
  getMyOverrides: protectedProcedure
    .input(
      z.object({
        from: dateSchema,
        to: dateSchema,
      }),
    )
    .output(z.array(overrideSchema))
    .query(async ({ ctx, input }) => {
      const provider = await requireProvider(ctx.session.user.id);

      const overrides = await db
        .select({
          id: ProviderScheduleOverride.id,
          date: ProviderScheduleOverride.date,
          isAvailable: ProviderScheduleOverride.isAvailable,
          startTime: ProviderScheduleOverride.startTime,
          endTime: ProviderScheduleOverride.endTime,
          reason: ProviderScheduleOverride.reason,
        })
        .from(ProviderScheduleOverride)
        .where(
          and(
            eq(ProviderScheduleOverride.providerId, provider.id),
            gte(ProviderScheduleOverride.date, input.from),
            lte(ProviderScheduleOverride.date, input.to),
          ),
        );

      return overrides;
    }),

  /**
   * Add or update a schedule override for a specific date.
   */
  upsertOverride: protectedProcedure
    .input(
      z.object({
        date: dateSchema,
        isAvailable: z.boolean(),
        startTime: timeSchema.optional().nullable(),
        endTime: timeSchema.optional().nullable(),
        reason: z.string().max(500).optional().nullable(),
      }),
    )
    .output(overrideSchema)
    .mutation(async ({ ctx, input }) => {
      const provider = await requireProvider(ctx.session.user.id);

      // If marking as available with custom hours, validate times
      if (input.isAvailable && input.startTime && input.endTime) {
        if (input.endTime <= input.startTime) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "End time must be after start time",
          });
        }
      }

      // Check if override already exists for this date (without specific startTime)
      const existing = await db.query.ProviderScheduleOverride.findFirst({
        where: (table, { and, eq }) =>
          and(
            eq(table.providerId, provider.id),
            eq(table.date, input.date),
          ),
      });

      let override;
      if (existing) {
        [override] = await db
          .update(ProviderScheduleOverride)
          .set({
            isAvailable: input.isAvailable,
            startTime: input.startTime ?? null,
            endTime: input.endTime ?? null,
            reason: input.reason ?? null,
          })
          .where(eq(ProviderScheduleOverride.id, existing.id))
          .returning({
            id: ProviderScheduleOverride.id,
            date: ProviderScheduleOverride.date,
            isAvailable: ProviderScheduleOverride.isAvailable,
            startTime: ProviderScheduleOverride.startTime,
            endTime: ProviderScheduleOverride.endTime,
            reason: ProviderScheduleOverride.reason,
          });
      } else {
        [override] = await db
          .insert(ProviderScheduleOverride)
          .values({
            providerId: provider.id,
            date: input.date,
            isAvailable: input.isAvailable,
            startTime: input.startTime ?? null,
            endTime: input.endTime ?? null,
            reason: input.reason ?? null,
          })
          .returning({
            id: ProviderScheduleOverride.id,
            date: ProviderScheduleOverride.date,
            isAvailable: ProviderScheduleOverride.isAvailable,
            startTime: ProviderScheduleOverride.startTime,
            endTime: ProviderScheduleOverride.endTime,
            reason: ProviderScheduleOverride.reason,
          });
      }

      if (!override) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to upsert override",
        });
      }

      return override;
    }),

  /**
   * Remove a schedule override.
   */
  removeOverride: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const provider = await requireProvider(ctx.session.user.id);

      const existing = await db.query.ProviderScheduleOverride.findFirst({
        where: (table, { and, eq }) =>
          and(eq(table.id, input.id), eq(table.providerId, provider.id)),
      });

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Override not found",
        });
      }

      await db
        .delete(ProviderScheduleOverride)
        .where(eq(ProviderScheduleOverride.id, input.id));

      return { success: true };
    }),

  /**
   * Public endpoint: Get available time slots for a provider on a specific date.
   * Takes into account the weekly schedule, overrides, and existing bookings.
   */
  getAvailableSlots: publicProcedure
    .input(
      z.object({
        providerId: z.string().uuid(),
        date: dateSchema,
      }),
    )
    .output(
      z.object({
        date: z.string(),
        isAvailable: z.boolean(),
        slots: z.array(
          z.object({
            startTime: z.string(),
            endTime: z.string(),
          }),
        ),
      }),
    )
    .query(async ({ input }) => {
      const dayOfWeek = getDayOfWeek(input.date);

      // Check for date-specific overrides first
      const overrides = await db
        .select()
        .from(ProviderScheduleOverride)
        .where(
          and(
            eq(ProviderScheduleOverride.providerId, input.providerId),
            eq(ProviderScheduleOverride.date, input.date),
          ),
        );

      let baseSlots: { startTime: string; endTime: string }[];

      const override = overrides[0];
      if (override) {
        // Override takes precedence over weekly schedule
        if (!override.isAvailable) {
          return { date: input.date, isAvailable: false, slots: [] };
        }
        // Use override hours if provided, otherwise fall through to weekly schedule
        if (override.startTime && override.endTime) {
          baseSlots = [{ startTime: override.startTime, endTime: override.endTime }];
        } else {
          // Override says available but no custom hours — use weekly schedule
          baseSlots = await getWeeklySlots(input.providerId, dayOfWeek);
        }
      } else {
        baseSlots = await getWeeklySlots(input.providerId, dayOfWeek);
      }

      if (baseSlots.length === 0) {
        return { date: input.date, isAvailable: false, slots: [] };
      }

      // Get existing active bookings (pending/confirmed) for this provider on this date
      const bookingsOnDate = await db.query.Booking.findMany({
        where: (table, { and, eq }) =>
          and(
            eq(table.providerId, input.providerId),
            eq(table.scheduledDate, input.date),
          ),
      });

      const blockedSlots = bookingsOnDate
        .filter((b) => b.status === "pending" || b.status === "confirmed")
        .map((b) => ({ startTime: b.startTime, endTime: b.endTime }));

      // Remove booked time ranges from available slots
      const availableSlots = subtractBookedSlots(baseSlots, blockedSlots);

      return {
        date: input.date,
        isAvailable: availableSlots.length > 0,
        slots: availableSlots,
      };
    }),
});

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

/**
 * Subtract booked time ranges from available slots.
 * Returns remaining available time ranges.
 */
function subtractBookedSlots(
  available: { startTime: string; endTime: string }[],
  booked: { startTime: string; endTime: string }[],
): { startTime: string; endTime: string }[] {
  if (booked.length === 0) return available;

  let result = [...available];

  for (const booking of booked) {
    const next: { startTime: string; endTime: string }[] = [];

    for (const slot of result) {
      // No overlap — booking is entirely before or after
      if (booking.endTime <= slot.startTime || booking.startTime >= slot.endTime) {
        next.push(slot);
        continue;
      }

      // Part before the booking
      if (booking.startTime > slot.startTime) {
        next.push({ startTime: slot.startTime, endTime: booking.startTime });
      }

      // Part after the booking
      if (booking.endTime < slot.endTime) {
        next.push({ startTime: booking.endTime, endTime: slot.endTime });
      }
    }

    result = next;
  }

  return result;
}
