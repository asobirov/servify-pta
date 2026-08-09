import { protectedProcedure, publicProcedure, router } from "../trpc";

import { availabilityRouter } from "./availability";
import { bookingsRouter } from "./bookings";
import { discoveryRouter } from "./discovery";
import { providerRouter } from "./providers";
import { servicesRouter } from "./services";
import { usersRouter } from "./users";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => {
    return "OK";
  }),
  privateData: protectedProcedure.query(({ ctx }) => {
    return {
      message: "This is private",
      user: ctx.session.user,
    };
  }),
  availability: availabilityRouter,
  bookings: bookingsRouter,
  discovery: discoveryRouter,
  providers: providerRouter,
  services: servicesRouter,
  users: usersRouter,
});
export type AppRouter = typeof appRouter;
