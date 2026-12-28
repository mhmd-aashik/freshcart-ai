import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LogoutButton } from "./LogoutButton";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mocks.replace,
    refresh: mocks.refresh,
  }),
}));

vi.mock("@/lib/auth/auth-client", () => ({
  authClient: {
    signOut: mocks.signOut,
  },
}));

describe("LogoutButton", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.refresh.mockReset();
    mocks.signOut.mockReset();
  });

  it("signs out and redirects to login", async () => {
    const user = userEvent.setup();
    mocks.signOut.mockResolvedValue({
      data: { success: true },
      error: null,
    });

    render(<LogoutButton />);
    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => {
      expect(mocks.signOut).toHaveBeenCalledTimes(1);
      expect(mocks.replace).toHaveBeenCalledWith("/login");
      expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });
  });

  it("shows a loading state while signing out", async () => {
    const user = userEvent.setup();
    let resolveSignOut: (value: unknown) => void = () => undefined;
    mocks.signOut.mockReturnValue(
      new Promise((resolve) => {
        resolveSignOut = resolve;
      }),
    );

    render(<LogoutButton />);
    await user.click(screen.getByRole("button", { name: "Sign out" }));

    const pendingButton = await screen.findByRole("button", {
      name: "Signing out…",
    });
    expect(pendingButton).toBeDisabled();

    await act(async () => {
      resolveSignOut({ data: { success: true }, error: null });
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled();
    });
  });

  it("shows a safe error message and stays on the page when sign-out fails", async () => {
    const user = userEvent.setup();
    mocks.signOut.mockResolvedValue({
      data: null,
      error: { status: 500, message: "internal stack detail" },
    });

    render(<LogoutButton />);
    await user.click(screen.getByRole("button", { name: "Sign out" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Something went wrong on our side. Please try again.",
    );
    expect(alert).not.toHaveTextContent("internal stack detail");
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
