"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

import { Icon } from "@/components/icon/icon";
import { Button } from "@/components/ui/button";
import { PlainButton } from "@/components/ui/plain-button";
import {
  RECEIPT_ACCEPT,
  RECEIPT_MAX_COUNT,
} from "@/constants/receipt/receipt.constants";
import { prepareReceipt } from "@/lib/receipt/receipt-image";
import type {
  ReceiptInputProps,
  ReceiptView,
} from "@/types/receipt/receipt.types";

async function upload(file: File): Promise<ReceiptView> {
  const body = new FormData();

  try {
    body.set("file", await prepareReceipt(file));
  } catch {
    throw new Error(`Couldn't read ${file.name}. Use a photo or a PDF.`);
  }

  const response = await fetch("/api/receipts", { method: "POST", body });
  const result = await response.json().catch(() => null);

  if (!response.ok || !result) {
    throw new Error(result?.error ?? "Couldn't upload it. Please try again.");
  }

  return result;
}

export function ReceiptInput({ receipts, onChange }: ReceiptInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function addFiles(files: File[]) {
    setIsUploading(true);
    const added: ReceiptView[] = [];

    for (const file of files.slice(0, RECEIPT_MAX_COUNT - receipts.length)) {
      try {
        added.push(await upload(file));
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Couldn't upload it.",
        );
      }
    }

    onChange([...receipts, ...added]);
    setIsUploading(false);
  }

  return (
    <div className="grid gap-2">
      <span className="text-[13px] font-medium text-secondary">Receipts</span>
      <ul className="flex flex-wrap gap-2 empty:hidden">
        {receipts.map(({ id, name, type }) => (
          <li key={id} className="relative">
            <a
              href={`/api/receipts/${id}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${name}`}
              className="flex size-20 items-center justify-center overflow-hidden rounded-xl border bg-muted text-xs font-medium text-secondary"
            >
              {type.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/receipts/${id}`}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                "PDF"
              )}
            </a>
            <PlainButton
              aria-label={`Remove ${name}`}
              onClick={() =>
                onChange(receipts.filter((receipt) => receipt.id !== id))
              }
              className="absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-full border bg-surface"
            >
              <Icon name="close" className="size-3.5" />
            </PlainButton>
          </li>
        ))}
      </ul>
      <input
        ref={input}
        type="file"
        accept={RECEIPT_ACCEPT}
        multiple
        hidden
        aria-label="Receipt files"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          void addFiles(files);
        }}
      />
      {receipts.length < RECEIPT_MAX_COUNT ? (
        <Button
          variant="secondary"
          isPending={isUploading}
          onClick={() => input.current?.click()}
        >
          <Icon name="camera" />
          {isUploading ? "Uploading" : "Add a photo or PDF"}
        </Button>
      ) : null}
    </div>
  );
}
