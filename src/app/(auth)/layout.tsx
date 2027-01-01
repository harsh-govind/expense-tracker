import { redirect } from "next/navigation";

import { APP_ROUTES } from "@/constants/app/app.constants";
import { getCurrentSession } from "@/services/auth/session.service";
import type { AppLayoutProps } from "@/types/layout/layout.types";

export default async function AuthLayout({ children }: AppLayoutProps) {
  if (await getCurrentSession()) {
    redirect(APP_ROUTES.home);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      {children}
    </main>
  );
}
