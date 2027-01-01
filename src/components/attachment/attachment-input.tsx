"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

import { AttachmentKind } from "@/components/attachment/attachment-kind";
import { Icon } from "@/components/icon/icon";
import { Button } from "@/components/ui/button";
import { PlainButton } from "@/components/ui/plain-button";
import {
  ATTACHMENT_ACCEPT,
  ATTACHMENT_MAX_COUNT,
} from "@/constants/attachment/attachment.constants";
import { prepareAttachment } from "@/lib/attachment/attachment-image";
import type {
  AttachmentInputProps,
  AttachmentView,
} from "@/types/attachment/attachment.types";

async function upload(file: File): Promise<AttachmentView> {
  const body = new FormData();

  try {
    body.set("file", await prepareAttachment(file));
  } catch {
    throw new Error(`Couldn't read ${file.name}. Use a photo or a PDF.`);
  }

  const response = await fetch("/api/attachments", { method: "POST", body });
  const result = await response.json().catch(() => null);

  if (!response.ok || !result) {
    throw new Error(result?.error ?? "Couldn't upload it. Please try again.");
  }

  return result;
}

export function AttachmentInput({ attachments, onChange }: AttachmentInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function addFiles(files: File[]) {
    setIsUploading(true);
    const added: AttachmentView[] = [];

    for (const file of files.slice(0, ATTACHMENT_MAX_COUNT - attachments.length)) {
      try {
        added.push(await upload(file));
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Couldn't upload it.",
        );
      }
    }

    onChange([...attachments, ...added]);
    setIsUploading(false);
  }

  return (
    <div className="grid gap-2">
      <span className="text-[13px] font-medium text-secondary">Attachments</span>
      <ul className="grid gap-2 empty:hidden">
        {attachments.map((attachment) => {
          const { id, name, type } = attachment;
          return (
            <li key={id} className="flex items-center gap-3">
              <a
                href={`/api/attachments/${id}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open ${name}`}
                className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted text-xs font-medium text-secondary"
              >
                {type.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/attachments/${id}`}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  "PDF"
                )}
              </a>
              <AttachmentKind
                attachment={attachment}
                onChange={(kind) =>
                  onChange(
                    attachments.map((item) =>
                      item.id === id ? { ...item, kind } : item,
                    ),
                  )
                }
              />
              <PlainButton
                aria-label={`Remove ${name}`}
                onClick={() =>
                  onChange(attachments.filter((item) => item.id !== id))
                }
                className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-subtle hover:bg-muted"
              >
                <Icon name="close" className="size-4" />
              </PlainButton>
            </li>
          );
        })}
      </ul>
      <input
        ref={input}
        type="file"
        accept={ATTACHMENT_ACCEPT}
        multiple
        hidden
        aria-label="Attachment files"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          void addFiles(files);
        }}
      />
      {attachments.length < ATTACHMENT_MAX_COUNT ? (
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
