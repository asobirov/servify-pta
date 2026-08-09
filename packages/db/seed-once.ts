/**
 * One-off seed script - run with: bun packages/db/seed-once.ts
 * Delete this file after running.
 */
import { db } from "./src";
import { ServiceCategory, ServiceCategoryLegalStatus, Provider, Service, user } from "./src/schema";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("🌱 Seeding database...");

  // 1. Create service categories
  console.log("Creating service categories...");

  const categoriesToSeed = [
    {
      slug: "cleaning",
      nameTranslations: {
        en: "Cleaning",
        uz: "Tozalash",
        ru: "Уборка",
      },
    },
    {
      slug: "plumbing",
      nameTranslations: {
        en: "Plumbing",
        uz: "Santexnika",
        ru: "Сантехника",
      },
    },
    {
      slug: "electrical",
      nameTranslations: {
        en: "Electrical",
        uz: "Elektrik",
        ru: "Электрика",
      },
    },
    {
      slug: "hvac",
      nameTranslations: {
        en: "HVAC",
        uz: "Konditsioner",
        ru: "Кондиционирование",
      },
    },
    {
      slug: "carpentry",
      nameTranslations: {
        en: "Carpentry",
        uz: "Duradgorlik",
        ru: "Столярные работы",
      },
    },
    {
      slug: "painting",
      nameTranslations: {
        en: "Painting",
        uz: "Bo'yoqchilik",
        ru: "Покраска",
      },
    },
    {
      slug: "landscaping",
      nameTranslations: {
        en: "Landscaping",
        uz: "Bog'bonchilik",
        ru: "Ландшафтный дизайн",
      },
    },
    {
      slug: "moving",
      nameTranslations: {
        en: "Moving & Delivery",
        uz: "Ko'chirish va yetkazib berish",
        ru: "Переезд и доставка",
      },
    },
    {
      slug: "pest-control",
      nameTranslations: {
        en: "Pest Control",
        uz: "Zararkunandalar bilan kurash",
        ru: "Борьба с вредителями",
      },
    },
    {
      slug: "appliance-repair",
      nameTranslations: {
        en: "Appliance Repair",
        uz: "Jihozlar ta'mirlash",
        ru: "Ремонт бытовой техники",
      },
    },
    {
      slug: "locksmith",
      nameTranslations: {
        en: "Locksmith",
        uz: "Qulfchi",
        ru: "Слесарь",
      },
    },
    {
      slug: "welding",
      nameTranslations: {
        en: "Welding",
        uz: "Payvandlash",
        ru: "Сварочные работы",
      },
    },
    {
      slug: "roofing",
      nameTranslations: {
        en: "Roofing",
        uz: "Tom yopish",
        ru: "Кровельные работы",
      },
    },
    {
      slug: "flooring",
      nameTranslations: {
        en: "Flooring",
        uz: "Pol yopish",
        ru: "Напольные покрытия",
      },
    },
    {
      slug: "auto-repair",
      nameTranslations: {
        en: "Auto Repair",
        uz: "Avto ta'mirlash",
        ru: "Ремонт автомобилей",
      },
    },
    {
      slug: "beauty",
      nameTranslations: {
        en: "Beauty & Personal Care",
        uz: "Go'zallik xizmatlari",
        ru: "Красота и уход",
      },
    },
    {
      slug: "tutoring",
      nameTranslations: {
        en: "Tutoring",
        uz: "Dars berish",
        ru: "Репетиторство",
      },
    },
    {
      slug: "photography",
      nameTranslations: {
        en: "Photography",
        uz: "Fotografiya",
        ru: "Фотография",
      },
    },
    {
      slug: "catering",
      nameTranslations: {
        en: "Catering",
        uz: "Ovqat tayyorlash",
        ru: "Кейтеринг",
      },
    },
    {
      slug: "pet-care",
      nameTranslations: {
        en: "Pet Care",
        uz: "Uy hayvonlari parvarishi",
        ru: "Уход за животными",
      },
    },
  ];

  for (const category of categoriesToSeed) {
    await db
      .insert(ServiceCategory)
      .values({
        ...category,
        isActive: true,
      })
      .onConflictDoNothing({ target: ServiceCategory.slug });
  }

  const [cleaningCategory] = await db.query.ServiceCategory.findMany({
    where: (c, { eq }) => eq(c.slug, "cleaning"),
  });

  const [handymanCategory] = await db.query.ServiceCategory.findMany({
    where: (c, { eq }) => eq(c.slug, "handyman"),
  });

  const [plumbingCategory] = await db.query.ServiceCategory.findMany({
    where: (c, { eq }) => eq(c.slug, "plumbing"),
  });

  // Get category IDs (in case they already existed)
  const categories = await db.query.ServiceCategory.findMany();
  const categoryMap = new Map(categories.map((c) => [c.slug, c.id]));

  console.log(`Found/created ${categories.length} categories`);

  // 2. Set allowed legal statuses for categories
  const cleaningId = categoryMap.get("cleaning");
  const handymanId = categoryMap.get("handyman");
  const plumbingId = categoryMap.get("plumbing");

  if (cleaningId) {
    await db
      .insert(ServiceCategoryLegalStatus)
      .values([
        { categoryId: cleaningId, legalStatus: "self_employed" },
        { categoryId: cleaningId, legalStatus: "individual_entrepreneur" },
        { categoryId: cleaningId, legalStatus: "legal_entity" },
      ])
      .onConflictDoNothing();
  }

  if (handymanId) {
    await db
      .insert(ServiceCategoryLegalStatus)
      .values([
        { categoryId: handymanId, legalStatus: "self_employed" },
        { categoryId: handymanId, legalStatus: "individual_entrepreneur" },
        { categoryId: handymanId, legalStatus: "legal_entity" },
      ])
      .onConflictDoNothing();
  }

  if (plumbingId) {
    await db
      .insert(ServiceCategoryLegalStatus)
      .values([
        { categoryId: plumbingId, legalStatus: "individual_entrepreneur" },
        { categoryId: plumbingId, legalStatus: "legal_entity" },
      ])
      .onConflictDoNothing();
  }

  // 3. Create test users
  console.log("Creating test users...");

  const testUsers = [
    { id: "test-user-1", name: "Aziz Karimov", email: "aziz@test.local" },
    { id: "test-user-2", name: "Nodira Yusupova", email: "nodira@test.local" },
    { id: "test-user-3", name: "Rustam Tursunov", email: "rustam@test.local" },
  ];

  for (const u of testUsers) {
    await db
      .insert(user)
      .values({
        id: u.id,
        name: u.name,
        email: u.email,
        emailVerified: true,
      })
      .onConflictDoNothing({ target: user.id });
  }

  // 4. Create provider profiles
  console.log("Creating providers...");

  const providers = [
    {
      userId: "test-user-1",
      displayName: "Aziz Karimov",
      bio: "Professional cleaner with 5 years of experience. Specializing in residential and office cleaning.",
      phone: "+998901234567",
      legalStatus: "individual_entrepreneur" as const,
      verificationStatus: "verified" as const,
    },
    {
      userId: "test-user-2",
      displayName: "Nodira Yusupova",
      bio: "Expert handyman services. Furniture assembly, minor repairs, and home improvements.",
      phone: "+998907654321",
      legalStatus: "self_employed" as const,
      verificationStatus: "verified" as const,
    },
    {
      userId: "test-user-3",
      displayName: "Rustam Tursunov",
      bio: "Licensed plumber with 10 years of experience. All types of plumbing work.",
      phone: "+998909876543",
      legalStatus: "individual_entrepreneur" as const,
      verificationStatus: "verified" as const,
    },
  ];

  const providerIds: string[] = [];
  for (const p of providers) {
    const [provider] = await db
      .insert(Provider)
      .values(p)
      .onConflictDoNothing({ target: Provider.userId })
      .returning();

    if (provider) {
      providerIds.push(provider.id);
    } else {
      // Get existing provider
      const existing = await db.query.Provider.findFirst({
        where: eq(Provider.userId, p.userId),
      });
      if (existing) providerIds.push(existing.id);
    }
  }

  console.log(`Created/found ${providerIds.length} providers`);

  // 5. Create services
  console.log("Creating services...");

  const services = [
    // Cleaning services by Aziz
    {
      providerId: providerIds[0],
      categoryId: cleaningId!,
      title: "House Cleaning",
      description: "Complete house cleaning including dusting, vacuuming, mopping, and bathroom sanitization.",
      priceAmount: "150000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    {
      providerId: providerIds[0],
      categoryId: cleaningId!,
      title: "Deep Cleaning",
      description: "Thorough deep cleaning service. Includes appliance cleaning, window washing, and carpet shampooing.",
      priceAmount: "350000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    {
      providerId: providerIds[0],
      categoryId: cleaningId!,
      title: "Office Cleaning",
      description: "Professional office cleaning. Daily, weekly, or monthly packages available.",
      priceAmount: "200000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    // Handyman services by Nodira
    {
      providerId: providerIds[1],
      categoryId: handymanId!,
      title: "Furniture Assembly",
      description: "Assembly of all types of furniture - beds, wardrobes, desks, shelves, and more.",
      priceAmount: "80000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    {
      providerId: providerIds[1],
      categoryId: handymanId!,
      title: "TV & Shelf Mounting",
      description: "Professional wall mounting for TVs, shelves, mirrors, and artwork.",
      priceAmount: "60000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    {
      providerId: providerIds[1],
      categoryId: handymanId!,
      title: "Minor Home Repairs",
      description: "Fix doors, windows, locks, hinges, and other small household repairs.",
      priceAmount: "50000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    // Plumbing services by Rustam
    {
      providerId: providerIds[2],
      categoryId: plumbingId!,
      title: "Leak Repair",
      description: "Fix leaking pipes, faucets, and toilets. Emergency service available.",
      priceAmount: "100000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    {
      providerId: providerIds[2],
      categoryId: plumbingId!,
      title: "Drain Cleaning",
      description: "Professional drain cleaning and unclogging for sinks, showers, and toilets.",
      priceAmount: "120000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
    {
      providerId: providerIds[2],
      categoryId: plumbingId!,
      title: "Fixture Installation",
      description: "Installation of faucets, toilets, sinks, showers, and water heaters.",
      priceAmount: "180000",
      currency: "UZS",
      locationType: "customer_location" as const,
    },
  ];

  for (const s of services) {
    if (s.providerId && s.categoryId) {
      await db.insert(Service).values(s).onConflictDoNothing();
    }
  }

  // Count final services
  const serviceCount = await db.query.Service.findMany();
  console.log(`Total services in database: ${serviceCount.length}`);

  console.log("✅ Seeding complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
