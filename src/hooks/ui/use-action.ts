"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/types/action/action.types";

export function useAction() {
  const [isPending, startTransition] = useTransition();

  function run(
    action: () => Promise<ActionResult>,
    onDone?: () => void,
    question?: string,
  ) {
    if (question && !window.confirm(question)) {
      return;
    }

    startTransition(async () => {
      try {
        const result = await action();

        if (!result.ok) {
          toast.error(result.error);
          return;
        }

        onDone?.();
      } catch {
        toast.error("Couldn't save. Check your connection and try again.");
      }
    });
  }

  return { isPending, run };
}
