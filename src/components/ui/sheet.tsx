"use client";

import { Drawer } from "@base-ui/react/drawer";
import { useState } from "react";

import { Icon } from "@/components/icon/icon";
import type { SheetProps } from "@/types/ui/ui.types";

export function Sheet({ title, isOpen, onClose, children }: SheetProps) {
  const [shown, setShown] = useState({ title, children, isOpen, count: 0 });

  if (
    isOpen !== shown.isOpen ||
    (isOpen && (title !== shown.title || children !== shown.children))
  ) {
    setShown(
      isOpen
        ? {
            title,
            children,
            isOpen,
            count: shown.isOpen ? shown.count : shown.count + 1,
          }
        : { ...shown, isOpen },
    );
  }

  return (
    <Drawer.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Drawer.VirtualKeyboardProvider>
        <Drawer.Portal>
          <Drawer.Backdrop className="backdrop" />
          <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <Drawer.Popup className="sheet">
              <div
                aria-hidden
                className="mx-auto mt-2 h-1 w-9 rounded-full bg-border sm:hidden"
              />
              <Drawer.Content
                key={shown.count}
                className="grid grid-cols-1 gap-4 p-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:pt-5"
              >
                <div className="flex items-center justify-between">
                  <Drawer.Title className="text-lg font-semibold">
                    {shown.title}
                  </Drawer.Title>
                  <Drawer.Close
                    aria-label="Close"
                    className="-mr-2 flex size-11 items-center justify-center rounded-full text-secondary hover:bg-muted"
                  >
                    <Icon name="close" />
                  </Drawer.Close>
                </div>
                {shown.children}
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.VirtualKeyboardProvider>
    </Drawer.Root>
  );
}
