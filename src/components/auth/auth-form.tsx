"use client";

import { Form } from "@base-ui/react/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { GoogleMark } from "@/components/brand/google-mark";
import { Logo } from "@/components/brand/logo";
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

export function AuthForm({ mode, googleEnabled, initialError }: AuthFormProps) {
  const router = useRouter();
  const copy = AUTH_COPY[mode];
  const isSignUp = mode === "sign-up";
  const [isPending, setIsPending] = useState(false);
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
          })
        : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(result.error.message ?? "That didn't work. Please try again.");
        setIsPending(false);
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

  return (
    <div className="w-full max-w-sm">
      <Logo />
      <h1 className="mt-10 text-[28px] font-semibold tracking-tight">
        {copy.title}
      </h1>
      <p className="mt-1 text-[15px] text-secondary">{copy.description}</p>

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
          href={copy.switchHref}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {copy.switchLabel}
        </Link>
      </p>
    </div>
  );
}
