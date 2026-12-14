import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Prisma 7 has no `url` in schema.prisma: the connection string is passed to the
// client through the pg driver adapter instead.
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

// Next.js reloads modules on every edit in dev; without this cache each reload
// opens a new pool and Neon runs out of connections.
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
