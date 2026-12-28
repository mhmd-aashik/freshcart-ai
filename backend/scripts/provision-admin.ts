import "reflect-metadata";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { NodeEnvironment, validateEnv } from "../src/config/env.validation";
import * as schema from "../src/database/schema";
import {
  provisionAdminAccount,
  type AdminCredentials,
} from "../src/modules/auth/admin-provisioning";
import {
  AUTH_PASSWORD_MIN_LENGTH,
  createAuth,
} from "../src/modules/auth/create-auth";

const DEFAULT_ADMIN_NAME = "FreshCart Admin";

async function promptLine(question: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await rl.question(question);
  } finally {
    rl.close();
  }
}

async function promptSecret(question: string): Promise<string> {
  if (!process.stdin.isTTY) {
    throw new Error("ADMIN_PASSWORD is required when stdin is not a TTY");
  }

  let muted = false;
  const output = new Writable({
    write(
      chunk: string | Uint8Array,
      _encoding: BufferEncoding,
      callback: (error?: Error | null) => void,
    ) {
      if (!muted) {
        process.stdout.write(chunk);
      }
      callback();
    },
  });
  const rl = createInterface({
    input: process.stdin,
    output,
    terminal: true,
  });
  process.stdout.write(question);
  muted = true;
  try {
    const answer = await rl.question("");
    process.stdout.write("\n");
    return answer;
  } finally {
    rl.close();
  }
}

async function resolveCredentials(): Promise<AdminCredentials> {
  const envEmail = process.env["ADMIN_EMAIL"]?.trim();
  const envPassword = process.env["ADMIN_PASSWORD"];
  const envName = process.env["ADMIN_NAME"]?.trim();
  const interactive = !envEmail || !envPassword;

  const email = (envEmail ?? (await promptLine("Admin email: "))).trim();
  if (!email) {
    throw new Error("Admin email is required");
  }

  const password = envPassword ?? (await promptSecret("Admin password: "));
  if (!password) {
    throw new Error("Admin password is required");
  }
  if (password.length < AUTH_PASSWORD_MIN_LENGTH) {
    throw new Error(
      `Admin password must be at least ${AUTH_PASSWORD_MIN_LENGTH} characters long`,
    );
  }

  let name = envName;
  if (!name) {
    name = interactive
      ? (await promptLine("Admin name (optional): ")).trim() ||
        DEFAULT_ADMIN_NAME
      : DEFAULT_ADMIN_NAME;
  }

  return { email, password, name };
}

async function main(): Promise<void> {
  if (process.env["NODE_ENV"] === NodeEnvironment.Production) {
    throw new Error(
      "Refusing to provision an admin account when NODE_ENV=production",
    );
  }

  const env = validateEnv({ ...process.env });
  const credentials = await resolveCredentials();

  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    min: env.DATABASE_POOL_MIN,
    max: env.DATABASE_POOL_MAX,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
  });

  try {
    const db = drizzle(pool, { schema });
    const auth = createAuth(db, {
      nodeEnv: env.NODE_ENV,
      apiPrefix: env.API_PREFIX,
      frontendUrl: env.FRONTEND_URL,
      betterAuthUrl: env.BETTER_AUTH_URL,
      betterAuthSecret: env.BETTER_AUTH_SECRET,
    });

    const result = await provisionAdminAccount(db, auth, credentials);
    const normalizedEmail = credentials.email.trim().toLowerCase();
    if (result.status === "created") {
      process.stdout.write(`Admin account created for ${normalizedEmail}.\n`);
    } else {
      process.stdout.write(
        `Account ${normalizedEmail} is already an admin. No changes made.\n`,
      );
    }
  } finally {
    await pool.end();
  }
}

void main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Admin provisioning failed"}\n`,
  );
  process.exit(1);
});
