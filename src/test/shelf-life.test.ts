import { describe, expect, it } from "vitest";
import { predictShelfLife } from "@/services/dbService";

describe("spoilage predictor", () => {
  it("24°C and 85% moisture is verified fresh for 1-2 weeks", () => {
    const r = predictShelfLife(24, 85);
    expect(r.shelfLife).toBe("1 to 2 Weeks — Verified Fresh");
    expect(r.atRisk).toBe(false);
  });
  it("hot and dry cargo triggers a spoilage alert", () => {
    expect(predictShelfLife(32, 70).atRisk).toBe(true);
  });
});
