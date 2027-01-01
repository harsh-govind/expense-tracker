import "server-only";

import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { after } from "next/server";

import {
  AUTH_MAX_PASSWORD_LENGTH,
  AUTH_MIN_PASSWORD_LENGTH,
} from "@/constants/auth/auth.constants";
import { prisma } from "@/lib/database/prisma";
import { seedUser } from "@/services/category/category.service";
import { sendResetPasswordEmail } from "@/services/email/email.service";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

const trustedOrigins = (process.env.TRUSTED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const isGoogleAuthEnabled = Boolean(
  googleClientId && googleClientSecret,
);

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  databaseHooks: {
    user: {
      create: {
        after: (user) => seedUser(user.id),
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: AUTH_MIN_PASSWORD_LENGTH,
    maxPasswordLength: AUTH_MAX_PASSWORD_LENGTH,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      after(() => sendResetPasswordEmail(user.email, url));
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
  advanced: {
    ipAddress: {
      trustedProxies: ["127.0.0.0/8"],
    },
  },
});
