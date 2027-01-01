"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Input as BaseInput } from "@base-ui/react/input";

import { CONTROL_CLASSES } from "@/constants/ui/ui.constants";
import { joinClassNames } from "@/lib/styles/class-names";
import type {
  FieldProps,
  InputProps,
  TextareaProps,
} from "@/types/ui/ui.types";

const ERROR_CLASSES = "text-[13px] text-negative";

export function Field({
  label,
  hint,
  invalidMessage = "Check this value.",
  children,
}: FieldProps) {
  return (
    <BaseField.Root className="group/field grid min-w-0 content-start gap-1.5">
      <BaseField.Label className="w-fit text-[13px] font-medium text-secondary">
        {label}
      </BaseField.Label>
      {children}
      <BaseField.Error match="valueMissing" className={ERROR_CLASSES}>
        Fill this in.
      </BaseField.Error>
      {(["typeMismatch", "patternMismatch", "tooShort"] as const).map(
        (match) => (
          <BaseField.Error key={match} match={match} className={ERROR_CLASSES}>
            {invalidMessage}
          </BaseField.Error>
        ),
      )}
      {hint ? (
        <BaseField.Description className="text-[13px] text-subtle group-data-invalid/field:hidden">
          {hint}
        </BaseField.Description>
      ) : null}
    </BaseField.Root>
  );
}

export function Input({ className, ...props }: InputProps) {
  return (
    <BaseInput
      className={joinClassNames(CONTROL_CLASSES, className)}
      {...props}
    />
  );
}

export function Textarea({ className, rows, ...props }: TextareaProps) {
  return (
    <BaseField.Control
      render={<textarea rows={rows} />}
      className={joinClassNames(
        CONTROL_CLASSES,
        "resize-none py-2.5",
        className,
      )}
      {...props}
    />
  );
}
