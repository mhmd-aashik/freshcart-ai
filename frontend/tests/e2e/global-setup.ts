import { spawnSync } from "node:child_process";
import path from "node:path";

import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_NAME,
  E2E_ADMIN_PASSWORD,
} from "./auth-fixtures";

const BACKEND_ROOT = path.resolve(__dirname, "../../../backend");

export default function globalSetup(): void {
  const result = spawnSync("bun", ["run", "auth:provision-admin"], {
    cwd: BACKEND_ROOT,
    env: {
      ...process.env,
      NODE_ENV: "development",
      ADMIN_NAME: E2E_ADMIN_NAME,
      ADMIN_EMAIL: E2E_ADMIN_EMAIL,
      ADMIN_PASSWORD: E2E_ADMIN_PASSWORD,
    },
    encoding: "utf8",
  });

  if (result.status !== 0) {
    const output = (result.stderr || result.stdout || "").trim();
    throw new Error(
      `Failed to provision the E2E admin account. Ensure the database migration has been applied and backend/.env is configured.${output ? ` ${output}` : ""}`,
    );
  }
}
