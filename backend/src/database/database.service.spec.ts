import "reflect-metadata";
import { Test } from "@nestjs/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DATABASE, DATABASE_POOL } from "./database.constants";
import { DatabaseService } from "./database.service";

describe("DatabaseService", () => {
  const execute = vi.fn<(query: unknown) => Promise<unknown>>();
  const end = vi.fn<() => Promise<void>>();
  let service: DatabaseService;

  beforeEach(async () => {
    execute.mockReset();
    end.mockReset();
    const moduleRef = await Test.createTestingModule({
      providers: [
        DatabaseService,
        { provide: DATABASE, useValue: { execute } },
        { provide: DATABASE_POOL, useValue: { end } },
      ],
    }).compile();
    service = moduleRef.get(DatabaseService);
  });

  it("reports ready when the SELECT 1 query succeeds", async () => {
    execute.mockResolvedValue([{ "?column?": 1 }]);

    await expect(service.isReady()).resolves.toBe(true);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0]?.[0]).toBeDefined();
  });

  it("reports not ready when the database query fails", async () => {
    execute.mockRejectedValue(new Error("connection refused"));

    await expect(service.isReady()).resolves.toBe(false);
  });

  it("closes the shared connection pool on module destroy", async () => {
    end.mockResolvedValue(undefined);

    await service.onModuleDestroy();

    expect(end).toHaveBeenCalledTimes(1);
  });
});
