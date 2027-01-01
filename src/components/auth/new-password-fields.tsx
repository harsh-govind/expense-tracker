"use client";

import { Field, Input } from "@/components/ui/field";
import {
  AUTH_MAX_PASSWORD_LENGTH,
  AUTH_MIN_PASSWORD_LENGTH,
} from "@/constants/auth/auth.constants";
import type { NewPasswordFieldsProps } from "@/types/auth/auth.types";

export function NewPasswordFields({ error }: NewPasswordFieldsProps) {
  return (
    <>
      <Field
        label="New password"
        hint={`At least ${AUTH_MIN_PASSWORD_LENGTH} characters`}
        invalidMessage={`Use at least ${AUTH_MIN_PASSWORD_LENGTH} characters.`}
      >
        <Input
          name="next"
          type="password"
          autoComplete="new-password"
          minLength={AUTH_MIN_PASSWORD_LENGTH}
          maxLength={AUTH_MAX_PASSWORD_LENGTH}
          required
        />
      </Field>
      <Field label="New password again">
        <Input
          name="repeat"
          type="password"
          autoComplete="new-password"
          maxLength={AUTH_MAX_PASSWORD_LENGTH}
          required
        />
      </Field>
      {error ? (
        <p role="alert" className="text-sm text-negative">
          {error}
        </p>
      ) : null}
    </>
  );
}
