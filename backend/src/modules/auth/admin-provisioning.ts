import { eq } from "drizzle-orm";

import type { Database } from "../../database/database.types";
import { sessions, users } from "../../database/schema/auth";
import type { AuthInstance } from "./create-auth";

export interface AdminCredentials {
  email: string;
  password: string;
  name: string;
}

export type AdminProvisioningStatus = "created" | "already-admin";

export interface AdminProvisioningResult {
  status: AdminProvisioningStatus;
  userId: string;
}

/**
 * Local-development admin provisioning.
 * Creates the account through Better Auth's email/password sign-up flow, then
 * assigns the admin role with a trusted server-side database update.
 * Existing non-admin accounts are never promoted: without email verification,
 * an attacker could pre-register the requested email and take over the account.
 */
export async function provisionAdminAccount(
  db: Database,
  auth: AuthInstance,
  credentials: AdminCredentials,
): Promise<AdminProvisioningResult> {
  const normalizedEmail = credentials.email.trim().toLowerCase();

  const existing = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);
  const existingUser = existing[0];
  if (existingUser) {
    if (existingUser.role === "admin") {
      return { status: "already-admin", userId: existingUser.id };
    }
    throw new Error(
      `An account already exists for ${normalizedEmail} with role "${existingUser.role}". Refusing to promote an existing account; use a different email.`,
    );
  }

  let userId: string;
  try {
    const created = await auth.api.signUpEmail({
      body: {
        name: credentials.name,
        email: normalizedEmail,
        password: credentials.password,
      },
    });
    userId = created.user.id;
  } catch (error: unknown) {
    // A concurrent run may have created the account between the lookup and sign-up.
    const raced = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);
    if (!raced[0]) {
      throw error;
    }
    throw new Error(
      `An account was created for ${normalizedEmail} while provisioning. Refusing to promote an existing account; use a different email.`,
      { cause: error },
    );
  }

  await db
    .update(users)
    .set({ role: "admin", updatedAt: new Date() })
    .where(eq(users.id, userId));

  // The server-side sign-up creates a session; provisioning must not log anyone in.
  await db.delete(sessions).where(eq(sessions.userId, userId));

  return { status: "created", userId };
}
