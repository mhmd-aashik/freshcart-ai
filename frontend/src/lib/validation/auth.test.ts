import { describe, expect, it } from "vitest";

import {
  EMAIL_MAX_LENGTH,
  FULL_NAME_MAX_LENGTH,
  getPasswordRequirements,
  loginSchema,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  registerSchema,
} from "./auth";

const validPassword = "valid-password-123";
const validRegistration = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: validPassword,
  confirmPassword: validPassword,
};

function messagesFor(
  result:
    | ReturnType<typeof loginSchema.safeParse>
    | ReturnType<typeof registerSchema.safeParse>,
): string[] {
  if (result.success) {
    return [];
  }
  return result.error.issues.map((issue) => issue.message);
}

describe("loginSchema", () => {
  it("requires email and password", () => {
    const result = loginSchema.safeParse({ email: "", password: "" });
    expect(result.success).toBe(false);
    expect(messagesFor(result)).toEqual([
      "Email address is required",
      "Password is required",
    ]);
  });

  it("validates email format", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: validPassword,
    });
    expect(messagesFor(result)).toEqual(["Enter a valid email address"]);
  });

  it("enforces the password length policy without trimming", () => {
    expect(
      messagesFor(
        loginSchema.safeParse({
          email: "ada@example.com",
          password: "a".repeat(PASSWORD_MIN_LENGTH - 1),
        }),
      ),
    ).toEqual([`Password must be at least ${PASSWORD_MIN_LENGTH} characters`]);

    expect(
      messagesFor(
        loginSchema.safeParse({
          email: "ada@example.com",
          password: "a".repeat(PASSWORD_MAX_LENGTH + 1),
        }),
      ),
    ).toEqual([
      `Password must be no more than ${PASSWORD_MAX_LENGTH} characters`,
    ]);

    const spaced = loginSchema.parse({
      email: " ada@example.com ",
      password: "  spaced-password  ",
    });
    expect(spaced).toEqual({
      email: "ada@example.com",
      password: "  spaced-password  ",
    });
  });

  it("rejects overly long email addresses", () => {
    const result = loginSchema.safeParse({
      email: `${"a".repeat(EMAIL_MAX_LENGTH)}@example.com`,
      password: validPassword,
    });
    expect(messagesFor(result)).toEqual([
      `Email address must be ${EMAIL_MAX_LENGTH} characters or fewer`,
    ]);
  });
});

describe("registerSchema", () => {
  it("requires all fields", () => {
    const result = registerSchema.safeParse({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    });
    expect(messagesFor(result)).toEqual([
      "Full name is required",
      "Email address is required",
      "Password is required",
      "Please confirm your password",
    ]);
  });

  it("rejects mismatched passwords", () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      confirmPassword: "different-password-123",
    });
    expect(messagesFor(result)).toEqual(["Passwords do not match"]);
  });

  it("rejects overly long names", () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      name: "a".repeat(FULL_NAME_MAX_LENGTH + 1),
    });
    expect(messagesFor(result)).toEqual([
      `Full name must be ${FULL_NAME_MAX_LENGTH} characters or fewer`,
    ]);
  });

  it("trims name and email but preserves the password exactly", () => {
    const result = registerSchema.parse({
      name: "  Ada Lovelace  ",
      email: " ada@example.com ",
      password: "  spaced-password  ",
      confirmPassword: "  spaced-password  ",
    });
    expect(result.name).toBe("Ada Lovelace");
    expect(result.email).toBe("ada@example.com");
    expect(result.password).toBe("  spaced-password  ");
  });

  it("does not trim passwords before length validation", () => {
    const shortSpaces = registerSchema.safeParse({
      ...validRegistration,
      password: " ".repeat(PASSWORD_MIN_LENGTH - 1),
      confirmPassword: " ".repeat(PASSWORD_MIN_LENGTH - 1),
    });
    expect(messagesFor(shortSpaces)).toEqual([
      `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
    ]);

    const exactSpaces = registerSchema.safeParse({
      ...validRegistration,
      password: " ".repeat(PASSWORD_MIN_LENGTH),
      confirmPassword: " ".repeat(PASSWORD_MIN_LENGTH),
    });
    expect(exactSpaces.success).toBe(true);
    if (exactSpaces.success) {
      expect(exactSpaces.data.password).toBe(" ".repeat(PASSWORD_MIN_LENGTH));
    }
  });
});

describe("getPasswordRequirements", () => {
  it("tracks minimum and maximum length requirements", () => {
    expect(getPasswordRequirements("")).toEqual([
      { id: "min-length", label: "At least 12 characters", met: false },
      { id: "max-length", label: "No more than 128 characters", met: false },
    ]);
    expect(getPasswordRequirements("a".repeat(PASSWORD_MIN_LENGTH))).toEqual([
      {
        id: "min-length",
        label: `At least ${PASSWORD_MIN_LENGTH} characters`,
        met: true,
      },
      {
        id: "max-length",
        label: `No more than ${PASSWORD_MAX_LENGTH} characters`,
        met: true,
      },
    ]);
    expect(
      getPasswordRequirements("a".repeat(PASSWORD_MAX_LENGTH + 1)),
    ).toEqual([
      {
        id: "min-length",
        label: `At least ${PASSWORD_MIN_LENGTH} characters`,
        met: true,
      },
      {
        id: "max-length",
        label: `No more than ${PASSWORD_MAX_LENGTH} characters`,
        met: false,
      },
    ]);
  });
});
