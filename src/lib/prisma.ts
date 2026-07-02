import { PrismaClient } from "@/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

// Singleton: evita crear múltiples instancias de Prisma en desarrollo (hot reload).
const globalForPrisma = globalThis as unknown as {
  prisma?: InstanceType<typeof PrismaClient>;
};

// Prisma 7 usa driver adapters; en producción/nube: Neon (Postgres serverless).
// La app usa la conexión POOLED (DATABASE_URL). Las migraciones usan DIRECT_URL (prisma.config.ts).
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaNeon({
      connectionString: process.env.DATABASE_URL,
    }),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
