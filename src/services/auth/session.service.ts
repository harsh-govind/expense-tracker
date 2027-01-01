import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { AUTH_ROUTES } from "@/constants/auth/auth.constants";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/database/prisma";

export const getCurrentSession = cache(async () => {
  return auth.api.getSession({
    headers: await headers(),
  });
});

export async function requireUser() {
  const session = await getCurrentSession();

  if (!session) {
    redirect(AUTH_ROUTES.signIn);
  }

  return session.user;
}

export async function getSignInMethods(userId: string) {
  const accounts = await prisma.account.findMany({
    where: { userId },
    select: { providerId: true },
  });
  const providers = accounts.map(({ providerId }) => providerId);

  return {
    google: providers.includes("google"),
    password: providers.includes("credential"),
  };
}
