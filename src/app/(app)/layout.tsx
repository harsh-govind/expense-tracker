import { AppNav } from "@/components/layout/app-nav";
import { PushSession } from "@/components/notification/push-session";
import { OfflineSync } from "@/components/offline/offline-sync";
import { requireUser } from "@/services/auth/session.service";
import { pushAppId } from "@/services/notification/push.service";
import type { AppLayoutProps } from "@/types/layout/layout.types";

export default async function AppLayout({ children }: AppLayoutProps) {
  const user = await requireUser();

  return (
    <div className="flex min-h-dvh">
      <AppNav />
      <OfflineSync userId={user.id} />
      {pushAppId ? <PushSession appId={pushAppId} userId={user.id} /> : null}
      <main className="min-w-0 flex-1 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)] md:px-8 md:pt-8 md:pb-12">
        <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4">{children}</div>
      </main>
    </div>
  );
}
