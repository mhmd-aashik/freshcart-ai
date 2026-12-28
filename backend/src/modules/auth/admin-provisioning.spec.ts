import "reflect-metadata";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Database } from "../../database/database.types";
import {
  provisionAdminAccount,
  type AdminCredentials,
} from "./admin-provisioning";
import type { AuthInstance } from "./create-auth";

interface FakeUserRow {
  id: string;
  role?: "customer" | "admin";
}

interface FakeAdminProvisioningDb {
  selectRowsQueue: FakeUserRow[][];
  select: ReturnType<typeof vi.fn>;
  updateSet: ReturnType<typeof vi.fn>;
  updateWhere: ReturnType<typeof vi.fn>;
  deleteWhere: ReturnType<typeof vi.fn>;
}

function createFakeDb(): FakeAdminProvisioningDb {
  const selectRowsQueue: FakeUserRow[][] = [];
  const updateWhere = vi.fn().mockResolvedValue(undefined);
  const updateSet = vi.fn(() => ({ where: updateWhere }));
  const deleteWhere = vi.fn().mockResolvedValue(undefined);
  const select = vi.fn(() => ({
    from: () => ({
      where: () => ({
        limit: () => Promise.resolve(selectRowsQueue.shift() ?? []),
      }),
    }),
  }));

  return {
    selectRowsQueue,
    select,
    updateSet,
    updateWhere,
    deleteWhere,
    // Expose the methods consumed through the Database type.
    update: vi.fn(() => ({ set: updateSet })),
    delete: vi.fn(() => ({ where: deleteWhere })),
  } as FakeAdminProvisioningDb;
}

const credentials: AdminCredentials = {
  email: "  Admin@Example.com ",
  password: "correct-horse-battery",
  name: "FreshCart Admin",
};

describe("provisionAdminAccount", () => {
  const signUpEmail = vi.fn();

  beforeEach(() => {
    signUpEmail.mockReset();
  });

  const createAuthMock = (): AuthInstance =>
    ({ api: { signUpEmail } }) as unknown as AuthInstance;

  it("creates a new account through Better Auth and assigns the admin role", async () => {
    const fakeDb = createFakeDb();
    fakeDb.selectRowsQueue.push([]);
    signUpEmail.mockResolvedValue({
      token: "session-token",
      user: { id: "user-new" },
    });

    const result = await provisionAdminAccount(
      fakeDb as unknown as Database,
      createAuthMock(),
      credentials,
    );

    expect(result).toEqual({ status: "created", userId: "user-new" });
    expect(signUpEmail).toHaveBeenCalledWith({
      body: {
        name: "FreshCart Admin",
        email: "admin@example.com",
        password: "correct-horse-battery",
      },
    });
    expect(fakeDb.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({ role: "admin" }),
    );
    expect(fakeDb.deleteWhere).toHaveBeenCalledTimes(1);
  });

  it("is idempotent when the account is already an admin", async () => {
    const fakeDb = createFakeDb();
    fakeDb.selectRowsQueue.push([{ id: "user-admin", role: "admin" }]);

    const result = await provisionAdminAccount(
      fakeDb as unknown as Database,
      createAuthMock(),
      credentials,
    );

    expect(result).toEqual({
      status: "already-admin",
      userId: "user-admin",
    });
    expect(signUpEmail).not.toHaveBeenCalled();
    expect(fakeDb.updateSet).not.toHaveBeenCalled();
    expect(fakeDb.deleteWhere).not.toHaveBeenCalled();
  });

  it("refuses to promote an existing non-admin account", async () => {
    const fakeDb = createFakeDb();
    fakeDb.selectRowsQueue.push([{ id: "user-customer", role: "customer" }]);

    await expect(
      provisionAdminAccount(
        fakeDb as unknown as Database,
        createAuthMock(),
        credentials,
      ),
    ).rejects.toThrow("Refusing to promote an existing account");
    expect(signUpEmail).not.toHaveBeenCalled();
    expect(fakeDb.updateSet).not.toHaveBeenCalled();
    expect(fakeDb.deleteWhere).not.toHaveBeenCalled();
  });

  it("refuses to promote an account created concurrently", async () => {
    const fakeDb = createFakeDb();
    fakeDb.selectRowsQueue.push([], [{ id: "user-raced" }]);
    signUpEmail.mockRejectedValue(new Error("User already exists"));

    await expect(
      provisionAdminAccount(
        fakeDb as unknown as Database,
        createAuthMock(),
        credentials,
      ),
    ).rejects.toThrow("Refusing to promote an existing account");
    expect(fakeDb.updateSet).not.toHaveBeenCalled();
  });

  it("rethrows sign-up failures when no account was created", async () => {
    const fakeDb = createFakeDb();
    fakeDb.selectRowsQueue.push([], []);
    signUpEmail.mockRejectedValue(new Error("sign-up failed"));

    await expect(
      provisionAdminAccount(
        fakeDb as unknown as Database,
        createAuthMock(),
        credentials,
      ),
    ).rejects.toThrow("sign-up failed");
  });
});
