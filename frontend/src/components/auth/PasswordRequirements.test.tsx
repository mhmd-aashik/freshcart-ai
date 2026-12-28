import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { getPasswordRequirements } from "@/lib/validation/auth";

import { PasswordRequirements } from "./PasswordRequirements";

describe("PasswordRequirements", () => {
  it("renders met and unmet requirements with accessible state text", () => {
    render(
      <PasswordRequirements
        id="password-requirements"
        requirements={getPasswordRequirements("short")}
      />,
    );

    expect(screen.getByText("Password requirements")).toBeInTheDocument();
    expect(screen.getByText("At least 12 characters")).toBeInTheDocument();
    expect(screen.getByText("No more than 128 characters")).toBeInTheDocument();

    const minimum = screen.getByText(/At least 12 characters/).closest("li");
    const maximum = screen
      .getByText(/No more than 128 characters/)
      .closest("li");
    expect(minimum).toHaveAttribute("data-met", "false");
    expect(maximum).toHaveAttribute("data-met", "true");
    expect(minimum).toHaveTextContent("not met");
    expect(maximum).toHaveTextContent("met");
    expect(
      screen.getByText("1 of 2 password requirements met."),
    ).toBeInTheDocument();
  });

  it("exposes the list id for aria-describedby", () => {
    render(
      <PasswordRequirements
        id="register-password-requirements"
        requirements={getPasswordRequirements("")}
      />,
    );

    const list = document.getElementById("register-password-requirements");
    expect(list?.tagName).toBe("UL");
  });
});
