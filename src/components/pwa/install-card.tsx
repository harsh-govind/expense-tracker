"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useInstall } from "@/hooks/pwa/use-install";

export function InstallCard() {
  const { isInstalled, canPrompt, install } = useInstall();

  if (isInstalled) {
    return null;
  }

  return (
    <Card title="Install the app">
      {canPrompt ? (
        <Button onClick={install}>Install</Button>
      ) : (
        <p className="text-sm text-secondary">
          On iPhone, open this page in Safari, tap Share, then Add to Home
          Screen. On Android, open the Chrome menu and tap Add to Home screen.
        </p>
      )}
    </Card>
  );
}
