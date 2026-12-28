import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AuthFormError } from "@/lib/auth/errors";
import {
  AUTH_INTEGRATION_PENDING_MESSAGE,
  AUTH_SUBMISSION_ERROR_MESSAGE,
} from "@/lib/auth/messages";

import { LoginForm } from "./LoginForm";

const VALID_PASSWORD = "valid-password-123";

async function fillValidLogin(
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> {
  await user.type(screen.getByLabelText("Email address"), " ada@example.com ");
  await user.type(screen.getByLabelText("Password"), ` ${VALID_PASSWORD} `);
}

function findFormMessage(text: string) {
  return screen.findByText(text, { ignore: ".sr-only" });
}

describe("LoginForm", () => {
  it("renders accessible validation errors for an empty submission", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await findFormMessage("Email address is required"),
    ).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();

    const email = screen.getByLabelText("Email address");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAttribute("aria-describedby", "login-email-error");
  });

  it("rejects an invalid email address", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Email address"), "not-an-email");
    await user.type(screen.getByLabelText("Password"), VALID_PASSWORD);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await findFormMessage("Enter a valid email address"),
    ).toBeInTheDocument();
  });

  it("submits trimmed email and the exact password", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<LoginForm onSubmit={onSubmit} />);

    await fillValidLogin(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        email: "ada@example.com",
        password: ` ${VALID_PASSWORD} `,
      });
    });
  });

  it("disables the form and shows a loading label while submitting", async () => {
    const user = userEvent.setup();
    let resolveSubmit: () => void = () => undefined;
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        }),
    );
    render(<LoginForm onSubmit={onSubmit} />);

    await fillValidLogin(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const submitButton = await screen.findByRole("button", {
      name: "Signing in…",
    });
    expect(submitButton).toBeDisabled();
    expect(screen.getByLabelText("Email address")).toBeDisabled();
    expect(screen.getByLabelText("Password")).toBeDisabled();

    await act(async () => {
      resolveSubmit();
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
    });
  });

  it("shows safe messages when submission fails", async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(new AuthFormError("Invalid email or password."))
      .mockRejectedValueOnce(new Error("unexpected"));
    render(<LoginForm onSubmit={onSubmit} />);

    await fillValidLogin(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await findFormMessage("Invalid email or password."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await findFormMessage(AUTH_SUBMISSION_ERROR_MESSAGE),
    ).toBeInTheDocument();
    expect(screen.queryByText("unexpected")).not.toBeInTheDocument();
  });

  it("shows the pending message when no handler is connected and clears it on invalid submit", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await fillValidLogin(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await findFormMessage(AUTH_INTEGRATION_PENDING_MESSAGE),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Email address"));
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(
        screen.queryByText(AUTH_INTEGRATION_PENDING_MESSAGE, {
          ignore: ".sr-only",
        }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText("Email address is required")).toBeInTheDocument();
  });
});
