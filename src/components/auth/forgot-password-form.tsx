"use client";

import { Form } from "@base-ui/react/form";
import Link from "next/link";
import { type FormEvent, useState } from "react";

import { AuthPanel } from "@/components/auth/auth-panel";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { AUTH_ROUTES } from "@/constants/auth/auth.constants";
import { useAction } from "@/hooks/ui/use-action";
import { authClient } from "@/lib/auth/auth-client";

export function ForgotPasswordForm() {
  const { isPending, run } = useAction();
  const [sentTo, setSentTo] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(
      new FormData(event.currentTarget).get("email") ?? "",
    ).trim();

    run(
      async () => {
        const { error } = await authClient.requestPasswordReset({
          email,
          redirectTo: AUTH_ROUTES.resetPassword,
        });

        return error
          ? {
              ok: false,
              error: error.message ?? "That didn't work. Please try again.",
            }
          : { ok: true };
      },
      () => setSentTo(email),
    );
  }

  return (
    <AuthPanel
      title={sentTo ? "Check your email" : "Forgot your password?"}
      description={
        sentTo
          ? `If ${sentTo} has an account, a reset link is on its way. It works for 1 hour. Check spam if you don't see it.`
          : "Enter your email and we'll send you a link to choose a new one."
      }
    >
      {sentTo ? (
        <Button
          variant="secondary"
          className="mt-7 w-full"
          onClick={() => setSentTo(null)}
        >
          Try again
        </Button>
      ) : (
        <Form onSubmit={handleSubmit} className="mt-7 grid gap-4">
          <Field label="Email" invalidMessage="Enter a valid email address.">
            <Input name="email" type="email" autoComplete="email" required />
          </Field>
          <Button type="submit" isPending={isPending}>
            Send link
          </Button>
        </Form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link
          href={AUTH_ROUTES.signIn}
          className="font-medium underline underline-offset-4"
        >
          Back to sign in
        </Link>
      </p>
    </AuthPanel>
  );
}
