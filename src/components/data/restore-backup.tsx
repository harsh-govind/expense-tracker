"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BACKUP_MAX_BYTES } from "@/constants/data/data.constants";
import { useAction } from "@/hooks/ui/use-action";

export function RestoreBackup() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const { isPending, run, confirmation } = useAction();
  const [added, setAdded] = useState<string[] | null>(null);

  function restore(file: File) {
    if (file.size > BACKUP_MAX_BYTES) {
      toast.error("That backup is too big.");
      return;
    }

    setAdded(null);
    run(
      async () => {
        const response = await fetch("/api/restore", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: await file.text(),
        });
        const result = await response.json();

        if (!response.ok) {
          return { ok: false, error: result.error };
        }

        setAdded(result.added);
        router.refresh();
        return { ok: true };
      },
      undefined,
      `Add everything missing from ${file.name}? What you already have stays as it is.`,
      "Restore",
    );
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm text-secondary">
        Pick a full backup to bring back anything that&apos;s missing here. It
        never changes or doubles what you already have. History and attachment
        files aren&apos;t part of it.
      </p>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Backup file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";

          if (file) {
            restore(file);
          }
        }}
      />
      <Button
        variant="secondary"
        isPending={isPending}
        onClick={() => input.current?.click()}
      >
        {isPending ? "Restoring" : "Pick a backup"}
      </Button>
      {added ? (
        <p role="status" className="text-sm">
          {added.length
            ? `Restored ${added.join(", ")}.`
            : "Everything in that backup is already here."}
        </p>
      ) : null}
      <ConfirmDialog {...confirmation} />
    </div>
  );
}
