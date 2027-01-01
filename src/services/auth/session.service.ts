import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { AUTH_ROUTES } from "@/constants/auth/auth.constants";
import { auth } from "@/lib/auth/auth";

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
