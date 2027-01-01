import type { Metadata } from "next";

import { Logo } from "@/components/brand/logo";
import { APP_ROUTES } from "@/constants/app/app.constants";

export const metadata: Metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-2 px-6 text-center">
      <Logo />
      <h1 className="mt-6 text-xl font-semibold">You&apos;re offline</h1>
      <p className="max-w-xs text-[15px] text-secondary">
        Your data is safe. Connect to the internet to see it or add to it.
      </p>
      <form action={APP_ROUTES.home} className="mt-4">
        <button
          type="submit"
          className="min-h-11 rounded-xl bg-primary px-5 text-[15px] font-medium text-primary-foreground"
        >
          Try again
        </button>
      </form>
    </main>
  );
}
