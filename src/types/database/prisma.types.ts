import type { PrismaClient } from "@/generated/prisma/client";

export type PrismaGlobal = typeof globalThis & {
  prisma?: PrismaClient;
};
