import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";
import { AUTH_GOOGLE_ERROR } from "@/constants/auth/auth.constants";
import { isGoogleAuthEnabled } from "@/lib/auth/auth";
import { isEmailEnabled } from "@/services/email/email.service";
import type { AuthPageProps } from "@/types/auth/auth.types";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function SignInPage({ searchParams }: AuthPageProps) {
  const { error } = await searchParams;

  return (
    <AuthForm
      mode="sign-in"
      googleEnabled={isGoogleAuthEnabled}
      resetEnabled={isEmailEnabled}
      initialError={error ? AUTH_GOOGLE_ERROR : null}
    />
  );
}
