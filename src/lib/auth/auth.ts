import "server-only";

import { prismaAdapter } from "@better-auth/prisma-adapter";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { mcp } from "@better-auth/mcp";
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { after } from "next/server";

import {
  AUTH_MAX_PASSWORD_LENGTH,
  AUTH_MIN_PASSWORD_LENGTH,
  AUTH_ROUTES,
} from "@/constants/auth/auth.constants";
import { MCP_SCOPES } from "@/constants/mcp/mcp.constants";
import { prisma } from "@/lib/database/prisma";
import {
  authHistoryHooks,
  recordAuthRequest,
} from "@/services/auth/auth-history";
import {
  needsVerifiedEmail,
  sendResetPasswordEmail,
  sendVerificationEmail,
} from "@/services/email/email.service";
import { recordAccess } from "@/services/history/history-recorder";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

const trustedOrigins = (process.env.TRUSTED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const isGoogleAuthEnabled = Boolean(
  googleClientId && googleClientSecret,
);

export const mcpResource = new URL(
  "/api/mcp",
  process.env.BETTER_AUTH_URL ?? "http://localhost:4100",
).href;

const mcpScopes = [MCP_SCOPES.read, MCP_SCOPES.write];

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  databaseHooks: authHistoryHooks,
  hooks: {
    after: recordAuthRequest,
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: AUTH_MIN_PASSWORD_LENGTH,
    maxPasswordLength: AUTH_MAX_PASSWORD_LENGTH,
    requireEmailVerification: needsVerifiedEmail,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      after(() =>
        Promise.all([
          recordAccess(user.id, "Asked for a password reset email"),
          sendResetPasswordEmail(user.email, url),
        ]),
      );
    },
    onPasswordReset: async ({ user }) => {
      await recordAccess(user.id, "Reset the password with an email link");
    },
  },
  emailVerification: {
    sendOnSignUp: needsVerifiedEmail,
    sendOnSignIn: needsVerifiedEmail,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      after(() => sendVerificationEmail(user.email, url));
    },
    afterEmailVerification: async (user) => {
      await recordAccess(user.id, "Confirmed the email address");
    },
  },
  socialProviders:
    googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        }
      : {},
  rateLimit: {
    storage: "database",
    modelName: "authRateLimit",
  },
  disabledPaths: ["/token"],
  plugins: [
    jwt({ disableSettingJwtHeader: true }),
    mcp({
      loginPage: AUTH_ROUTES.signIn,
      consentPage: AUTH_ROUTES.consent,
      resource: mcpResource,
      resources: [{ identifier: mcpResource, allowedScopes: mcpScopes }],
      scopes: Object.values(MCP_SCOPES),
      grantTypes: ["authorization_code", "refresh_token"],
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: "infer",
    }),
    cimd({
      fetchClientMetadataResource,
      metadataProfile: "mcp-2026-07-28",
    }),
  ],
  advanced: {
    ipAddress: {
      trustedProxies: ["127.0.0.0/8"],
    },
  },
});
