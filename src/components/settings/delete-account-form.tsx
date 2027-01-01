"use client";

import { Form } from "@base-ui/react/form";
import { type FormEvent } from "react";

import { Button, buttonClassName } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { AUTH_ROUTES } from "@/constants/auth/auth.constants";
import { useAction } from "@/hooks/ui/use-action";
import { deleteAccountAction } from "@/lib/auth/auth-actions";
import { authClient } from "@/lib/auth/auth-client";
import { forgetOfflineData } from "@/lib/offline/offline-store";
import { forgetPush } from "@/lib/push/push-client";
import type { DeleteAccountFormProps } from "@/types/settings/settings.types";

export function DeleteAccountForm({
  email,
  hasPassword,
}: DeleteAccountFormProps) {
  const { isPending, run } = useAction();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = String(
      new FormData(event.currentTarget).get("answer") ?? "",
    );
    run(
      async () => {
        const result = await deleteAccountAction(answer);

        if (result.ok) {
          await Promise.allSettled([forgetPush(), forgetOfflineData()]);
          await authClient.signOut().catch(() => {});
        }

        return result;
      },
      () => {
        window.location.href = AUTH_ROUTES.signUp;
      },
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
      <p className="text-sm text-secondary">
        This deletes every entry, budget, person, goal, attachment and your
        history, and disconnects every app. It can&apos;t be undone.
      </p>
      <a
        href="/api/export/json"
        download
        className={buttonClassName("secondary")}
      >
        Download a backup first
      </a>
      <Field label={hasPassword ? "Your password" : `Type ${email} to confirm`}>
        <Input
          name="answer"
          type={hasPassword ? "password" : "text"}
          autoComplete={hasPassword ? "current-password" : "off"}
          required
        />
      </Field>
      <Button type="submit" variant="destructive" isPending={isPending}>
        Delete my account
      </Button>
    </Form>
  );
}
