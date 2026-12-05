import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/client";

export { PrismaClient };
export type { Prisma } from "../generated/client";

/**
 * Cria o cliente Prisma com o driver `pg`. A URL vem do ambiente (DATABASE_URL) e nunca
 * deve ser registrada em log.
 */
export function createPrismaClient(connectionString: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
