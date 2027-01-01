import "server-only";

import { Prisma } from "@/generated/prisma/client";

export function isDuplicateError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}
