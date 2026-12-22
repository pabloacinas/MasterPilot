import { describe, expect, it } from "vitest";
import { healthSchema, localeSchema, measurementSchema } from "../src/index.ts";

describe("shared contracts", () => {
  it("recognizes the supported languages and API health", () => {
    expect(localeSchema.parse("es")).toBe("es");
    expect(localeSchema.safeParse("fr").success).toBe(false);
    expect(healthSchema.safeParse({service: "masterpilot-api", status: "ok", database: "available"}).success).toBe(true);
  });

  it("distinguishes an unknown measurement from a measured zero", () => {
    expect(measurementSchema.parse({source: "unknown", value: null})).toEqual({source: "unknown", value: null});
    expect(measurementSchema.safeParse({source: "unknown", value: 0}).success).toBe(false);
    expect(measurementSchema.parse({source: "measured", value: 0})).toEqual({source: "measured", value: 0});
    expect(measurementSchema.safeParse({source: "estimated", value: -1}).success).toBe(false);
  });
});
