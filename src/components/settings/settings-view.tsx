"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { GoogleMark } from "@/components/brand/google-mark";
import { Icon } from "@/components/icon/icon";
import { PageHeader } from "@/components/layout/page-header";
import { InstallCard } from "@/components/pwa/install-card";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { PasswordForm } from "@/components/settings/password-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { AUTH_ROUTES } from "@/constants/auth/auth.constants";
import { authClient } from "@/lib/auth/auth-client";
import { forgetPush } from "@/lib/push/push-client";
import type { SettingsProps } from "@/types/settings/settings.types";

const LINKS = [
  {
    label: "Notifications",
    href: APP_ROUTES.notificationSettings,
    icon: "bell",
  },
  { label: "Savings goals", href: APP_ROUTES.goals, icon: "goal" },
  { label: "Import and export", href: APP_ROUTES.data, icon: "data" },
  { label: "History", href: APP_ROUTES.history, icon: "history" },
  {
    label: "Connect Claude and other apps",
    href: APP_ROUTES.connections,
    icon: "plug",
  },
] as const;

const THEMES = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

const subscribe = () => () => {};

export function SettingsView({
  name,
  email,
  googleEnabled,
  googleConnected,
  hasPassword,
}: SettingsProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const selected = THEMES.find(({ value }) => value === theme)?.value;

  async function connectGoogle() {
    const result = await authClient.linkSocial({
      provider: "google",
      callbackURL: APP_ROUTES.settings,
      errorCallbackURL: APP_ROUTES.settings,
    });

    if (result.error) {
      toast.error("Couldn't connect Google. Please try again.");
    }
  }

  async function signOut() {
    setIsPending(true);
    await forgetPush();
    const result = await authClient.signOut();

    if (result.error) {
      setIsPending(false);
      toast.error("Couldn't sign out. Please try again.");
      return;
    }

    router.replace(AUTH_ROUTES.signIn);
    router.refresh();
  }

  return (
    <>
      <PageHeader title="Settings" />
      <Card>
        <p className="truncate text-[15px] font-medium">{name}</p>
        <p className="truncate text-sm text-secondary">{email}</p>
        <ul className="mt-3 -mb-2 divide-y border-t text-sm">
          {googleEnabled ? (
            <li className="flex min-h-15 items-center gap-3">
              <GoogleMark />
              <span className="flex-1">
                {googleConnected ? "Google is connected" : "Google sign-in"}
              </span>
              {googleConnected ? null : (
                <Button variant="secondary" onClick={connectGoogle}>
                  Connect
                </Button>
              )}
            </li>
          ) : null}
          <li className="flex min-h-15 items-center gap-3">
            <Icon name="lock" />
            <span className="flex-1">
              {hasPassword ? "Password is set" : "No password yet"}
            </span>
            <Button
              variant="secondary"
              onClick={() => setIsEditingPassword(true)}
            >
              {hasPassword ? "Change" : "Set password"}
            </Button>
          </li>
        </ul>
      </Card>
      <Card>
        <ul className="-my-2 divide-y">
          {LINKS.map(({ label, href, icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-13 items-center gap-3 text-[15px] font-medium"
              >
                <Icon name={icon} />
                <span className="flex-1">{label}</span>
                <Icon name="next" className="size-4 text-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Theme">
        <Segmented
          label="Theme"
          value={(isClient && selected) || "system"}
          options={THEMES}
          onChange={setTheme}
        />
      </Card>
      <InstallCard />
      <Button variant="secondary" isPending={isPending} onClick={signOut}>
        Sign out
      </Button>
      <Button variant="danger" onClick={() => setIsDeleting(true)}>
        Delete account
      </Button>
      <Sheet
        title="Delete your account"
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
      >
        <DeleteAccountForm email={email} hasPassword={hasPassword} />
      </Sheet>
      <Sheet
        title={hasPassword ? "Change password" : "Set a password"}
        isOpen={isEditingPassword}
        onClose={() => setIsEditingPassword(false)}
      >
        <PasswordForm
          email={email}
          hasPassword={hasPassword}
          onDone={() => setIsEditingPassword(false)}
        />
      </Sheet>
    </>
  );
}
