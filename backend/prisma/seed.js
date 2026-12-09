import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../src/config/prisma.js";

const categories = [
  "Fruits & Vegetables",
  "Groceries",
  "Snacks & Beverages",
  "Dairy Products",
  "Household Essentials",
  "Personal Care",
  "Bakery Items",
  "Special Deals",
];

try {
  const result = await prisma.category.createMany({
    data: categories.map((name) => ({ name })),
    skipDuplicates: true,
  });
  console.log(`Seeded ${result.count} categories.`);

  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || "StockNest Admin";

  if (email || password) {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || typeof password !== "string" || password.length < 8) {
      throw new Error("Provide a valid SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of at least 8 characters.");
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.role !== "ADMIN") {
      throw new Error("SEED_ADMIN_EMAIL is already used by a non-admin account.");
    }
    if (!existing) {
      await prisma.user.create({
        data: {
          name,
          email,
          password: await bcrypt.hash(password, 12),
          role: "ADMIN",
        },
      });
      console.log("Created the initial admin account.");
    }
  }
} finally {
  await prisma.$disconnect();
}
