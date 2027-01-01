"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";

import { buttonClassName } from "@/components/ui/button";
import type { ConfirmDialogProps } from "@/types/ui/ui.types";

export function ConfirmDialog({
  question,
  confirmLabel,
  isOpen,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop forceRender className="backdrop z-60" />
        <AlertDialog.Popup className="popup fixed inset-0 z-60 m-auto grid h-fit w-[calc(100%-2.5rem)] max-w-xs gap-5 rounded-3xl p-5">
          <AlertDialog.Title className="text-center text-base font-semibold text-balance">
            {question}
          </AlertDialog.Title>
          <div className="grid grid-cols-2 gap-2">
            <AlertDialog.Close className={buttonClassName("secondary")}>
              Cancel
            </AlertDialog.Close>
            <AlertDialog.Close
              onClick={onConfirm}
              className={buttonClassName("destructive")}
            >
              {confirmLabel}
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
