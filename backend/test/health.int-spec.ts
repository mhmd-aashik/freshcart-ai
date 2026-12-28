import "reflect-metadata";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/app.setup";

describe("Health endpoint (integration)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // Nest types getHttpServer() as any; narrow it to the HTTP server for Supertest.
  const getHttpServer = (): Server => {
    const server: unknown = app.getHttpServer();
    return server as Server;
  };

  it("GET /api/v1/health returns 200 with the service health payload", async () => {
    const response = await request(getHttpServer())
      .get("/api/v1/health")
      .expect(200);

    expect(response.body).toMatchObject({
      status: "ok",
      service: "freshcart-ai-api",
      version: "1.0.0",
    });

    const { timestamp } = response.body as { timestamp: string };
    expect(new Date(timestamp).toISOString()).toBe(timestamp);
    expect(response.headers["x-request-id"]).toBeTypeOf("string");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  it("returns the consistent error envelope for unknown routes", async () => {
    const response = await request(getHttpServer())
      .get("/api/v1/does-not-exist")
      .expect(404);

    const body = response.body as {
      error: { code: string; message: string; requestId: string };
    };
    expect(body.error.code).toBe("NOT_FOUND");
    expect(body.error.message).toBeTypeOf("string");
    expect(body.error.requestId).toBeTypeOf("string");
  });

  it("allows the configured frontend origin via CORS and rejects other origins", async () => {
    const allowed = await request(getHttpServer())
      .get("/api/v1/health")
      .set("Origin", "http://localhost:3000")
      .expect(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe(
      "http://localhost:3000",
    );

    const denied = await request(getHttpServer())
      .get("/api/v1/health")
      .set("Origin", "http://evil.example.com")
      .expect(200);
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("serves Swagger documentation in non-production with the API metadata", async () => {
    await request(getHttpServer()).get("/docs").expect(200);

    const response = await request(getHttpServer())
      .get("/docs-json")
      .expect(200);

    const document = response.body as {
      info: { title: string; description: string; version: string };
      paths: Record<string, unknown>;
    };
    expect(document.info).toMatchObject({
      title: "FreshCart AI API",
      description: "AI-native grocery shopping platform",
      version: "1.0",
    });
    expect(document.paths["/api/v1/health"]).toBeDefined();
  });
});
