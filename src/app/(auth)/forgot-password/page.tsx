import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { isEmailEnabled } from "@/services/email/email.service";

export const metadata: Metadata = {
  title: "Forgot password",
};

export default function ForgotPasswordPage() {
  if (!isEmailEnabled) {
    notFound();
  }

  return <ForgotPasswordForm />;
}
