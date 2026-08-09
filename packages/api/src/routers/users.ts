import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";

import { db } from "@servify/db";
import { user } from "@servify/db/schema";

import { protectedProcedure, router } from "../trpc";

const userProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
  username: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const usersRouter = router({
  getProfile: protectedProcedure.output(userProfileSchema).query(async ({ ctx }) => {
    const userRecord = await db.query.user.findFirst({
      where: (table, { eq }) => eq(table.id, ctx.session.user.id),
    });

    if (!userRecord) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "User not found",
      });
    }

    return {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      image: userRecord.image,
      username: userRecord.username,
      createdAt: userRecord.createdAt,
      updatedAt: userRecord.updatedAt,
    };
  }),

  updateProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(120).optional(),
        image: z.string().url().optional().nullable(),
        username: z
          .string()
          .min(3)
          .max(30)
          .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores")
          .optional()
          .nullable(),
      }),
    )
    .output(userProfileSchema)
    .mutation(async ({ ctx, input }) => {
      // Check if username is already taken (if provided)
      if (input.username) {
        const existingUser = await db.query.user.findFirst({
          where: (table, { eq, and, ne }) =>
            and(eq(table.username, input.username!), ne(table.id, ctx.session.user.id)),
        });

        if (existingUser) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Username is already taken",
          });
        }
      }

      const updates: Partial<typeof user.$inferInsert> = {};

      if (input.name !== undefined) {
        updates.name = input.name;
      }

      if (Object.prototype.hasOwnProperty.call(input, "image")) {
        updates.image = input.image ?? null;
      }

      if (Object.prototype.hasOwnProperty.call(input, "username")) {
        updates.username = input.username ?? null;
      }

      if (Object.keys(updates).length === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "No fields to update",
        });
      }

      const [updatedUser] = await db
        .update(user)
        .set(updates)
        .where(eq(user.id, ctx.session.user.id))
        .returning();

      if (!updatedUser) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update user profile",
        });
      }

      return {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        image: updatedUser.image,
        username: updatedUser.username,
        createdAt: updatedUser.createdAt,
        updatedAt: updatedUser.updatedAt,
      };
    }),
});
