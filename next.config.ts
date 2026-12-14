import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prisma 7 ships a generated client in src/generated; keep it out of the bundle graph
  // by treating it as an external package for server components.
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg"],
};

export default nextConfig;
