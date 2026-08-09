/**
 * One-off script to add provider + services to user account
 * Run with: bun packages/db/add-user-services.ts
 */
import { db } from "./src";
import { Provider, Service, ServiceCategory, user } from "./src/schema";
import { eq } from "drizzle-orm";

async function addUserServices() {
  console.log("🔍 Finding user...");

  // Find user by email pattern (Telegram login)
  const targetUser = await db.query.user.findFirst({
    where: (table, { like }) => like(table.email, "%@t.me"),
  });

  if (!targetUser) {
    console.log("❌ No Telegram user found. Looking for any user...");
    const anyUser = await db.query.user.findFirst();
    if (!anyUser) {
      console.log("❌ No users in database");
      process.exit(1);
    }
    console.log(`Found user: ${anyUser.name} (${anyUser.email})`);
  } else {
    console.log(`Found user: ${targetUser.name} (${targetUser.email})`);
  }

  const userId = targetUser?.id;
  if (!userId) {
    process.exit(1);
  }

  // Check if provider already exists
  let provider = await db.query.Provider.findFirst({
    where: eq(Provider.userId, userId),
  });

  if (!provider) {
    console.log("Creating provider profile...");
    [provider] = await db
      .insert(Provider)
      .values({
        userId,
        displayName: targetUser.name,
        bio: "Mobile app developer and tech enthusiast. Offering software development and consulting services.",
        legalStatus: "individual_entrepreneur",
        verificationStatus: "verified",
        isActive: true,
      })
      .returning();
  } else {
    console.log("Provider profile already exists");
  }

  // Get categories
  const categories = await db.query.ServiceCategory.findMany();
  const categoryMap = new Map(categories.map((c) => [c.slug, c.id]));

  const handymanId = categoryMap.get("handyman");
  const cleaningId = categoryMap.get("cleaning");

  if (!handymanId || !cleaningId) {
    console.log("❌ Categories not found");
    process.exit(1);
  }

  // Add services
  console.log("Adding services...");

  const services = [
    {
      providerId: provider.id,
      categoryId: handymanId,
      title: "Smart Home Setup",
      description: "Installation and configuration of smart home devices - lights, thermostats, cameras, and more.",
      priceAmount: "250000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    {
      providerId: provider.id,
      categoryId: handymanId,
      title: "Computer & Network Setup",
      description: "PC setup, WiFi optimization, printer installation, and home network configuration.",
      priceAmount: "150000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    {
      providerId: provider.id,
      categoryId: cleaningId,
      title: "Tech Equipment Cleaning",
      description: "Professional cleaning of computers, keyboards, monitors, and other tech equipment.",
      priceAmount: "80000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
  ];

  for (const s of services) {
    await db.insert(Service).values(s).onConflictDoNothing();
  }

  const totalServices = await db.query.Service.findMany({
    where: eq(Service.providerId, provider.id),
  });

  console.log(`✅ Done! Provider has ${totalServices.length} services`);
  process.exit(0);
}

addUserServices().catch((err) => {
  console.error("❌ Failed:", err);
  process.exit(1);
});
