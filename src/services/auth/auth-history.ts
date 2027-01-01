import "server-only";

import type { BetterAuthOptions } from "better-auth";
import { createAuthMiddleware, isAPIError } from "better-auth/api";
import { after } from "next/server";

import { MCP_SCOPES } from "@/constants/mcp/mcp.constants";
import { prisma } from "@/lib/database/prisma";
import { toFields } from "@/lib/input/input";
import { getClientName } from "@/lib/mcp/mcp-client";
import { seedUser } from "@/services/category/category.service";
import { recordAccess } from "@/services/history/history-recorder";

const SIGN_IN_TITLES = [
  ["/sign-in/email", "Signed in with a password"],
  ["/callback", "Signed in with Google"],
] as const;

export const authHistoryHooks: BetterAuthOptions["databaseHooks"] = {
  user: {
    create: {
      after: async (user) => {
        await seedUser(user.id);
        await recordAccess(user.id, "Created this account");
      },
    },
  },
  session: {
    create: {
      after: async ({ userId }, context) => {
        const title = SIGN_IN_TITLES.find(([path]) =>
          context?.path?.startsWith(path),
        )?.[1];

        if (title) {
          await recordAccess(userId, title);
        }
      },
    },
    delete: {
      after: async ({ userId }, context) => {
        if (context?.path === "/sign-out") {
          await recordAccess(userId, "Signed out");
        }
      },
    },
  },
  account: {
    create: {
      after: async ({ userId, providerId }, context) => {
        const count = await prisma.account.count({ where: { userId } });

        if (count < 2 || context?.path === "/reset-password") {
          return;
        }

        await recordAccess(
          userId,
          providerId === "google"
            ? "Connected Google sign-in"
            : "Set a password",
        );
      },
    },
  },
};

export const recordAuthRequest = createAuthMiddleware(async (context) => {
  const body = toFields(context.body);
  const userId = context.context.session?.user.id;
  const isFailed = isAPIError(context.context.returned);

  if (context.path === "/sign-in/email" && isFailed) {
    after(async () => {
      const user = await prisma.user.findUnique({
        where: { email: String(body.email ?? "").toLowerCase() },
        select: { id: true },
      });

      if (user) {
        await recordAccess(user.id, "Failed to sign in with a password");
      }
    });
    return;
  }

  if (!userId || isFailed) {
    return;
  }

  if (context.path === "/change-password") {
    await recordAccess(userId, "Changed the password");
    return;
  }

  if (context.path === "/oauth2/consent" && body.accept === true) {
    const query = new URLSearchParams(String(body.oauth_query ?? ""));
    const client = await prisma.oauthClient.findUnique({
      where: { clientId: query.get("client_id") ?? "" },
      select: { clientId: true, name: true },
    });
    const scopes = String(body.scope ?? query.get("scope") ?? "").split(" ");

    if (client) {
      await recordAccess(userId, `Connected ${getClientName(client)}`, [
        {
          field: "Access",
          before: null,
          after: scopes.includes(MCP_SCOPES.write)
            ? "View and change"
            : "View only",
        },
      ]);
    }
  }
});
