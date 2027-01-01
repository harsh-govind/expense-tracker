import type { Metadata } from "next";

import { SettingsView } from "@/components/settings/settings-view";
import { isGoogleAuthEnabled } from "@/lib/auth/auth";
import { isGoogleConnected, requireUser } from "@/services/auth/session.service";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <SettingsView
      name={user.name}
      email={user.email}
      googleEnabled={isGoogleAuthEnabled}
      googleConnected={await isGoogleConnected(user.id)}
    />
  );
}
