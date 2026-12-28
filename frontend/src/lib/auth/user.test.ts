import { describe, expect, it } from "vitest";

import { isUserRole, toAuthUser } from "./user";

describe("isUserRole", () => {
  it("accepts only customer and admin roles", () => {
    expect(isUserRole("customer")).toBe(true);
    expect(isUserRole("admin")).toBe(true);
    expect(isUserRole("superuser")).toBe(false);
    expect(isUserRole(null)).toBe(false);
    expect(isUserRole(undefined)).toBe(false);
  });
});

describe("toAuthUser", () => {
  const source = {
    id: "user-1",
    name: "Ada Lovelace",
    email: "ada@example.com",
    emailVerified: true,
    role: "admin",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  };

  it("maps safe user fields", () => {
    expect(toAuthUser(source)).toEqual({
      ...source,
      image: null,
    });
  });

  it("falls back to the customer role for unknown values", () => {
    expect(
      toAuthUser({ ...source, role: "superuser", image: "avatar.png" }),
    ).toMatchObject({
      role: "customer",
      image: "avatar.png",
    });
  });
});
