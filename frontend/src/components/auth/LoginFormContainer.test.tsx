import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoginFormContainer } from "./LoginFormContainer";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  signInEmail: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mocks.replace,
    refresh: mocks.refresh,
  }),
}));

vi.mock("@/lib/auth/auth-client", () => ({
  authClient: {
    signIn: { email: mocks.signInEmail },
    getSession: mocks.getSession,
  },
}));

const PASSWORD = "valid-password-123";

async function fillAndSubmit(
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> {
  await user.type(screen.getByLabelText("Email address"), "ada@example.com");
  await user.type(screen.getByLabelText("Password"), PASSWORD);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

function findFormMessage(text: string) {
  return screen.findByText(text, { ignore: ".sr-only" });
}

describe("LoginFormContainer", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.refresh.mockReset();
    mocks.signInEmail.mockReset();
    mocks.getSession.mockReset();
  });

  it("signs in, retrieves the session, and navigates to the fixed account route", async () => {
    const user = userEvent.setup();
    mocks.signInEmail.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mocks.getSession.mockResolvedValue({
      data: { user: { id: "user-1", email: "ada@example.com" } },
      error: null,
    });

    render(<LoginFormContainer />);
    await fillAndSubmit(user);

    await waitFor(() => {
      expect(mocks.signInEmail).toHaveBeenCalledWith({
        email: "ada@example.com",
        password: PASSWORD,
      });
      expect(mocks.getSession).toHaveBeenCalledTimes(1);
      expect(mocks.replace).toHaveBeenCalledWith("/account");
      expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });
  });

  it("shows a generic message for invalid credentials and does not navigate", async () => {
    const user = userEvent.setup();
    mocks.signInEmail.mockResolvedValue({
      data: null,
      error: { status: 401 },
    });

    render(<LoginFormContainer />);
    await fillAndSubmit(user);

    expect(
      await findFormMessage("Invalid email or password."),
    ).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("maps network failures to a safe message", async () => {
    const user = userEvent.setup();
    mocks.signInEmail.mockRejectedValue(new TypeError("fetch failed"));

    render(<LoginFormContainer />);
    await fillAndSubmit(user);

    expect(
      await findFormMessage(
        "We couldn't reach the server. Check your connection and try again.",
      ),
    ).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("rejects a missing session after a successful sign-in response", async () => {
    const user = userEvent.setup();
    mocks.signInEmail.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mocks.getSession.mockResolvedValue({ data: null, error: null });

    render(<LoginFormContainer />);
    await fillAndSubmit(user);

    expect(
      await findFormMessage(
        "We couldn't verify your session. Please try again.",
      ),
    ).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("prevents duplicate submissions while a request is in flight", async () => {
    const user = userEvent.setup();
    let resolveSignIn: (value: unknown) => void = () => undefined;
    mocks.signInEmail.mockReturnValue(
      new Promise((resolve) => {
        resolveSignIn = resolve;
      }),
    );
    mocks.getSession.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    render(<LoginFormContainer />);
    await fillAndSubmit(user);

    const disabledButton = await screen.findByRole("button", {
      name: "Signing in…",
    });
    expect(disabledButton).toBeDisabled();
    await user.click(disabledButton);
    expect(mocks.signInEmail).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveSignIn({ data: { user: { id: "user-1" } }, error: null });
    });
    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith("/account");
    });
  });
});
