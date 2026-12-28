import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AuthFormError } from "@/lib/auth/errors";

import { RegisterForm } from "./RegisterForm";

const VALID_PASSWORD = "valid-password-123";

async function fillValidRegistration(
  user: ReturnType<typeof userEvent.setup>,
  confirmPassword = VALID_PASSWORD,
): Promise<void> {
  await user.type(screen.getByLabelText("Full name"), "  Ada Lovelace  ");
  await user.type(screen.getByLabelText("Email address"), " ada@example.com ");
  await user.type(screen.getByLabelText("Password"), VALID_PASSWORD);
  await user.type(screen.getByLabelText("Confirm password"), confirmPassword);
}

function findFormMessage(text: string) {
  return screen.findByText(text, { ignore: ".sr-only" });
}

describe("RegisterForm", () => {
  it("requires all fields", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);

    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await findFormMessage("Full name is required")).toBeInTheDocument();
    expect(screen.getByText("Email address is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(
      screen.getByText("Please confirm your password"),
    ).toBeInTheDocument();
  });

  it("updates password requirement indicators as the user types", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);

    const passwordInput = screen.getByLabelText("Password");
    const minimumRequirement = () =>
      screen.getByText(/At least 12 characters/).closest("li");
    const maximumRequirement = () =>
      screen.getByText(/No more than 128 characters/).closest("li");

    expect(minimumRequirement()).toHaveAttribute("data-met", "false");
    expect(maximumRequirement()).toHaveAttribute("data-met", "false");

    await user.type(passwordInput, "short");
    expect(minimumRequirement()).toHaveAttribute("data-met", "false");
    expect(maximumRequirement()).toHaveAttribute("data-met", "true");

    await user.type(passwordInput, "-but-long-enough");
    expect(minimumRequirement()).toHaveAttribute("data-met", "true");
    expect(maximumRequirement()).toHaveAttribute("data-met", "true");
  });

  it("validates mismatched passwords and clears the error when corrected", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);

    await fillValidRegistration(user, "different-password-123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await findFormMessage("Passwords do not match")).toBeInTheDocument();

    const passwordInput = screen.getByLabelText("Password");
    await user.clear(passwordInput);
    await user.type(passwordInput, "different-password-123");

    await waitFor(() => {
      expect(
        screen.queryByText("Passwords do not match"),
      ).not.toBeInTheDocument();
    });
  });

  it("provides separate visibility controls for both password fields", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);

    const passwordToggle = screen.getByRole("button", {
      name: "Show password",
    });
    const confirmToggle = screen.getByRole("button", {
      name: "Show confirm password",
    });

    await user.click(passwordToggle);
    await user.click(confirmToggle);

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "type",
      "text",
    );
    expect(
      screen.getAllByRole("button", { name: "Hide password" }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "Hide confirm password" }),
    ).toBeInTheDocument();
  });

  it("submits trimmed name and email with the exact password", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<RegisterForm onSubmit={onSubmit} />);

    await fillValidRegistration(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: "Ada Lovelace",
        email: "ada@example.com",
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
      });
    });
  });

  it("shows safe duplicate-account and generic error messages", async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(
        new AuthFormError(
          "An account with this email already exists. Try signing in instead.",
        ),
      )
      .mockRejectedValueOnce(new Error("unexpected"));
    render(<RegisterForm onSubmit={onSubmit} />);

    await fillValidRegistration(user);
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(
      await findFormMessage(
        "An account with this email already exists. Try signing in instead.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(
      await findFormMessage(
        "We couldn't complete that request right now. Please try again.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("unexpected")).not.toBeInTheDocument();
  });
});
