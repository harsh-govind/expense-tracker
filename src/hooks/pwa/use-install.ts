"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import type { InstallPromptEvent } from "@/types/pwa/pwa.types";

const STANDALONE_QUERY = "(display-mode: standalone)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(STANDALONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function useInstall() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(
    null,
  );
  const isInstalled = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(STANDALONE_QUERY).matches,
    () => true,
  );

  useEffect(() => {
    function handlePrompt(event: Event) {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handlePrompt);

    return () =>
      window.removeEventListener("beforeinstallprompt", handlePrompt);
  }, []);

  async function install() {
    await promptEvent?.prompt();
    setPromptEvent(null);
  }

  return { isInstalled, canPrompt: promptEvent !== null, install };
}
