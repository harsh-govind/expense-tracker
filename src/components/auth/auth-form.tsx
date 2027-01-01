"use client";

import { Form } from "@base-ui/react/form";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";

import { AuthPanel } from "@/components/auth/auth-panel";
import { GoogleMark } from "@/components/brand/google-mark";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  AUTH_COPY,
  AUTH_GOOGLE_ERROR,
  AUTH_MIN_PASSWORD_LENGTH,
  AUTH_ROUTES,
} from "@/constants/auth/auth.constants";
import { authClient } from "@/lib/auth/auth-client";
import type { AuthFormProps } from "@/types/auth/auth.types";

export function AuthForm({
  mode,
  googleEnabled,
  resetEnabled = false,
  initialError,
}: AuthFormProps) {
  const router = useRouter();
  const params = useSearchParams();
  const copy = AUTH_COPY[mode];
  const isConnecting = params.has("client_id");
  const isSignUp = mode === "sign-up";
  const [isPending, setIsPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState(initialError);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    try {
      const result = isSignUp
        ? await authClient.signUp.email({
            name: String(form.get("name") ?? "").trim(),
            email,
            password,
            callbackURL: APP_ROUTES.home,
          })
        : await authClient.signIn.email({
            email,
            password,
            callbackURL: APP_ROUTES.home,
          });

      if (result.error) {
        setIsPending(false);

        if (result.error.code === "EMAIL_NOT_VERIFIED") {
          setSentTo(email);
          return;
        }

        setError(result.error.message ?? "That didn't work. Please try again.");
        return;
      }

      const url = result.data && "url" in result.data && result.data.url;

      if (isConnecting && typeof url === "string") {
        window.location.href = url;
        return;
      }

      if (isSignUp && !result.data?.token) {
        setIsPending(false);
        setSentTo(email);
        return;
      }

      router.replace(APP_ROUTES.home);
      router.refresh();
    } catch {
      setError("Can't connect. Check your connection and try again.");
      setIsPending(false);
    }
  }

  async function handleGoogle() {
    setError(null);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: APP_ROUTES.home,
        errorCallbackURL: AUTH_ROUTES.signIn,
      });

      if (result.error) {
        setError(AUTH_GOOGLE_ERROR);
      }
    } catch {
      setError("Can't connect. Check your connection and try again.");
    }
  }

  if (sentTo) {
    return (
      <AuthPanel
        title="Confirm your email"
        description={`We sent a link to ${sentTo}. Open it to finish. It works for 1 hour. Check spam if you don't see it.`}
      >
        <Button
          variant="secondary"
          className="mt-7 w-full"
          onClick={() => setSentTo(null)}
        >
          Back
        </Button>
      </AuthPanel>
    );
  }

  return (
    <AuthPanel
      title={copy.title}
      description={
        isConnecting ? "Then you can connect your app." : copy.description
      }
    >
      <Form onSubmit={handleSubmit} className="mt-7 grid gap-4">
        {isSignUp ? (
          <Field label="Name">
            <Input name="name" autoComplete="name" required maxLength={80} />
          </Field>
        ) : null}
        <Field label="Email" invalidMessage="Enter a valid email address.">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field
          label="Password"
          invalidMessage={`Use at least ${AUTH_MIN_PASSWORD_LENGTH} characters.`}
          hint={
            isSignUp
              ? `At least ${AUTH_MIN_PASSWORD_LENGTH} characters`
              : undefined
          }
        >
          <Input
            name="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={isSignUp ? AUTH_MIN_PASSWORD_LENGTH : undefined}
            required
          />
        </Field>
        {resetEnabled ? (
          <Link
            href={AUTH_ROUTES.forgotPassword}
            className="w-fit text-sm font-medium text-secondary underline underline-offset-4"
          >
            Forgot password?
          </Link>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-negative">
            {error}
          </p>
        ) : null}
        <Button type="submit" isPending={isPending}>
          {copy.submitLabel}
        </Button>
      </Form>

      {googleEnabled ? (
        <Button
          variant="secondary"
          className="mt-3 w-full"
          onClick={handleGoogle}
        >
          <GoogleMark />
          Continue with Google
        </Button>
      ) : null}

      <p className="mt-6 text-center text-sm text-secondary">
        {copy.switchPrompt}{" "}
        <Link
          href={isConnecting ? `${copy.switchHref}?${params}` : copy.switchHref}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {copy.switchLabel}
        </Link>
      </p>
    </AuthPanel>
  );
}
