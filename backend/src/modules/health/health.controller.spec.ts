import "reflect-metadata";
import { ServiceUnavailableException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DatabaseService } from "../../database/database.service";
import { HealthController } from "./health.controller";

describe("HealthController", () => {
  let controller: HealthController;
  const isReady = vi.fn<() => Promise<boolean>>();

  beforeEach(async () => {
    isReady.mockReset();
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: DatabaseService, useValue: { isReady } }],
    }).compile();
    controller = moduleRef.get(HealthController);
  });

  it("returns the service health payload with a current ISO timestamp", () => {
    const before = Date.now();
    const result = controller.getHealth();
    const after = Date.now();

    expect(result.status).toBe("ok");
    expect(result.service).toBe("freshcart-ai-api");
    expect(result.version).toBe("1.0.0");

    const timestamp = Date.parse(result.timestamp);
    expect(Number.isNaN(timestamp)).toBe(false);
    expect(timestamp).toBeGreaterThanOrEqual(before);
    expect(timestamp).toBeLessThanOrEqual(after);
    expect(new Date(timestamp).toISOString()).toBe(result.timestamp);
  });

  it("returns the readiness payload when the database is ready", async () => {
    isReady.mockResolvedValue(true);
    const before = Date.now();
    const result = await controller.getReadiness();
    const after = Date.now();

    expect(result).toMatchObject({
      status: "ok",
      service: "freshcart-ai-api",
      version: "1.0.0",
      database: "up",
    });
    const timestamp = Date.parse(result.timestamp);
    expect(timestamp).toBeGreaterThanOrEqual(before);
    expect(timestamp).toBeLessThanOrEqual(after);
  });

  it("throws ServiceUnavailableException when the database is not ready", async () => {
    isReady.mockResolvedValue(false);

    await expect(controller.getReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
