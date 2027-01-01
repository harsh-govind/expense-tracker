import type { Metadata } from "next";
import Link from "next/link";

import { AuthPanel } from "@/components/auth/auth-panel";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { buttonClassName } from "@/components/ui/button";
import { AUTH_ROUTES } from "@/constants/auth/auth.constants";
import type { ResetPasswordPageProps } from "@/types/auth/auth.types";

export const metadata: Metadata = {
  title: "Choose a new password",
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const { token } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      {typeof token === "string" && token ? (
        <AuthPanel
          title="Choose a new password"
          description="You'll be signed out on all your devices."
        >
          <ResetPasswordForm token={token} />
        </AuthPanel>
      ) : (
        <AuthPanel
          title="This link doesn't work"
          description="It has expired or was already used."
        >
          <Link
            href={AUTH_ROUTES.forgotPassword}
            className={`${buttonClassName()} mt-7 w-full`}
          >
            Get a new link
          </Link>
        </AuthPanel>
      )}
    </main>
  );
}
