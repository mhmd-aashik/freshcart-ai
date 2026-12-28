import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionStatus } from "./SessionStatus";

const mocks = vi.hoisted(() => ({
  useSession: vi.fn(),
}));

vi.mock("@/lib/auth/auth-client", () => ({
  authClient: {
    useSession: mocks.useSession,
  },
}));

describe("SessionStatus", () => {
  beforeEach(() => {
    mocks.useSession.mockReset();
  });

  it("shows a loading state while the session is pending", () => {
    mocks.useSession.mockReturnValue({
      data: null,
      isPending: true,
      error: null,
    });

    render(<SessionStatus />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Checking your session…",
    );
  });

  it("shows an error state when session retrieval fails", () => {
    mocks.useSession.mockReturnValue({
      data: null,
      isPending: false,
      error: new Error("network"),
    });

    render(<SessionStatus />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "We couldn't verify your session right now.",
    );
  });

  it("shows an unauthenticated state when no session exists", () => {
    mocks.useSession.mockReturnValue({
      data: null,
      isPending: false,
      error: null,
    });

    render(<SessionStatus />);
    expect(screen.getByRole("status")).toHaveTextContent("No active session.");
  });

  it("shows safe authenticated user information and role fallback", () => {
    mocks.useSession.mockReturnValue({
      data: {
        user: {
          id: "user-1",
          name: "Ada Lovelace",
          email: "ada@example.com",
          role: "superuser",
        },
      },
      isPending: false,
      error: null,
    });

    render(<SessionStatus />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("ada@example.com");
    expect(status).toHaveTextContent("(customer)");
  });
});
