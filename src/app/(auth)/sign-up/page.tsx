import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";
import { AUTH_GOOGLE_ERROR } from "@/constants/auth/auth.constants";
import { isGoogleAuthEnabled } from "@/lib/auth/auth";
import type { AuthPageProps } from "@/types/auth/auth.types";

export const metadata: Metadata = {
  title: "Create account",
};

export default async function SignUpPage({ searchParams }: AuthPageProps) {
  const { error } = await searchParams;

  return (
    <AuthForm
      mode="sign-up"
      googleEnabled={isGoogleAuthEnabled}
      initialError={error ? AUTH_GOOGLE_ERROR : null}
    />
  );
}
