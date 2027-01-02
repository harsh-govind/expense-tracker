import type { Prisma } from "@/generated/prisma/client";

export const NEWEST_FIRST = [
  { date: "desc" },
  { time: { sort: "desc", nulls: "last" } },
  { createdAt: "desc" },
] satisfies Prisma.EntryOrderByWithRelationInput[];

export const OLDEST_FIRST = [
  { date: "asc" },
  { time: { sort: "asc", nulls: "last" } },
  { createdAt: "asc" },
] satisfies Prisma.EntryOrderByWithRelationInput[];
