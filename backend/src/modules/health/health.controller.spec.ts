import { describe, expect, it } from "vitest";
import { HealthController } from "./health.controller";

describe("HealthController", () => {
  it("returns the service health payload with a current ISO timestamp", () => {
    const controller = new HealthController();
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
});
