"use client";

import { createElement, useState, useTransition } from "react";
import { toast } from "sonner";

import { MoneyText } from "@/components/money/money";
import type { ActionResult } from "@/types/action/action.types";

export function useAction() {
  const [isPending, startTransition] = useTransition();
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmation, setConfirmation] = useState({
    question: "",
    confirmLabel: "",
    onConfirm: () => {},
  });

  function execute(action: () => Promise<ActionResult>, onDone?: () => void) {
    startTransition(async () => {
      try {
        const result = await action();

        if (!result.ok) {
          toast.error(createElement(MoneyText, { text: result.error }));
          return;
        }

        onDone?.();
      } catch {
        toast.error("Couldn't save. Check your connection and try again.");
      }
    });
  }

  function run(
    action: () => Promise<ActionResult>,
    onDone?: () => void,
    question?: string,
    confirmLabel = "Delete",
  ) {
    if (!question) {
      execute(action, onDone);
      return;
    }

    setConfirmation({
      question,
      confirmLabel,
      onConfirm: () => execute(action, onDone),
    });
    setIsConfirming(true);
  }

  return {
    isPending,
    run,
    confirmation: {
      ...confirmation,
      isOpen: isConfirming,
      onClose: () => setIsConfirming(false),
    },
  };
}
