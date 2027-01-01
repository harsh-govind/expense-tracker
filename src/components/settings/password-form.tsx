"use client";

import { Form } from "@base-ui/react/form";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import {
  AUTH_MAX_PASSWORD_LENGTH,
  AUTH_MIN_PASSWORD_LENGTH,
} from "@/constants/auth/auth.constants";
import { useAction } from "@/hooks/ui/use-action";
import { setPasswordAction } from "@/lib/auth/auth-actions";
import { authClient } from "@/lib/auth/auth-client";
import type { ActionResult } from "@/types/action/action.types";
import type { PasswordFormProps } from "@/types/settings/settings.types";

async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<ActionResult> {
  const { error } = await authClient.changePassword({
    currentPassword,
    newPassword,
    revokeOtherSessions: true,
  });

  if (!error) {
    return { ok: true };
  }

  return {
    ok: false,
    error:
      error.code === "INVALID_PASSWORD"
        ? "Your current password isn't right."
        : (error.message ?? "Couldn't change your password. Please try again."),
  };
}

export function PasswordForm({
  email,
  hasPassword,
  onDone,
}: PasswordFormProps) {
  const router = useRouter();
  const { isPending, run } = useAction();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const current = String(form.get("current") ?? "");
    const next = String(form.get("next") ?? "");

    if (next !== form.get("repeat")) {
      setError("The new passwords don't match.");
      return;
    }

    setError(null);
    run(
      () =>
        hasPassword ? changePassword(current, next) : setPasswordAction(next),
      () => {
        toast.success(hasPassword ? "Password changed" : "Password set");
        router.refresh();
        onDone();
      },
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="grid gap-4">
      <p className="text-sm text-secondary">
        {hasPassword
          ? "You'll be signed out on your other devices."
          : `You can then sign in with ${email} and this password, as well as with Google.`}
      </p>
      <input
        type="text"
        name="username"
        autoComplete="username"
        value={email}
        readOnly
        hidden
      />
      {hasPassword ? (
        <Field label="Current password">
          <Input
            name="current"
            type="password"
            autoComplete="current-password"
            required
          />
        </Field>
      ) : null}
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
      <Button type="submit" isPending={isPending}>
        {hasPassword ? "Change password" : "Set password"}
      </Button>
    </Form>
  );
}
