import "reflect-metadata";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { eq, like } from "drizzle-orm";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/app.setup";
import { DATABASE } from "../src/database/database.constants";
import type { Database } from "../src/database/database.types";
import { accounts, sessions, users } from "../src/database/schema/auth";
import { AUTH } from "../src/modules/auth/auth.constants";
import type { AuthInstance } from "../src/modules/auth/create-auth";

const FRONTEND_ORIGIN = "http://localhost:3000";
const TEST_PASSWORD = "Test-password-123!";
const RUN_ID = randomUUID().slice(0, 8);
const EMAIL_PREFIX = `auth-test-${RUN_ID}-`;

const testEmail = (label: string): string =>
  `${EMAIL_PREFIX}${label}@example.com`;

const getSetCookies = (response: request.Response): string[] => {
  const header: unknown = response.headers["set-cookie"];
  if (Array.isArray(header)) {
    return header.map((value) => String(value));
  }
  return typeof header === "string" ? [header] : [];
};

describe("Authentication API (integration)", () => {
  let app: INestApplication;
  let db: Database;
  let server: Server;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ bodyParser: false });
    configureApp(app);
    await app.init();
    db = app.get<Database>(DATABASE);
    const httpServer: unknown = app.getHttpServer();
    server = httpServer as Server;
  });

  afterAll(async () => {
    await db.delete(users).where(like(users.email, `${EMAIL_PREFIX}%`));
    await app.close();
  });

  const signUp = (
    agent: ReturnType<typeof request.agent>,
    email: string,
    overrides: Record<string, unknown> = {},
  ) =>
    agent
      .post("/api/v1/auth/sign-up/email")
      .set("Origin", FRONTEND_ORIGIN)
      .send({
        name: "Test Customer",
        email,
        password: TEST_PASSWORD,
        ...overrides,
      });

  it("registers a customer with an HTTP-only session cookie and hashed password", async () => {
    const email = testEmail("register");
    const agent = request.agent(server);

    const response = await signUp(agent, email).expect(200);

    expect(response.body).toMatchObject({
      user: {
        email,
        name: "Test Customer",
        role: "customer",
        emailVerified: false,
      },
    });
    const bodyText = JSON.stringify(response.body);
    expect(bodyText).not.toContain(TEST_PASSWORD);
    expect(bodyText.toLowerCase()).not.toContain("passwordhash");

    const cookies = getSetCookies(response);
    const sessionCookie = cookies.find((cookie) =>
      cookie.startsWith("better-auth.session_token="),
    );
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie).toMatch(/HttpOnly/i);
    expect(sessionCookie).toMatch(/SameSite=Lax/i);
    expect(sessionCookie).toMatch(/Path=\//i);
    expect(sessionCookie).not.toMatch(/;\s*Secure(?:;|$)/i);

    const userRows = await db
      .select({ id: users.id, role: users.role })
      .from(users)
      .where(eq(users.email, email));
    expect(userRows).toHaveLength(1);
    expect(userRows[0]?.role).toBe("customer");

    const accountRows = await db
      .select({ password: accounts.password })
      .from(accounts)
      .where(eq(accounts.userId, userRows[0]?.id ?? ""));
    expect(accountRows).toHaveLength(1);
    const storedPassword = accountRows[0]?.password;
    expect(storedPassword).toBeTruthy();
    expect(storedPassword).not.toBe(TEST_PASSWORD);
    expect(storedPassword).not.toContain(TEST_PASSWORD);
  });

  it("rejects duplicate email registration", async () => {
    const email = testEmail("duplicate");
    const agent = request.agent(server);

    await signUp(agent, email).expect(200);
    const duplicate = await signUp(request.agent(server), email).expect(422);

    expect(JSON.stringify(duplicate.body)).not.toContain(TEST_PASSWORD);
    expect(JSON.stringify(duplicate.body).toLowerCase()).not.toContain(
      "passwordhash",
    );
  });

  it("logs in, retrieves the session, and persists the session across requests", async () => {
    const email = testEmail("login");
    await signUp(request.agent(server), email).expect(200);

    const agent = request.agent(server);
    const wrongPassword = await agent
      .post("/api/v1/auth/sign-in/email")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email, password: "wrong-password-123!" })
      .expect(401);
    expect(JSON.stringify(wrongPassword.body)).not.toContain(TEST_PASSWORD);

    const login = await agent
      .post("/api/v1/auth/sign-in/email")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email, password: TEST_PASSWORD })
      .expect(200);
    expect(login.body).toMatchObject({
      user: { email, role: "customer" },
    });
    expect(
      getSetCookies(login).some((cookie) => /HttpOnly/i.test(cookie)),
    ).toBe(true);

    const sessionResponse = await agent
      .get("/api/v1/auth/get-session")
      .expect(200);
    expect(sessionResponse.body).toMatchObject({
      user: { email, role: "customer" },
    });
    expect(sessionResponse.body).toHaveProperty("session");

    const firstMe = await agent.get("/api/v1/users/me").expect(200);
    const secondMe = await agent.get("/api/v1/users/me").expect(200);
    expect(firstMe.body).toEqual(secondMe.body);
    expect(firstMe.body).toMatchObject({
      email,
      name: "Test Customer",
      role: "customer",
    });
    expect(firstMe.body).not.toHaveProperty("password");
    expect(firstMe.body).not.toHaveProperty("passwordHash");
    expect(firstMe.body).not.toHaveProperty("token");
  });

  it("logs out and invalidates the session", async () => {
    const email = testEmail("logout");
    const agent = request.agent(server);
    const registration = await signUp(agent, email).expect(200);
    const sessionCookie = getSetCookies(registration)
      .find((cookie) => cookie.startsWith("better-auth.session_token="))
      ?.split(";")[0];
    expect(sessionCookie).toBeDefined();

    await agent.get("/api/v1/users/me").expect(200);
    await agent
      .post("/api/v1/auth/sign-out")
      .set("Origin", FRONTEND_ORIGIN)
      .send({})
      .expect(200);

    await agent.get("/api/v1/users/me").expect(401);
    if (sessionCookie) {
      await request(server)
        .get("/api/v1/users/me")
        .set("Cookie", sessionCookie)
        .expect(401);
    }
  });

  it("returns 401 for unauthenticated protected requests and keeps health public", async () => {
    const me = await request(server).get("/api/v1/users/me").expect(401);
    expect(me.body).toMatchObject({
      error: { code: "UNAUTHORIZED" },
    });

    const admin = await request(server)
      .get("/api/v1/admin/access-check")
      .expect(401);
    expect(admin.body).toMatchObject({
      error: { code: "UNAUTHORIZED" },
    });

    await request(server).get("/api/v1/health").expect(200);
  });

  it("returns 403 when a customer accesses the admin endpoint", async () => {
    const email = testEmail("customer-admin-check");
    const agent = request.agent(server);
    await signUp(agent, email).expect(200);

    const response = await agent.get("/api/v1/admin/access-check").expect(403);
    expect(response.body).toMatchObject({
      error: { code: "FORBIDDEN" },
    });
  });

  it("allows an admin to access the admin endpoint", async () => {
    const email = testEmail("admin");
    const auth = app.get<AuthInstance>(AUTH);
    const created = await auth.api.signUpEmail({
      body: { name: "Test Admin", email, password: TEST_PASSWORD },
    });
    await db
      .update(users)
      .set({ role: "admin" })
      .where(eq(users.id, created.user.id));

    const agent = request.agent(server);
    await agent
      .post("/api/v1/auth/sign-in/email")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email, password: TEST_PASSWORD })
      .expect(200);

    const response = await agent.get("/api/v1/admin/access-check").expect(200);
    expect(response.body).toEqual({
      authorized: true,
      userId: created.user.id,
      role: "admin",
    });
  });

  it("never lets public registration assign the admin role", async () => {
    const email = testEmail("role-injection");
    const agent = request.agent(server);

    const response = await signUp(agent, email, { role: "admin" }).expect(200);
    const body = response.body as { user: { role: string } };
    expect(body.user.role).toBe("customer");

    const rows = await db
      .select({ role: users.role })
      .from(users)
      .where(eq(users.email, email));
    expect(rows[0]?.role).toBe("customer");
  });

  it("never lets profile updates elevate privileges", async () => {
    const email = testEmail("profile-update");
    const agent = request.agent(server);
    await signUp(agent, email).expect(200);

    const escalation = await agent
      .post("/api/v1/auth/update-user")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ role: "admin" })
      .expect(400);
    expect(JSON.stringify(escalation.body)).not.toContain(TEST_PASSWORD);

    const me = await agent.get("/api/v1/users/me").expect(200);
    const meBody = me.body as { role: string };
    expect(meBody.role).toBe("customer");

    await agent
      .post("/api/v1/auth/update-user")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ name: "Updated Name" })
      .expect(200);
    const updated = await agent.get("/api/v1/users/me").expect(200);
    expect(updated.body).toMatchObject({
      name: "Updated Name",
      role: "customer",
    });
  });

  it("renews active sessions and rejects expired sessions", async () => {
    const email = testEmail("session-lifecycle");
    const agent = request.agent(server);
    await signUp(agent, email).expect(200);

    const userRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email));
    const userId = userRows[0]?.id;
    expect(userId).toBeDefined();

    const fiveDaysFromNow = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    await db
      .update(sessions)
      .set({ expiresAt: fiveDaysFromNow })
      .where(eq(sessions.userId, userId ?? ""));

    const renewed = await agent.get("/api/v1/users/me").expect(200);
    expect(
      getSetCookies(renewed).some((cookie) =>
        cookie.startsWith("better-auth.session_token="),
      ),
    ).toBe(true);
    const renewedRows = await db
      .select({ expiresAt: sessions.expiresAt })
      .from(sessions)
      .where(eq(sessions.userId, userId ?? ""));
    expect(renewedRows[0]?.expiresAt.getTime()).toBeGreaterThan(
      Date.now() + 6 * 24 * 60 * 60 * 1000,
    );

    await db
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1_000) })
      .where(eq(sessions.userId, userId ?? ""));
    await agent.get("/api/v1/users/me").expect(401);
  });

  it("rejects oversized authentication request bodies", async () => {
    const response = await request(server)
      .post("/api/v1/auth/sign-in/email")
      .set("Origin", FRONTEND_ORIGIN)
      .send({ email: "a".repeat(110 * 1024), password: "wrong-password-123!" })
      .expect(413);
    expect(response.body).toMatchObject({
      error: { code: "PAYLOAD_TOO_LARGE" },
    });
  });

  it("rejects authentication requests from untrusted origins", async () => {
    const email = testEmail("origin-check");
    const response = await request(server)
      .post("/api/v1/auth/sign-in/email")
      .set("Origin", "http://evil.example.com")
      .send({ email, password: TEST_PASSWORD })
      .expect(403);
    expect(JSON.stringify(response.body)).not.toContain(TEST_PASSWORD);
  });

  it("rate limits repeated sign-in attempts even with spoofed IP headers", async () => {
    const email = testEmail("rate-limit");
    let limited = false;
    for (let attempt = 0; attempt < 15; attempt += 1) {
      const response = await request(server)
        .post("/api/v1/auth/sign-in/email")
        .set("Origin", FRONTEND_ORIGIN)
        .set("X-Forwarded-For", `198.51.100.${attempt + 1}`)
        .set("X-Freshcart-Client-Ip", `203.0.113.${attempt + 1}`)
        .send({ email, password: "wrong-password-123!" });
      if (response.status === 429) {
        limited = true;
        break;
      }
      expect(response.status).toBe(401);
    }
    expect(limited).toBe(true);
  });
});
