import { describe, expect, it } from "vitest";

import { AuthFormError, mapAuthError } from "./errors";

describe("AuthFormError", () => {
  it("is an Error with a safe message", () => {
    const error = new AuthFormError("Invalid email or password.");
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AuthFormError");
    expect(error.message).toBe("Invalid email or password.");
  });
});

describe("mapAuthError", () => {
  it("maps HTTP statuses to safe messages", () => {
    expect(mapAuthError({ status: 400 }, "login")).toBe(
      "Please check your details and try again.",
    );
    expect(mapAuthError({ status: 401 }, "login")).toBe(
      "Invalid email or password.",
    );
    expect(mapAuthError({ status: 401 }, "logout")).toBe(
      "We couldn't verify your session. Please sign in again.",
    );
    expect(mapAuthError({ status: 403 }, "login")).toBe(
      "This request could not be verified. Please refresh the page and try again.",
    );
    expect(mapAuthError({ status: 429 }, "login")).toBe(
      "Too many attempts. Please wait a moment and try again.",
    );
    expect(mapAuthError({ status: 500 }, "login")).toBe(
      "Something went wrong on our side. Please try again.",
    );
  });

  it("maps network failures and unknown errors safely", () => {
    expect(mapAuthError(new TypeError("fetch failed"), "login")).toBe(
      "We couldn't reach the server. Check your connection and try again.",
    );
    expect(mapAuthError({ status: 0 }, "login")).toBe(
      "We couldn't reach the server. Check your connection and try again.",
    );
    expect(mapAuthError({ status: 418 }, "login")).toBe(
      "We couldn't complete that request right now. Please try again.",
    );
  });

  it("maps duplicate registration errors to a helpful message", () => {
    expect(mapAuthError({ status: 422 }, "register")).toBe(
      "An account with this email already exists. Try signing in instead.",
    );
    expect(
      mapAuthError(
        { status: 400, code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" },
        "register",
      ),
    ).toBe(
      "An account with this email already exists. Try signing in instead.",
    );
  });

  it("never returns backend error details", () => {
    expect(
      mapAuthError(
        { status: 500, message: "Internal stack trace secret" },
        "login",
      ),
    ).not.toContain("stack");
  });
});
