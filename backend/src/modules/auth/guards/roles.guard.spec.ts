import "reflect-metadata";
import {
  type ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { beforeEach, describe, expect, it } from "vitest";

import type { AuthenticatedRequest } from "../auth.types";
import { Roles } from "../decorators/roles.decorator";
import { RolesGuard } from "./roles.guard";

class TestController {
  @Roles("admin")
  adminHandler(this: void): void {}

  openHandler(this: void): void {}
}

const createContext = (
  request: AuthenticatedRequest,
  handler: () => void,
): ExecutionContext =>
  ({
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({ getRequest: () => request }),
  }) as unknown as ExecutionContext;

describe("RolesGuard", () => {
  let guard: RolesGuard;

  beforeEach(() => {
    guard = new RolesGuard(new Reflector());
  });

  it("allows authenticated users when no roles are required", () => {
    const request = {
      headers: {},
      user: undefined,
    } as AuthenticatedRequest;

    expect(
      guard.canActivate(
        createContext(request, TestController.prototype.openHandler),
      ),
    ).toBe(true);
  });

  it("allows users with a required role", () => {
    const request = {
      headers: {},
      user: {
        id: "admin-1",
        name: "Admin",
        email: "admin@example.com",
        emailVerified: true,
        image: null,
        role: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    } as AuthenticatedRequest;

    expect(
      guard.canActivate(
        createContext(request, TestController.prototype.adminHandler),
      ),
    ).toBe(true);
  });

  it("throws 403 FORBIDDEN when the user lacks the required role", () => {
    const request = {
      headers: {},
      user: {
        id: "customer-1",
        name: "Customer",
        email: "customer@example.com",
        emailVerified: true,
        image: null,
        role: "customer",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    } as AuthenticatedRequest;

    let error: unknown;
    try {
      guard.canActivate(
        createContext(request, TestController.prototype.adminHandler),
      );
    } catch (caught: unknown) {
      error = caught;
    }

    expect(error).toBeInstanceOf(ForbiddenException);
    expect((error as ForbiddenException).getResponse()).toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("throws 401 when a role-protected route has no authenticated user", () => {
    const request = {
      headers: {},
    } as AuthenticatedRequest;

    expect(() =>
      guard.canActivate(
        createContext(request, TestController.prototype.adminHandler),
      ),
    ).toThrow(UnauthorizedException);
  });
});
