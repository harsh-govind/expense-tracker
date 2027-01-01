"use client";

import { Dialog } from "@base-ui/react/dialog";

import { Icon } from "@/components/icon/icon";
import type { SheetProps } from "@/types/ui/ui.types";

export function Sheet({ title, isOpen, onClose, children }: SheetProps) {
  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="backdrop" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl bg-surface text-foreground outline-none transition duration-200 ease-out data-starting-style:translate-y-6 data-starting-style:opacity-0 sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-3xl">
          <div className="grid grid-cols-1 gap-4 p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-semibold">
                {title}
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close"
                className="-mr-2 flex size-11 items-center justify-center rounded-full text-secondary hover:bg-muted"
              >
                <Icon name="close" />
              </Dialog.Close>
            </div>
            {children}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
