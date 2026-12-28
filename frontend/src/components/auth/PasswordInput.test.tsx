import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PasswordInput } from "./PasswordInput";

describe("PasswordInput", () => {
  it("associates its label and toggles password visibility with an accessible name", async () => {
    const user = userEvent.setup();
    render(<PasswordInput id="password" label="Password" />);

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");

    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).toHaveAttribute("aria-controls", "password");

    await user.click(toggle);

    expect(input).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Hide password" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("uses a field-specific visibility label", () => {
    render(<PasswordInput id="confirm" label="Confirm password" />);
    expect(
      screen.getByRole("button", { name: "Show confirm password" }),
    ).toBeInTheDocument();
  });

  it("wire errors with aria-invalid and aria-describedby", () => {
    render(
      <PasswordInput
        id="password"
        label="Password"
        error="Password is required"
        describedBy="password-requirements"
      />,
    );

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute(
      "aria-describedby",
      "password-error password-requirements",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Password is required");
  });

  it("disables the input and toggle while submitting", () => {
    render(<PasswordInput id="password" label="Password" disabled />);

    expect(screen.getByLabelText("Password")).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Show password" }),
    ).toBeDisabled();
  });
});
