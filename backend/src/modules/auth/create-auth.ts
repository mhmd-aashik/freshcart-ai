import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { NodeEnvironment } from "../../config/env.validation";
import type { Database } from "../../database/database.types";
import {
  accounts,
  sessions,
  users,
  verifications,
} from "../../database/schema/auth";
import { AUTH_CLIENT_IP_HEADER } from "./auth.constants";

export interface AuthEnvironment {
  nodeEnv: NodeEnvironment;
  apiPrefix: string;
  frontendUrl: string;
  betterAuthUrl: string;
  betterAuthSecret: string;
}

export const AUTH_ROUTE_SEGMENT = "auth";
export const AUTH_PASSWORD_MIN_LENGTH = 12;
export const AUTH_PASSWORD_MAX_LENGTH = 128;

export function getAuthBasePath(apiPrefix: string): string {
  return `/${apiPrefix}/${AUTH_ROUTE_SEGMENT}`;
}

export function createAuth(db: Database, env: AuthEnvironment) {
  const isProduction = env.nodeEnv === NodeEnvironment.Production;

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
      transaction: true,
    }),
    secret: env.betterAuthSecret,
    baseURL: env.betterAuthUrl,
    basePath: getAuthBasePath(env.apiPrefix),
    trustedOrigins: [env.frontendUrl],
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: AUTH_PASSWORD_MIN_LENGTH,
      maxPasswordLength: AUTH_PASSWORD_MAX_LENGTH,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          defaultValue: "customer",
          // Never accept role values from public sign-up or profile update payloads.
          input: false,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      storage: "memory",
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 10 },
      },
    },
    advanced: {
      database: { generateId: "uuid" },
      ipAddress: {
        // Populated by authClientIpMiddleware from the socket address so
        // clients cannot spoof their rate-limit identity via X-Forwarded-For.
        ipAddressHeaders: [AUTH_CLIENT_IP_HEADER],
      },
      // Keep origin/CSRF validation enabled in every environment, including test.
      disableOriginCheck: false,
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
      },
    },
  });
}

export type AuthInstance = ReturnType<typeof createAuth>;
