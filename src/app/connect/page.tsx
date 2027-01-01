import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthPanel } from "@/components/auth/auth-panel";
import { ConsentForm } from "@/components/mcp/consent-form";
import { buttonClassName } from "@/components/ui/button";
import { APP_NAME, APP_ROUTES } from "@/constants/app/app.constants";
import { AUTH_ROUTES } from "@/constants/auth/auth.constants";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/database/prisma";
import { getClientName, getDestination } from "@/lib/mcp/mcp-client";
import { getCurrentSession } from "@/services/auth/session.service";
import type { ConnectPageProps } from "@/types/mcp/mcp.types";

export const metadata: Metadata = {
  title: "Connect an app",
};

function toQuery(params: Record<string, string | string[] | undefined>) {
  return new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) =>
      [value ?? []].flat().map((item) => [key, item]),
    ),
  );
}

export default async function ConnectPage({ searchParams }: ConnectPageProps) {
  const query = toQuery(await searchParams);
  const { secret } = await auth.$context;
  const isValid = await verifyOAuthQueryParams(query.toString(), secret).catch(
    () => false,
  );
  const session = await getCurrentSession();

  if (isValid && !session) {
    redirect(`${AUTH_ROUTES.signIn}?${query}`);
  }

  const client =
    isValid && session
      ? await prisma.oauthClient.findUnique({
          where: { clientId: query.get("client_id") ?? "" },
          select: { clientId: true, name: true },
        })
      : null;
  const name = client ? getClientName(client) : "";

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      {client && session ? (
        <AuthPanel
          title={`Connect ${name}?`}
          description={`It wants to use your ${APP_NAME} account.`}
        >
          <ConsentForm
            name={name}
            destination={getDestination(query.get("redirect_uri") ?? "")}
            email={session.user.email}
            scopes={(query.get("scope") ?? "").split(" ").filter(Boolean)}
          />
        </AuthPanel>
      ) : (
        <AuthPanel
          title="This request has expired"
          description="Go back to the app you were connecting and try again."
        >
          <Link
            href={APP_ROUTES.home}
            className={`${buttonClassName("secondary")} mt-7 w-full`}
          >
            Open {APP_NAME}
          </Link>
        </AuthPanel>
      )}
    </main>
  );
}
