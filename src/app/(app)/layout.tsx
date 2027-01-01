import { AppNav } from "@/components/layout/app-nav";
import { PageContent } from "@/components/layout/page-content";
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
      <PageContent>{children}</PageContent>
    </div>
  );
}
