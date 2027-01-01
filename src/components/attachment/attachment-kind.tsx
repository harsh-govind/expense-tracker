"use client";

import { useState } from "react";

import { Input } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import {
  ATTACHMENT_KIND_LENGTH,
  ATTACHMENT_KINDS,
} from "@/constants/attachment/attachment.constants";
import type { AttachmentKindProps } from "@/types/attachment/attachment.types";

const CUSTOM = "custom";

export function AttachmentKind({ attachment, onChange }: AttachmentKindProps) {
  const { name, kind } = attachment;
  const isKnown = ATTACHMENT_KINDS.some((option) => option === kind);
  const [isCustom, setIsCustom] = useState(!isKnown);

  return (
    <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
      <Select
        aria-label={`Type of ${name}`}
        value={isCustom ? CUSTOM : kind}
        options={[
          ...ATTACHMENT_KINDS.map((option) => ({
            value: option as string,
            label: option as string,
          })),
          { value: CUSTOM, label: "Custom" },
        ]}
        onChange={(next) => {
          setIsCustom(next === CUSTOM);
          onChange(next === CUSTOM ? "" : next);
        }}
      />
      {isCustom ? (
        <Input
          aria-label={`Custom type of ${name}`}
          placeholder="What is it?"
          autoComplete="off"
          value={kind}
          maxLength={ATTACHMENT_KIND_LENGTH}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : null}
    </div>
  );
}
