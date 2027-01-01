import type { Metadata } from "next";

import { OfflineAdd } from "@/components/offline/offline-add";

export const metadata: Metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return <OfflineAdd />;
}
