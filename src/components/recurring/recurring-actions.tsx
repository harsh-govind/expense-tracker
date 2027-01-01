"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { useAction } from "@/hooks/ui/use-action";
import {
  pauseRecurringAction,
  removeRecurringAction,
} from "@/lib/recurring/recurring-actions";
import type { RecurringActionsProps } from "@/types/recurring/recurring.types";

export function RecurringActions({ recurring }: RecurringActionsProps) {
  const router = useRouter();
  const { isPending, run, confirmation } = useAction();
  const { id, title, isPaused } = recurring;

  return (
    <div className="grid grid-cols-2 gap-2">
      <Button
        variant="secondary"
        disabled={isPending}
        onClick={() => run(() => pauseRecurringAction(id, !isPaused))}
      >
        {isPaused ? "Resume" : "Pause"}
      </Button>
      <Button
        variant="danger"
        disabled={isPending}
        onClick={() =>
          run(
            () => removeRecurringAction(id),
            () => router.replace(APP_ROUTES.recurring),
            `Stop ${title} from repeating? Entries already added stay.`,
          )
        }
      >
        Delete
      </Button>
      <ConfirmDialog {...confirmation} />
    </div>
  );
}
