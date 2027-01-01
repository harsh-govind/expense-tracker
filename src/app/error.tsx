"use client";

import { Button } from "@/components/ui/button";
import type { AppErrorProps } from "@/types/layout/layout.types";

export default function AppError({ reset }: AppErrorProps) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 px-6 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
