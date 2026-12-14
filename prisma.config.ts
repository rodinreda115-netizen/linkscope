// prisma.config.ts — Prisma 7 moved the connection URL out of schema.prisma.
// The CLI (migrate, studio, db push) reads it from here.
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Direct (non-pooled) connection: Neon host WITHOUT "-pooler".
    url: env("DIRECT_URL"),
  },
});
