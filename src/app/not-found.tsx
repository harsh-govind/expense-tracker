import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";
import { APP_ROUTES } from "@/constants/app/app.constants";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 px-6 text-center">
      <h1 className="text-xl font-semibold">This page doesn&apos;t exist</h1>
      <Link href={APP_ROUTES.home} className={buttonClassName()}>
        Go home
      </Link>
    </main>
  );
}
