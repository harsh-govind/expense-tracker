"use client";

import { toast } from "sonner";

import { Icon } from "@/components/icon/icon";
import { PlainButton } from "@/components/ui/plain-button";
import type { CopyFieldProps } from "@/types/ui/ui.types";

export function CopyField({ label, value }: CopyFieldProps) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-1.5">
      <span className="text-[13px] font-medium text-secondary">{label}</span>
      <div className="flex min-h-11 items-center rounded-xl border bg-background pl-3.5">
        <code className="scrollbar-none min-w-0 flex-1 overflow-x-auto py-2.5 text-sm whitespace-nowrap">
          {value}
        </code>
        <PlainButton
          aria-label={`Copy: ${label}`}
          onClick={copy}
          className="flex size-11 shrink-0 items-center justify-center text-secondary hover:text-foreground"
        >
          <Icon name="copy" />
        </PlainButton>
      </div>
    </div>
  );
}
