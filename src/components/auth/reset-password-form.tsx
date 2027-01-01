"use client";

import { Form } from "@base-ui/react/form";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { NewPasswordFields } from "@/components/auth/new-password-fields";
import { Button } from "@/components/ui/button";
import { AUTH_ROUTES } from "@/constants/auth/auth.constants";
import { useAction } from "@/hooks/ui/use-action";
import { authClient } from "@/lib/auth/auth-client";
import type { ResetPasswordFormProps } from "@/types/auth/auth.types";

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const router = useRouter();
  const { isPending, run } = useAction();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("next") ?? "");

    if (newPassword !== form.get("repeat")) {
      setError("The new passwords don't match.");
      return;
    }

    setError(null);
    run(
      async () => {
        const result = await authClient.resetPassword({ newPassword, token });

        if (!result.error) {
          return { ok: true };
        }

        return {
          ok: false,
          error:
            result.error.code === "INVALID_TOKEN"
              ? "This link has expired or was already used. Ask for a new one."
              : (result.error.message ?? "That didn't work. Please try again."),
        };
      },
      () => {
        toast.success("Password changed. Sign in with the new one.");
        router.replace(AUTH_ROUTES.signIn);
        router.refresh();
      },
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="mt-7 grid gap-4">
      <NewPasswordFields error={error} />
      <Button type="submit" isPending={isPending}>
        Change password
      </Button>
    </Form>
  );
}
