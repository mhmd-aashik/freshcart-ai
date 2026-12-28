import "reflect-metadata";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/app.setup";
import { DATABASE } from "../src/database/database.constants";
import { DatabaseService } from "../src/database/database.service";

async function createApp(
  databaseExecute: () => Promise<unknown>,
): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(DATABASE)
    .useValue({ execute: databaseExecute })
    .compile();

  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

function getHttpServer(app: INestApplication): Server {
  const server: unknown = app.getHttpServer();
  return server as Server;
}

describe("Database module (integration)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("registers and exports the shared database provider and service", () => {
    expect(app.get(DATABASE)).toBeDefined();
    expect(app.get(DatabaseService)).toBeDefined();
  });
});

describe("Readiness endpoint (integration)", () => {
  describe("when the database is available", () => {
    let app: INestApplication;

    beforeAll(async () => {
      app = await createApp(() => Promise.resolve([{ "?column?": 1 }]));
    });

    afterAll(async () => {
      await app.close();
    });

    it("GET /api/v1/health/ready returns 200 with readiness payload", async () => {
      const response = await request(getHttpServer(app))
        .get("/api/v1/health/ready")
        .expect(200);

      expect(response.body).toMatchObject({
        status: "ok",
        service: "freshcart-ai-api",
        version: "1.0.0",
        database: "up",
      });
      const { timestamp } = response.body as { timestamp: string };
      expect(new Date(timestamp).toISOString()).toBe(timestamp);
    });
  });

  describe("when the database is unavailable", () => {
    let app: INestApplication;

    beforeAll(async () => {
      app = await createApp(() =>
        Promise.reject(new Error("connection refused: internal host details")),
      );
    });

    afterAll(async () => {
      await app.close();
    });

    it("GET /api/v1/health/ready returns 503 without leaking internal errors", async () => {
      const response = await request(getHttpServer(app))
        .get("/api/v1/health/ready")
        .expect(503);

      const body = response.body as {
        error: { code: string; message: string; requestId: string };
      };
      expect(body.error.code).toBe("SERVICE_UNAVAILABLE");
      expect(body.error.message).toBe("Internal server error");
      expect(JSON.stringify(body)).not.toContain("connection refused");
      expect(JSON.stringify(body)).not.toContain("internal host details");
      expect(body.error.requestId).toBeTypeOf("string");
    });
  });
});
