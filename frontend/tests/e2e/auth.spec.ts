import { randomUUID } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
  E2E_API_ORIGIN,
  E2E_CUSTOMER_NAME,
  E2E_CUSTOMER_PASSWORD,
  E2E_FRONTEND_ORIGIN,
  E2E_INVALID_PASSWORD,
} from "./auth-fixtures";

const RUN_ID = randomUUID().slice(0, 8);
const CUSTOMER_EMAIL = `e2e-customer-${RUN_ID}@example.com`;
const ESCALATION_EMAIL = `e2e-escalation-${RUN_ID}@example.com`;

const formMessage = (page: Page) =>
  page.locator('[data-slot="auth-form-message"]');

async function signIn(
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function expectNoSeriousAccessibilityViolations(
  page: Page,
): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  const seriousViolations = results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
  expect(seriousViolations).toEqual([]);
}

test.describe.serial("FreshCart AI authentication", () => {
  test("registers a customer, shows the customer role, and persists the session after refresh", async ({
    page,
    context,
  }) => {
    const consoleMessages: string[] = [];
    page.on("console", (message) => consoleMessages.push(message.text()));

    await page.goto("/register");
    await page.getByLabel("Full name").fill(E2E_CUSTOMER_NAME);
    await page.getByLabel("Email address").fill(CUSTOMER_EMAIL);
    await page
      .getByLabel("Password", { exact: true })
      .fill(E2E_CUSTOMER_PASSWORD);
    await page
      .getByLabel("Confirm password", { exact: true })
      .fill(E2E_CUSTOMER_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    await page.waitForURL("**/account");
    await expect(
      page.getByRole("heading", { name: `Welcome, ${E2E_CUSTOMER_NAME}` }),
    ).toBeVisible();
    await expect(
      page.getByText("customer", { exact: true }).first(),
    ).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);

    const cookies = await context.cookies();
    const sessionCookie = cookies.find((cookie) =>
      cookie.name.includes("session_token"),
    );
    expect(sessionCookie).toMatchObject({
      httpOnly: true,
      path: "/",
      sameSite: "Lax",
      secure: false,
    });

    const storage = await page.evaluate(() => ({
      local: Object.entries(window.localStorage),
      session: Object.entries(window.sessionStorage),
    }));
    const serializedStorage = JSON.stringify(storage);
    expect(serializedStorage).not.toContain(E2E_CUSTOMER_PASSWORD);
    expect(serializedStorage.toLowerCase()).not.toContain("session_token");
    expect(serializedStorage.toLowerCase()).not.toContain("better-auth");
    expect(storage.local.every(([key]) => key === "freshcart-theme")).toBe(
      true,
    );
    expect(storage.session).toEqual([]);
    expect(consoleMessages.join("\n")).not.toContain(E2E_CUSTOMER_PASSWORD);

    await page.reload();
    await expect(
      page.getByRole("heading", { name: `Welcome, ${E2E_CUSTOMER_NAME}` }),
    ).toBeVisible();
  });

  test("rejects duplicate email registration with a safe message", async ({
    page,
  }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Duplicate Customer");
    await page.getByLabel("Email address").fill(CUSTOMER_EMAIL);
    await page
      .getByLabel("Password", { exact: true })
      .fill(E2E_CUSTOMER_PASSWORD);
    await page
      .getByLabel("Confirm password", { exact: true })
      .fill(E2E_CUSTOMER_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(formMessage(page)).toContainText(
      "An account with this email already exists. Try signing in instead.",
    );
    await expect(page).toHaveURL(/\/register$/);
    await expectNoSeriousAccessibilityViolations(page);
  });

  test("rejects invalid credentials, logs in, persists the session, and logs out invalidating it", async ({
    page,
    context,
    request,
  }) => {
    await page.goto("/login?redirect=https://evil.example.com");

    await page
      .getByLabel("Email address")
      .fill(`missing-${RUN_ID}@example.com`);
    await page
      .getByLabel("Password", { exact: true })
      .fill(E2E_INVALID_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(formMessage(page)).toHaveText("Invalid email or password.");

    await page.getByLabel("Email address").fill(CUSTOMER_EMAIL);
    await page
      .getByLabel("Password", { exact: true })
      .fill(E2E_INVALID_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(formMessage(page)).toHaveText("Invalid email or password.");

    await page
      .getByLabel("Password", { exact: true })
      .fill(E2E_CUSTOMER_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/account");
    await expect(
      page.getByRole("heading", { name: `Welcome, ${E2E_CUSTOMER_NAME}` }),
    ).toBeVisible();
    await expect(page).not.toHaveURL(/evil\.example\.com/);

    await page.reload();
    await expect(
      page.getByRole("heading", { name: `Welcome, ${E2E_CUSTOMER_NAME}` }),
    ).toBeVisible();

    const cookies = await context.cookies();
    const sessionCookie = cookies.find((cookie) =>
      cookie.name.includes("session_token"),
    );
    expect(sessionCookie).toBeDefined();
    const oldCookieHeader = sessionCookie
      ? `${sessionCookie.name}=${sessionCookie.value}`
      : "";

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/login");

    await page.goto("/account");
    await page.waitForURL("**/login");

    if (oldCookieHeader) {
      const response = await request.get(`${E2E_API_ORIGIN}/api/v1/users/me`, {
        headers: { Cookie: oldCookieHeader },
      });
      expect(response.status()).toBe(401);
    }
  });

  test("redirects unauthenticated visitors from the account route to login", async ({
    page,
  }) => {
    await page.goto("/account");
    await page.waitForURL("**/login");
    await expect(
      page.getByRole("heading", { name: "Welcome back" }),
    ).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);
  });

  test("denies customer access to the admin route and admin API", async ({
    page,
  }) => {
    await signIn(page, CUSTOMER_EMAIL, E2E_CUSTOMER_PASSWORD);
    await page.waitForURL("**/account");

    const apiStatus = await page.evaluate(async (apiOrigin) => {
      const response = await fetch(`${apiOrigin}/api/v1/admin/access-check`, {
        credentials: "include",
      });
      return response.status;
    }, E2E_API_ORIGIN);
    expect(apiStatus).toBe(403);

    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "Access denied" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Administrator access verified" }),
    ).toHaveCount(0);
  });

  test("allows an administrator to access the admin route and admin API", async ({
    page,
  }) => {
    await signIn(page, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
    await page.waitForURL("**/account");

    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "Administrator access verified" }),
    ).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);

    const apiResult = await page.evaluate(async (apiOrigin) => {
      const response = await fetch(`${apiOrigin}/api/v1/admin/access-check`, {
        credentials: "include",
      });
      return {
        status: response.status,
        body: (await response.json()) as {
          authorized?: boolean;
          role?: string;
        },
      };
    }, E2E_API_ORIGIN);
    expect(apiResult.status).toBe(200);
    expect(apiResult.body).toMatchObject({
      authorized: true,
      role: "admin",
    });
  });

  test("never grants the admin role through public registration or profile update payloads", async ({
    request,
  }) => {
    const signUpResponse = await request.post(
      `${E2E_API_ORIGIN}/api/v1/auth/sign-up/email`,
      {
        headers: { Origin: E2E_FRONTEND_ORIGIN },
        data: {
          name: "Privilege Attempt",
          email: ESCALATION_EMAIL,
          password: E2E_CUSTOMER_PASSWORD,
          role: "admin",
        },
      },
    );
    expect(signUpResponse.status()).toBe(200);
    const signUpBody = (await signUpResponse.json()) as {
      user?: { role?: string };
    };
    expect(signUpBody.user?.role).toBe("customer");

    const setCookieHeader = signUpResponse.headers()["set-cookie"] ?? "";
    const sessionMatch = /better-auth\.session_token=([^;,\s]+)/.exec(
      setCookieHeader,
    );
    expect(sessionMatch).not.toBeNull();
    if (sessionMatch) {
      const updateResponse = await request.post(
        `${E2E_API_ORIGIN}/api/v1/auth/update-user`,
        {
          headers: {
            Origin: E2E_FRONTEND_ORIGIN,
            Cookie: `better-auth.session_token=${sessionMatch[1]}`,
          },
          data: { role: "admin" },
        },
      );
      expect(updateResponse.status()).toBe(400);
    }
  });

  test("rejects authentication requests from untrusted origins", async ({
    request,
  }) => {
    const response = await request.post(
      `${E2E_API_ORIGIN}/api/v1/auth/sign-in/email`,
      {
        headers: { Origin: "http://evil.example.com" },
        data: {
          email: CUSTOMER_EMAIL,
          password: E2E_CUSTOMER_PASSWORD,
        },
      },
    );
    expect(response.status()).toBe(403);
  });

  test("shows safe mapped messages for auth API failures and network errors", async ({
    page,
  }) => {
    type RouteMode =
      | { kind: "response"; status: number; body: Record<string, unknown> }
      | { kind: "abort" };
    let mode: RouteMode = { kind: "abort" };

    await page.route("**/api/v1/auth/sign-in/email", async (route) => {
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({
          status: 204,
          headers: {
            "access-control-allow-origin": E2E_FRONTEND_ORIGIN,
            "access-control-allow-credentials": "true",
            "access-control-allow-methods": "POST, OPTIONS",
            "access-control-allow-headers": "content-type",
          },
        });
        return;
      }
      if (mode.kind === "abort") {
        await route.abort("failed");
        return;
      }
      await route.fulfill({
        status: mode.status,
        contentType: "application/json",
        headers: {
          "access-control-allow-origin": E2E_FRONTEND_ORIGIN,
          "access-control-allow-credentials": "true",
        },
        body: JSON.stringify(mode.body),
      });
    });

    await page.goto("/login");
    await page.getByLabel("Email address").fill(CUSTOMER_EMAIL);
    await page
      .getByLabel("Password", { exact: true })
      .fill(E2E_CUSTOMER_PASSWORD);

    const scenarios: Array<{
      mode: RouteMode;
      expected: string;
    }> = [
      {
        mode: {
          kind: "response",
          status: 400,
          body: { code: "VALIDATION_ERROR", message: "internal detail" },
        },
        expected: "Please check your details and try again.",
      },
      {
        mode: {
          kind: "response",
          status: 401,
          body: { code: "INVALID_EMAIL_OR_PASSWORD", message: "internal" },
        },
        expected: "Invalid email or password.",
      },
      {
        mode: {
          kind: "response",
          status: 403,
          body: { code: "INVALID_ORIGIN", message: "internal" },
        },
        expected:
          "This request could not be verified. Please refresh the page and try again.",
      },
      {
        mode: {
          kind: "response",
          status: 429,
          body: { message: "Too many requests. Please try again later." },
        },
        expected: "Too many attempts. Please wait a moment and try again.",
      },
      {
        mode: {
          kind: "response",
          status: 500,
          body: { message: "Internal error: secret stack" },
        },
        expected: "Something went wrong on our side. Please try again.",
      },
      {
        mode: { kind: "abort" },
        expected:
          "We couldn't reach the server. Check your connection and try again.",
      },
    ];

    for (const scenario of scenarios) {
      mode = scenario.mode;
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(formMessage(page)).toHaveText(scenario.expected);
      await expect(formMessage(page)).not.toContainText("internal");
      await expect(page).toHaveURL(/\/login$/);
    }
  });

  test("rate limits repeated sign-in attempts and shows a safe rate-limit message", async ({
    page,
    request,
  }) => {
    let limited = false;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const response = await request.post(
        `${E2E_API_ORIGIN}/api/v1/auth/sign-in/email`,
        {
          headers: { Origin: E2E_FRONTEND_ORIGIN },
          data: {
            email: CUSTOMER_EMAIL,
            password: E2E_INVALID_PASSWORD,
          },
        },
      );
      if (response.status() === 429) {
        limited = true;
        break;
      }
      expect([401, 429]).toContain(response.status());
    }
    expect(limited).toBe(true);

    await page.goto("/login");
    await page.getByLabel("Email address").fill(CUSTOMER_EMAIL);
    await page
      .getByLabel("Password", { exact: true })
      .fill(E2E_CUSTOMER_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(formMessage(page)).toHaveText(
      "Too many attempts. Please wait a moment and try again.",
    );
    await expect(page).toHaveURL(/\/login$/);
  });

  test("keeps health and readiness endpoints public and working", async ({
    request,
  }) => {
    const health = await request.get(`${E2E_API_ORIGIN}/api/v1/health`);
    expect(health.status()).toBe(200);
    expect(await health.json()).toMatchObject({ status: "ok" });

    const readiness = await request.get(
      `${E2E_API_ORIGIN}/api/v1/health/ready`,
    );
    expect(readiness.status()).toBe(200);
    expect(await readiness.json()).toMatchObject({
      status: "ok",
      database: "up",
    });
  });
});
