import type { Metadata } from "next";

import { SettingsView } from "@/components/settings/settings-view";
import { isGoogleAuthEnabled } from "@/lib/auth/auth";
import { getSignInMethods, requireUser } from "@/services/auth/session.service";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const user = await requireUser();
  const methods = await getSignInMethods(user.id);

  return (
    <SettingsView
      name={user.name}
      email={user.email}
      googleEnabled={isGoogleAuthEnabled}
      googleConnected={methods.google}
      hasPassword={methods.password}
    />
  );
}
