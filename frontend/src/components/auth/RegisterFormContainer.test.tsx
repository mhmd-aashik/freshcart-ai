import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RegisterFormContainer } from "./RegisterFormContainer";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  signUpEmail: vi.fn(),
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
    signUp: { email: mocks.signUpEmail },
    getSession: mocks.getSession,
  },
}));

const PASSWORD = "valid-password-123";

async function fillAndSubmit(
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> {
  await user.type(screen.getByLabelText("Full name"), "Ada Lovelace");
  await user.type(screen.getByLabelText("Email address"), "ada@example.com");
  await user.type(screen.getByLabelText("Password"), PASSWORD);
  await user.type(screen.getByLabelText("Confirm password"), PASSWORD);
  await user.click(screen.getByRole("button", { name: "Create account" }));
}

function findFormMessage(text: string) {
  return screen.findByText(text, { ignore: ".sr-only" });
}

describe("RegisterFormContainer", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.refresh.mockReset();
    mocks.signUpEmail.mockReset();
    mocks.getSession.mockReset();
  });

  it("registers only name, email, and password, then verifies the session and navigates", async () => {
    const user = userEvent.setup();
    mocks.signUpEmail.mockResolvedValue({
      data: { user: { id: "user-1", role: "customer" } },
      error: null,
    });
    mocks.getSession.mockResolvedValue({
      data: { user: { id: "user-1", role: "customer" } },
      error: null,
    });

    render(<RegisterFormContainer />);
    await fillAndSubmit(user);

    await waitFor(() => {
      expect(mocks.signUpEmail).toHaveBeenCalledWith({
        name: "Ada Lovelace",
        email: "ada@example.com",
        password: PASSWORD,
      });
      expect(mocks.getSession).toHaveBeenCalledTimes(1);
      expect(mocks.replace).toHaveBeenCalledWith("/account");
      expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });
  });

  it("shows a safe duplicate-account message for 422 responses", async () => {
    const user = userEvent.setup();
    mocks.signUpEmail.mockResolvedValue({
      data: null,
      error: { status: 422, code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" },
    });

    render(<RegisterFormContainer />);
    await fillAndSubmit(user);

    expect(
      await findFormMessage(
        "An account with this email already exists. Try signing in instead.",
      ),
    ).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("maps network failures to a safe message", async () => {
    const user = userEvent.setup();
    mocks.signUpEmail.mockRejectedValue(new TypeError("fetch failed"));

    render(<RegisterFormContainer />);
    await fillAndSubmit(user);

    expect(
      await findFormMessage(
        "We couldn't reach the server. Check your connection and try again.",
      ),
    ).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
