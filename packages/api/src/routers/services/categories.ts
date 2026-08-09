import type { ServiceCategoryTranslations } from "@servify/db/schema";

import { db } from "@servify/db";
import { z } from "zod/v4";

import { publicProcedure, router } from "../../trpc";

export const categoriesRouter = router({
  getCategories: publicProcedure
    .input(
      z.object({
        page: z.number().optional().default(1),
        limit: z.number().max(100).optional().default(30),
      }),
    )
    .output(
      z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          slug: z.string(),
          isActive: z.boolean(),
        }),
      ),
    )
    .query(async ({ input, ctx: { locale } }) => {
      try {
        const categories = await db.query.ServiceCategory.findMany({
          columns: {
            id: true,
            nameTranslations: true,
            slug: true,
            isActive: true,
          },
          limit: input.limit,
          offset: (input.page - 1) * input.limit,
          orderBy: (c, { asc, desc }) => [desc(c.isActive), asc(c.slug)],
        });

        const localizedCategories = categories.map((category) => ({
          id: category.id,
          name:
            category.nameTranslations[locale as keyof ServiceCategoryTranslations] ??
            category.nameTranslations.en,
          slug: category.slug,
          isActive: category.isActive,
        }));

        return localizedCategories;
      } catch (error) {
        console.error(error);
        return [];
      }
    }),
});
