"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { AUTH_BASE_PATH, getPublicApiUrl } from "./config";

export const authClient = createAuthClient({
  baseURL: getPublicApiUrl(),
  basePath: AUTH_BASE_PATH,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: true,
          defaultValue: "customer",
          input: false,
        },
      },
    }),
  ],
});
